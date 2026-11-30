import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildAspirasiNotificationPayload,
  isUnrespondedAspirasi,
} from '../lib/aspirasi-notifications.ts';
import type { AspirasiItem } from '../types/wacana.ts';

export type BrowserPushPermission = NotificationPermission | 'unsupported';

interface UseAspirasiPushOptions {
  open: boolean;
  onSnapshot: (items: AspirasiItem[]) => void;
  onCreated: (item: AspirasiItem) => void;
  onUpdated: (item: AspirasiItem) => void;
  onToast: (title: string, desc?: string, variant?: 'default' | 'error') => void;
  onFocusAspirasi: (itemId: string) => void;
}

const SOUND_PREF_KEY = 'wacana_admin_push_sound';

function readInitialPermission(): BrowserPushPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

function readInitialSoundPref(): boolean {
  try {
    const saved = window.localStorage.getItem(SOUND_PREF_KEY);
    return saved !== 'false';
  } catch {
    return true;
  }
}

function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [659.25, 880]; // E5 -> A5 editorial chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.26);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 650);
  } catch {
    // autoplay / audio context blocked prior to gesture
  }
}

export function useAspirasiPushNotifications({
  open,
  onSnapshot,
  onCreated,
  onUpdated,
  onToast,
  onFocusAspirasi,
}: UseAspirasiPushOptions) {
  const [permission, setPermission] = useState<BrowserPushPermission>(readInitialPermission);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(readInitialSoundPref);
  const [streamConnected, setStreamConnected] = useState(false);
  const [latestIncomingId, setLatestIncomingId] = useState<string | null>(null);

  const notifiedIdsRef = useRef<Set<string>>(new Set());
  const snapshotInitializedRef = useRef(false);

  const callbacksRef = useRef({
    onSnapshot,
    onCreated,
    onUpdated,
    onToast,
    onFocusAspirasi,
  });
  callbacksRef.current = {
    onSnapshot,
    onCreated,
    onUpdated,
    onToast,
    onFocusAspirasi,
  };

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  useEffect(() => {
    setPermission(readInitialPermission());
  }, [open]);

  const dispatchBrowserNotification = useCallback(
    async (item: AspirasiItem) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (window.Notification.permission !== 'granted') return;

      const payload = buildAspirasiNotificationPayload(item);
      const options: NotificationOptions = {
        body: payload.body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: payload.tag,
        data: { aspirasiId: item.id, trackingCode: item.trackingCode },
      };

      try {
        if ('serviceWorker' in navigator) {
          const registration = await Promise.race([
            navigator.serviceWorker.ready,
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
          ]);
          if (registration && typeof registration.showNotification === 'function') {
            await registration.showNotification(payload.title, options);
            return;
          }
        }
      } catch {
        // fallback to window Notification constructor
      }

      try {
        const notif = new window.Notification(payload.title, options);
        notif.onclick = () => {
          window.focus();
          callbacksRef.current.onFocusAspirasi(item.id);
          notif.close();
        };
      } catch {
        // ignore restricted iframe environments
      }
    },
    []
  );

  const requestBrowserPermission = useCallback(async (): Promise<BrowserPushPermission> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        callbacksRef.current.onToast(
          'Notifikasi Push Browser Aktif',
          'Anda akan menerima peringatan instan saat aspirasi baru masuk.'
        );
      } else if (result === 'denied') {
        callbacksRef.current.onToast(
          'Izin notifikasi browser ditolak',
          'Aktifkan izin notifikasi melalui pengaturan situs browser jika diperlukan.',
          'error'
        );
      }
      return result;
    } catch {
      return readInitialPermission();
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SOUND_PREF_KEY, String(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!open) {
      setStreamConnected(false);
      snapshotInitializedRef.current = false;
      notifiedIdsRef.current.clear();
      return;
    }

    const controller = new AbortController();
    let reconnectTimer: number | null = null;
    let disposed = false;

    async function connectAspirasiStream() {
      try {
        const res = await fetch('/api/aspirasi/stream', {
          credentials: 'include',
          signal: controller.signal,
        });
        if (res.status === 401) {
          disposed = true;
          return;
        }
        if (!res.ok || !res.body) {
          throw new Error('Aspirasi stream unavailable');
        }
        setStreamConnected(true);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!disposed) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundaryIdx = buffer.indexOf('\n\n');
          while (boundaryIdx !== -1) {
            const rawEvent = buffer.slice(0, boundaryIdx);
            buffer = buffer.slice(boundaryIdx + 2);

            const lines = rawEvent.split('\n');
            const eventLine = lines.find((line) => line.startsWith('event: '));
            const dataLine = lines.find((line) => line.startsWith('data: '));
            const eventName = eventLine ? eventLine.slice(7).trim() : 'message';

            if (dataLine) {
              try {
                const parsed = JSON.parse(dataLine.slice(6)) as {
                  items?: AspirasiItem[];
                  item?: AspirasiItem;
                };

                if (eventName === 'snapshot' && Array.isArray(parsed.items)) {
                  callbacksRef.current.onSnapshot(parsed.items);
                  if (!snapshotInitializedRef.current) {
                    snapshotInitializedRef.current = true;
                    parsed.items.forEach((item) => {
                      if (isUnrespondedAspirasi(item)) {
                        notifiedIdsRef.current.add(item.id);
                      }
                    });
                  }
                } else if (eventName === 'aspirasi:created' && parsed.item) {
                  const incoming = parsed.item;
                  callbacksRef.current.onCreated(incoming);
                  if (
                    isUnrespondedAspirasi(incoming) &&
                    !notifiedIdsRef.current.has(incoming.id)
                  ) {
                    notifiedIdsRef.current.add(incoming.id);
                    setLatestIncomingId(incoming.id);
                    const payload = buildAspirasiNotificationPayload(incoming);
                    callbacksRef.current.onToast(payload.title, payload.body);
                    if (soundEnabledRef.current) {
                      playNotificationChime();
                    }
                    void dispatchBrowserNotification(incoming);
                  }
                } else if (eventName === 'aspirasi:updated' && parsed.item) {
                  callbacksRef.current.onUpdated(parsed.item);
                  if (!isUnrespondedAspirasi(parsed.item)) {
                    notifiedIdsRef.current.delete(parsed.item.id);
                  }
                }
              } catch {
                // ignore malformed SSE chunk
              }
            }

            boundaryIdx = buffer.indexOf('\n\n');
          }
        }
      } catch {
        // stream aborted or temporarily disconnected
      } finally {
        setStreamConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(() => {
            if (!disposed) void connectAspirasiStream();
          }, 3000);
        }
      }
    }

    void connectAspirasiStream();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      controller.abort();
      setStreamConnected(false);
    };
  }, [open, dispatchBrowserNotification]);

  return {
    permission,
    soundEnabled,
    streamConnected,
    latestIncomingId,
    requestBrowserPermission,
    toggleSound,
  };
}
