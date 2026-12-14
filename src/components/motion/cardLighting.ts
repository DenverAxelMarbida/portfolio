/**
 * CP7 Refinement D4 — key directional light coupling.
 *
 * The scene's key light (directional, rest position 1, 1, 2, intensity 0.55)
 * rests at an exact fixed point so the resting look stays byte-identical to
 * the approved fixture. While the card is dragged, the light eases toward
 * the pointer's world position (x/y only — z never couples) so the front
 * sheen travels with the card under the finger; on release it eases back and
 * snaps to the EXACT rest position. The easing is exponential and bounded
 * (never a teleport), dt-clamped, and a non-finite target degrades to the
 * rest goal instead of poisoning the rig.
 */

export interface CardKeyLight {
  x: number;
  y: number;
  z: number;
}

/** Exact rest rig — the resting sheen must never drift from this. */
export const CARD_KEY_LIGHT_REST: CardKeyLight = { x: 1, y: 1, z: 2 };

/** Ease rate toward the goal, per second (exponential approach). */
const CARD_KEY_LIGHT_RATE = 10;
/** Inside this distance the light snaps to the goal so rest is exact. */
const CARD_KEY_LIGHT_SNAP = 1e-4;
/** A single step never integrates more than this many seconds. */
const CARD_KEY_LIGHT_MAX_DT = 0.25;

/**
 * Advances the key light one step toward the coupled goal.
 *
 * `target` is the drag pointer's world position while dragging, or null at
 * rest — null (like a non-finite target) aims at the exact rest rig.
 * Zero, negative or non-finite dt freezes the light (pause, clock stalls).
 */
export function stepCardKeyLight(
  light: CardKeyLight,
  target: { x: number; y: number; z: number } | null,
  dtSeconds: number,
): CardKeyLight {
  if (!(dtSeconds > 0)) return light;
  const dt = Math.min(dtSeconds, CARD_KEY_LIGHT_MAX_DT);
  const finite =
    target !== null &&
    Number.isFinite(target.x) &&
    Number.isFinite(target.y) &&
    Number.isFinite(target.z);
  const goal: CardKeyLight = finite
    ? {
        x: CARD_KEY_LIGHT_REST.x + target.x,
        y: CARD_KEY_LIGHT_REST.y + target.y,
        z: CARD_KEY_LIGHT_REST.z,
      }
    : { ...CARD_KEY_LIGHT_REST };
  const ease = 1 - Math.exp(-CARD_KEY_LIGHT_RATE * dt);
  const approached = {
    x: light.x + (goal.x - light.x) * ease,
    y: light.y + (goal.y - light.y) * ease,
    z: light.z + (goal.z - light.z) * ease,
  };
  const snap = (value: number, goalValue: number): number =>
    Math.abs(value - goalValue) < CARD_KEY_LIGHT_SNAP ? goalValue : value;
  return {
    x: snap(approached.x, goal.x),
    y: snap(approached.y, goal.y),
    z: snap(approached.z, goal.z),
  };
}
