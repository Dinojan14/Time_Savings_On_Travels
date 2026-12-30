import { useEffect, useRef } from 'react';

export type LiveEventName =
  | 'buses:live'
  | 'buses:changed'
  | 'vehicles:changed'
  | 'tourist:changed'
  | 'users:changed';

type EventCallback = (eventName: LiveEventName, payload: Record<string, unknown>) => void;

const ALL_EVENTS: LiveEventName[] = [
  'buses:live',
  'buses:changed',
  'vehicles:changed',
  'tourist:changed',
  'users:changed',
];

let sharedSource: EventSource | null = null;
let subscriberCount = 0;
const subscribers = new Set<{
  events: Set<LiveEventName>;
  callbackRef: { current: EventCallback };
}>();

function ensureSharedSource(): void {
  if (sharedSource || typeof EventSource === 'undefined') return;
  try {
    const source = new EventSource('/api/events');
    for (const name of ALL_EVENTS) {
      source.addEventListener(name, (e: Event) => {
        const message = e as MessageEvent;
        let payload: Record<string, unknown> = {};
        try {
          const parsed = JSON.parse(message.data || '{}') as { payload?: Record<string, unknown> };
          payload = parsed.payload ?? {};
        } catch {
          payload = {};
        }
        for (const sub of subscribers) {
          if (sub.events.has(name)) {
            sub.callbackRef.current(name, payload);
          }
        }
      });
    }
    sharedSource = source;
  } catch {
    sharedSource = null;
  }
}

function releaseSharedSource(): void {
  if (subscriberCount <= 0 && sharedSource) {
    sharedSource.close();
    sharedSource = null;
  }
}

/**
 * Subscribes to a single shared Server-Sent Events stream (/api/events)
 * so multiple components never exhaust HTTP/1.1 connection limits.
 */
export function useLiveEvents(events: LiveEventName[], onEvent: EventCallback) {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  const eventsKey = events.join(',');

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const list = eventsKey.split(',').filter(Boolean) as LiveEventName[];
    const entry = {
      events: new Set<LiveEventName>(list),
      callbackRef,
    };
    subscribers.add(entry);
    subscriberCount += 1;
    ensureSharedSource();

    return () => {
      subscribers.delete(entry);
      subscriberCount = Math.max(0, subscriberCount - 1);
      releaseSharedSource();
    };
  }, [eventsKey]);
}
