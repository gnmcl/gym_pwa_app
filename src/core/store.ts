import type { AppData } from './model';
import { emptyData, clone } from './model';
import { commitData, readData } from './database';
import type { SerieDB } from './database';
type Job = {
  change: (d: AppData) => void;
  optimistic: boolean;
  resolve: () => void;
  reject: (e: unknown) => void;
};
export class Store {
  data = emptyData();
  status: 'loading' | 'saved' | 'saving' | 'error' = 'loading';
  error = '';
  revision = 0;
  version = 0;
  loaded = false;
  private saved = emptyData();
  private jobs: Job[] = [];
  private running = false;
  private listeners = new Set<() => void>();
  constructor(public db: SerieDB) {}
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  snapshot = () => this.version;
  private emit() {
    this.version++;
    this.listeners.forEach((fn) => fn());
  }
  private project() {
    this.data = clone(this.saved);
    for (const j of this.jobs) if (j.optimistic) j.change(this.data);
  }
  async load() {
    try {
      const r = await readData(this.db);
      this.saved = r.data;
      this.data = clone(r.data);
      this.revision = r.revision;
      this.loaded = true;
      this.status = 'saved';
      this.error = '';
      this.emit();
    } catch (e) {
      this.status = 'error';
      this.error = message(e);
      this.emit();
      throw e;
    }
  }
  run(change: (d: AppData) => void, optimistic = false): Promise<void> {
    if (!this.loaded) return Promise.reject(new Error('I dati non sono ancora disponibili.'));
    if (this.status === 'error' && !optimistic) return Promise.reject(new Error(this.error));
    // Validate against the projected sequence before enqueueing; invalid input is not a storage failure.
    try {
      const preview = clone(this.saved);
      for (const j of this.jobs) j.change(preview);
      change(preview);
    } catch (e) {
      return Promise.reject(e);
    }
    if (this.status === 'error') {
      this.jobs.push({ change, optimistic, resolve: () => {}, reject: () => {} });
      this.project();
      this.emit();
      return Promise.reject(new Error(this.error));
    }
    return new Promise((resolve, reject) => {
      this.jobs.push({ change, optimistic, resolve, reject });
      this.project();
      this.status = 'saving';
      this.emit();
      void this.drain();
    });
  }
  private async drain() {
    if (this.running) return;
    this.running = true;
    try {
      while (this.jobs.length) {
        const j = this.jobs[0],
          next = clone(this.saved);
        j.change(next);
        const record = await commitData(this.db, this.revision, next);
        this.saved = record.data;
        this.revision = record.revision;
        this.jobs.shift();
        this.project();
        j.resolve();
        this.emit();
      }
      this.status = 'saved';
      this.error = '';
    } catch (e) {
      this.status = 'error';
      this.error = message(e);
      for (const job of this.jobs) job.reject(e);
      // Explicit commands must be resubmitted by their still-visible UI.
      // Retrying must never replay a canceled import or completion.
      this.jobs = this.jobs.filter((job) => job.optimistic);
      this.project();
    } finally {
      this.running = false;
      this.emit();
    }
  }
  async retry() {
    if (!this.loaded) return this.load();
    this.status = 'saving';
    this.emit();
    await this.drain();
    if ((this.status as string) === 'error') throw new Error(this.error);
  }
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : 'Operazione non riuscita. Riprova.';
}
