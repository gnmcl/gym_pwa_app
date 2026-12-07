import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { AppData } from './model';

/** What the iOS Live Activity shows; times are epoch milliseconds. */
export interface RestActivityContent {
  sessionId: string;
  startedAt: number;
  endsAt: number;
  exercise: string;
  detail: string;
  next?: string;
}
interface RestActivityPlugin {
  show(content: RestActivityContent): Promise<{ shown: boolean }>;
  end(): Promise<void>;
}
const RestActivity = registerPlugin<RestActivityPlugin>('RestActivity');

export const restActivityAvailable = () =>
  Capacitor.getPlatform() === 'ios' && Capacitor.isPluginAvailable('RestActivity');

/** Derives the Live Activity from the stored rest; null when no rest is running. */
export function restActivityContent(d: AppData, now = Date.now()): RestActivityContent | null {
  const rest = d.rest;
  if (!rest || rest.endsAt <= now) return null;
  const session = d.sessions.find((s) => s.id === rest.sessionId && s.status === 'active'),
    set = session?.sets.find((s) => s.id === rest.setId),
    exercise = session?.exercises.find((e) => e.id === set?.prescriptionId);
  if (!session || !set || !exercise) return null;
  const total = session.sets.filter((s) => s.prescriptionId === exercise.id).length;
  const next =
    session.sets.find((s) => s.prescriptionId === exercise.id && !s.value) ??
    session.sets.find((s) => !s.value);
  const nextExercise = next && session.exercises.find((e) => e.id === next.prescriptionId);
  return {
    sessionId: session.id,
    // +15 s moves only endsAt: keep the full duration so the bar refills instead of jumping.
    startedAt: rest.endsAt - rest.duration * 1000,
    endsAt: rest.endsAt,
    exercise: exercise.name,
    detail: `Serie ${set.position + 1} di ${total} completata`,
    next: !next
      ? undefined
      : next.prescriptionId === exercise.id
        ? `Poi: serie ${next.position + 1}`
        : `Poi: ${nextExercise!.name}`,
  };
}

const REST_NOTIFICATION = 1;

/** Alerts at the end of the rest while Serie is in the background; silent in the foreground. */
async function scheduleRestEnd(content: RestActivityContent) {
  let { display } = await LocalNotifications.checkPermissions();
  if (display.startsWith('prompt')) ({ display } = await LocalNotifications.requestPermissions());
  if (display !== 'granted') return;
  await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIFICATION }] });
  await LocalNotifications.schedule({
    notifications: [
      {
        id: REST_NOTIFICATION,
        title: 'Recupero finito',
        body: content.next
          ? `${content.exercise} · ${content.next}`
          : `${content.exercise} · Tutte le serie sono completate.`,
        schedule: { at: new Date(content.endsAt) },
        silent: true,
      },
    ],
  });
}
async function clearRestEnd() {
  await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIFICATION }] });
  await LocalNotifications.removeAllDeliveredNotifications();
}

/**
 * Mirrors the rest timer into the Dynamic Island, the Lock Screen and an
 * end-of-rest notification on iOS.
 * The in-app timer stays authoritative: native failures are ignored.
 */
export function syncRestActivity(store: {
  data: AppData;
  subscribe: (fn: () => void) => () => void;
}) {
  if (!restActivityAvailable()) return () => {};
  let last: string | null = null,
    timer: ReturnType<typeof setTimeout> | undefined,
    queue = Promise.resolve();
  const sync = () => {
    clearTimeout(timer);
    const content = restActivityContent(store.data);
    // While the app is in the background the widget shows "Recupero finito" on its own;
    // end it only once the user is back and can see the in-app timer.
    if (!content && document.hidden && last) return;
    if (content) timer = setTimeout(sync, content.endsAt - Date.now() + 50);
    const key = content ? JSON.stringify(content) : '';
    if (key === last) return;
    last = key;
    // Each native call fails on its own: the in-app timer is unaffected.
    queue = queue.then(async () => {
      await (content ? RestActivity.show(content) : RestActivity.end()).catch(() => {});
      await (content ? scheduleRestEnd(content) : clearRestEnd()).catch(() => {});
    });
  };
  const unsubscribe = store.subscribe(sync);
  document.addEventListener('visibilitychange', sync);
  sync();
  return () => {
    unsubscribe();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', sync);
  };
}
