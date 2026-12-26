"use client";

import { useContext, useSyncExternalStore } from "react";
import { CatalogContext } from "./catalog-context";

const MINUTE = 60000;

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, MINUTE);
  // Phones pause timers in the background: catch up when the page is shown again.
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** The time now, to the minute; keeps up while the page stays open. */
export function useNow() {
  // The server's clock for the first render, so the server and browser agree.
  const loadedAt = useContext(CatalogContext)?.now ?? 0;
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / MINUTE) * MINUTE,
    () => loadedAt,
  );
}
