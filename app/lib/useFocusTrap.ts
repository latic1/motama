import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/**
 * Keeps keyboard focus inside a pop-up while `active`:
 * - focuses the element marked `data-autofocus` (or the first focusable one),
 * - wraps Tab / Shift+Tab around inside the pop-up,
 * - returns focus to whatever opened it when it closes.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  /** The control that opened the pop-up, when it was recorded at click time. */
  getOpener?: () => HTMLElement | null,
) {
  useEffect(() => {
    if (!active) return;
    // Prefer the recorded opener: a pop-up that loads on demand can mount after
    // focus has moved, and Safari doesn't focus buttons on click at all.
    const opener = getOpener?.() ?? (document.activeElement as HTMLElement | null);

    const focusables = () =>
      Array.from(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
        (el) => el.getClientRects().length > 0,
      );

    const container = ref.current;
    if (container && !container.contains(document.activeElement)) {
      const first =
        container.querySelector<HTMLElement>("[data-autofocus]") ?? focusables()[0];
      first?.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !ref.current) return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      const inside = ref.current.contains(document.activeElement);
      if (e.shiftKey && (!inside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (opener && opener.isConnected && opener !== document.body) opener.focus();
    };
  }, [ref, active, getOpener]);
}
