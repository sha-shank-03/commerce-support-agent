import type { Place } from "../tale";

export type LittleWorld = {
  /** `place` null: outside the glass. `rung`: the bell has just been rung. */
  show: (view: { place: Place | null; rung: boolean }) => void;
  /** Stops what moves by itself. Dragging and the story still work. */
  hold: (on: boolean) => void;
  stop: () => void;
};
/** Draws the planet inside `host`. `still`: the reader prefers less movement. */
export function openWorld(
  host: HTMLElement,
  options: { still: boolean },
): Promise<LittleWorld>;
