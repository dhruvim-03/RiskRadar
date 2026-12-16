export type ApiEventType = 'unauthorized' | 'forbidden' | 'waking' | 'awake';

export interface ApiEventPayload {
  unauthorized: { message: string };
  forbidden: { message: string; url?: string };
  waking: { url?: string; message?: string };
  awake: undefined;
}

type Listener<T extends ApiEventType> = (payload: ApiEventPayload[T]) => void;

const listeners: { [K in ApiEventType]: Set<Listener<K>> } = {
  unauthorized: new Set(),
  forbidden: new Set(),
  waking: new Set(),
  awake: new Set(),
};

export const apiEvents = {
  on<T extends ApiEventType>(event: T, listener: Listener<T>): () => void {
    listeners[event].add(listener);
    return () => {
      listeners[event].delete(listener);
    };
  },
  emit<T extends ApiEventType>(event: T, payload: ApiEventPayload[T]): void {
    listeners[event].forEach((listener) => listener(payload));
  },
};

export const AUTH_NOTICE_STORAGE_KEY = 'riskradar-auth-notice';
