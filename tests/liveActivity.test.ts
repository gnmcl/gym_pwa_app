// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
const native = vi.hoisted(() => ({ show: vi.fn(), end: vi.fn(), platform: 'ios' }));
const notifications = vi.hoisted(() => ({
  checkPermissions: vi.fn(),
  requestPermissions: vi.fn(),
  schedule: vi.fn(),
  cancel: vi.fn(),
  removeAllDeliveredNotifications: vi.fn(),
}));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: notifications }));
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: () => native.platform,
    isPluginAvailable: () => native.platform === 'ios',
  },
  registerPlugin: () => ({ show: native.show, end: native.end }),
}));
import { activeSession } from '../src/core/model';
import { startSession, confirmSet, changeRest, finishSession } from '../src/core/logic';
import { restActivityContent, syncRestActivity } from '../src/core/liveActivity';
import { fixture } from './fixtures';

function twoExercises() {
  const d = fixture();
  d.exercises.push({ id: 'ex2', name: 'Panca piana', archived: false });
  d.program!.days[0].prescriptions.push({
    id: 'rx2',
    exerciseId: 'ex2',
    sets: 1,
    reps: '8',
    rest: 120,
  });
  startSession(d, 'day', 1000);
  return d;
}

describe('Live Activity del recupero', () => {
  beforeEach(() => {
    native.show.mockReset().mockResolvedValue({ shown: true });
    native.end.mockReset().mockResolvedValue(undefined);
    native.platform = 'ios';
    for (const fn of Object.values(notifications)) fn.mockReset().mockResolvedValue(undefined);
    notifications.checkPermissions.mockResolvedValue({ display: 'granted' });
  });
  it('descrive serie completata e serie successiva', () => {
    const d = twoExercises();
    const [first] = activeSession(d)!.sets;
    confirmSet(d, first.id, '60', '8', 2000);
    expect(restActivityContent(d, 2000)).toEqual({
      sessionId: activeSession(d)!.id,
      startedAt: 2000,
      endsAt: 92000,
      exercise: 'Squat',
      detail: 'Serie 1 di 2 completata',
      next: 'Poi: serie 2',
    });
  });
  it('indica il prossimo esercizio e nessun seguito dopo l’ultima serie', () => {
    const d = twoExercises();
    const sets = activeSession(d)!.sets;
    confirmSet(d, sets[0].id, '60', '8', 2000);
    confirmSet(d, sets[1].id, '60', '8', 3000);
    expect(restActivityContent(d, 3000)?.next).toBe('Poi: Panca piana');
    confirmSet(d, sets[2].id, '40', '8', 4000);
    expect(restActivityContent(d, 4000)).toMatchObject({
      exercise: 'Panca piana',
      detail: 'Serie 1 di 1 completata',
      next: undefined,
    });
  });
  it('+15 s allunga la barra senza perdere la durata', () => {
    const d = twoExercises();
    confirmSet(d, activeSession(d)!.sets[0].id, '60', '8', 2000);
    d.rest!.endsAt += 15000;
    const c = restActivityContent(d, 2000)!;
    expect(c.endsAt - c.startedAt).toBe(90000);
    changeRest(d, 60, 5000);
    expect(restActivityContent(d, 5000)).toMatchObject({ startedAt: 5000, endsAt: 65000 });
  });
  it('nessuna attività senza recupero, a recupero scaduto o a sessione chiusa', () => {
    const d = twoExercises();
    expect(restActivityContent(d)).toBeNull();
    confirmSet(d, activeSession(d)!.sets[0].id, '60', '8', 2000);
    expect(restActivityContent(d, 92000)).toBeNull();
    finishSession(d, true, 3000);
    expect(restActivityContent(d, 3000)).toBeNull();
  });
  it('sincronizza solo i cambiamenti e chiude quando il recupero viene saltato', async () => {
    const d = twoExercises();
    const listeners = new Set<() => void>();
    const store = {
      data: d,
      subscribe: (fn: () => void) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
    };
    const emit = () => listeners.forEach((fn) => fn());
    const stop = syncRestActivity(store);
    confirmSet(d, activeSession(d)!.sets[0].id, '60', '8', Date.now());
    emit();
    emit();
    d.rest = null;
    emit();
    await vi.waitFor(() => expect(native.end).toHaveBeenCalledTimes(2));
    expect(native.show).toHaveBeenCalledTimes(1);
    expect(native.show.mock.calls[0][0]).toMatchObject({ exercise: 'Squat' });
    await vi.waitFor(() =>
      expect(notifications.removeAllDeliveredNotifications).toHaveBeenCalledTimes(2),
    );
    expect(notifications.schedule).toHaveBeenCalledTimes(1);
    const [alert] = notifications.schedule.mock.calls[0][0].notifications;
    expect(alert).toMatchObject({
      id: 1,
      title: 'Recupero finito',
      body: 'Squat · Poi: serie 2',
      silent: true,
    });
    expect(alert.schedule.at.getTime()).toBe(native.show.mock.calls[0][0].endsAt);
    stop();
    expect(listeners.size).toBe(0);
  });
  it('chiede il permesso per le notifiche e rispetta un rifiuto', async () => {
    const d = twoExercises();
    notifications.checkPermissions.mockResolvedValue({ display: 'prompt' });
    notifications.requestPermissions.mockResolvedValue({ display: 'denied' });
    confirmSet(d, activeSession(d)!.sets[0].id, '60', '8', Date.now());
    const stop = syncRestActivity({ data: d, subscribe: () => () => {} });
    await vi.waitFor(() => expect(notifications.requestPermissions).toHaveBeenCalled());
    await Promise.resolve();
    expect(native.show).toHaveBeenCalledTimes(1);
    expect(notifications.schedule).not.toHaveBeenCalled();
    stop();
  });
  it('sul web non fa nulla', () => {
    native.platform = 'web';
    const stop = syncRestActivity({ data: twoExercises(), subscribe: () => () => {} });
    stop();
    expect(native.show).not.toHaveBeenCalled();
    expect(native.end).not.toHaveBeenCalled();
  });
});
