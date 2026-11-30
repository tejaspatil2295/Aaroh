/**
 * Motion helpers. Every animation in Aaroh goes through these so one switch (the OS
 * "reduce motion" setting, or Settings → Appearance → Reduce motion) turns them all off.
 * See DESIGN.md → Motion for the curves and durations.
 */
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const KEY = "aaroh.reduceMotion";
const mq = typeof window !== "undefined" ? window.matchMedia?.("(prefers-reduced-motion: reduce)") : undefined;
const listeners = new Set<() => void>();

function readOverride(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  return !!mq?.matches || readOverride();
}

function sync() {
  document.documentElement.classList.toggle("reduce-motion", prefersReducedMotion());
  listeners.forEach((l) => l());
}

export function setReduceMotion(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: the OS setting still applies */
  }
  sync();
}
export const getReduceMotionOverride = readOverride;

mq?.addEventListener?.("change", sync);
if (typeof document !== "undefined") sync();

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    prefersReducedMotion,
    () => false,
  );
}

/** A short tap on supporting Android devices; silent elsewhere. */
export function haptic(ms = 10) {
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not allowed */
  }
}

type VTDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
export const canMorph = () => typeof document !== "undefined" && !!(document as VTDoc).startViewTransition && !prefersReducedMotion();

/**
 * Shared-element transition: the element `from` morphs into whatever renders with
 * `view-transition-name: <name>` after `update()` runs (e.g. a task row into its sheet).
 * Falls back to a plain state change when unsupported or when motion is reduced.
 */
export function morphOpen(from: Element | null | undefined, update: () => void, name = "morph") {
  const el = from as HTMLElement | null;
  if (!canMorph() || !el) return update();
  el.style.viewTransitionName = name;
  (document as VTDoc).startViewTransition!(() => {
    el.style.viewTransitionName = "";
    flushSync(update);
  });
}

/** Reverse of morphOpen: the open view shrinks back into `to` (if it is still on screen). */
export function morphClose(to: Element | null | undefined, update: () => void, name = "morph") {
  const el = to as HTMLElement | null;
  if (!canMorph() || !el || !el.isConnected) return update();
  const t = (document as VTDoc).startViewTransition!(() => {
    flushSync(update);
    el.style.viewTransitionName = name;
  });
  t.finished.finally(() => (el.style.viewTransitionName = ""));
}

/** Wrap any state change in a cross-fade/morph of everything that has a view-transition-name. */
export function withTransition(update: () => void) {
  if (!canMorph()) return update();
  (document as VTDoc).startViewTransition!(() => flushSync(update));
}
