import { useEffect, useState } from "react";

const isSupported = "wakeLock" in navigator;

/** Keeps the screen on while enabled, including after switching tabs and back. */
export const useWakeLock = () => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let sentinel: WakeLockSentinel | undefined;
    let cancelled = false;

    const request = async () => {
      if (document.visibilityState !== "visible") {
        return;
      }
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          lock.release();
        } else {
          sentinel = lock;
        }
      } catch {
        // refused by the browser, e.g. in battery saver
        if (!cancelled) {
          setEnabled(false);
        }
      }
    };

    request();
    // the browser drops the lock whenever the page is hidden
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      sentinel?.release();
    };
  }, [enabled]);

  return { isSupported, enabled, setEnabled };
};
