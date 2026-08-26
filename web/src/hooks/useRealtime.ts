import { useEffect, useRef, useState } from 'react';
import { getToken } from '../api/client';

export interface RealtimeNotification {
  id: string;
  title: string;
  body: string;
  type: string | null;
  createdAt: string;
}

type Handler = (payload: any) => void;

const handlers = new Set<Handler>();

let source: EventSource | null = null;
let refCount = 0;
let connectedCount = 0;

function connect() {
  if (source) return;
  const token = getToken();
  if (!token) return;

  source = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);

  const forward = (event: MessageEvent) => {
    const payload = JSON.parse(event.data);
    connectedCount++;
    for (const handler of handlers) handler(payload);
  };

  source.addEventListener('notification', forward as EventListener);
  source.addEventListener('farm:production', forward as EventListener);
  source.addEventListener('farm:attendance', forward as EventListener);
  source.addEventListener('transport:status', forward as EventListener);
  source.addEventListener('transport:location', forward as EventListener);
  source.addEventListener('connected', () => {
    connectedCount++;
  });

  source.onerror = () => {
    // EventSource auto-reconnects; nothing to do
  };
}

function disconnect() {
  source?.close();
  source = null;
}

/**
 * Shared SSE connection. Multiple components can subscribe;
 * the connection opens with the first subscriber and closes with the last.
 */
export function useRealtime(handler?: Handler): boolean {
  const [connected, setConnected] = useState(false);
  const handlerRef = useRef<Handler | undefined>(handler);
  handlerRef.current = handler;

  useEffect(() => {
    refCount++;

    const listener: Handler = (payload) => {
      handlerRef.current?.(payload);
    };

    if (handler) handlers.add(listener);
    connect();

    // Track connection state via a probe on the shared source
    const check = setInterval(() => setConnected(source?.readyState === 1), 2000);
    setConnected(source?.readyState === 1);

    return () => {
      if (handler) handlers.delete(listener);
      clearInterval(check);
      refCount--;
      if (refCount <= 0) disconnect();
    };
  }, [handler]);

  return connected;
}
