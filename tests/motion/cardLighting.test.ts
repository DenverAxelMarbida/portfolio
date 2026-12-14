import { describe, expect, test } from 'vitest';
import { CARD_KEY_LIGHT_REST, stepCardKeyLight } from '../../src/components/motion/cardLighting';

/**
 * Refinement D4 — the key directional light couples to the drag target.
 *
 * While the card is dragged, the key light (rest position 1, 1, 2) eases
 * toward the pointer's world position so the sheen travels with the card
 * under the finger; on release it eases back and snaps to the EXACT rest
 * position, so the resting light rig is byte-identical to the approved
 * fixture. The easing is bounded (no teleport), dt-clamped, and a
 * non-finite target degrades to the rest goal instead of poisoning the rig.
 */
describe('card key light coupling (D4)', () => {
  const REST = { x: 1, y: 1, z: 2 };

  test('rest is an exact, stable fixed point when nothing is dragged', () => {
    expect(CARD_KEY_LIGHT_REST).toEqual(REST);
    let light = { ...CARD_KEY_LIGHT_REST };
    for (let frame = 0; frame < 120; frame += 1) {
      light = stepCardKeyLight(light, null, 1 / 60);
    }
    expect(light).toEqual(REST);
  });

  test('dragging eases the light toward the pointer without teleporting', () => {
    const target = { x: 0.4, y: -0.3, z: 0 };
    const first = stepCardKeyLight({ ...CARD_KEY_LIGHT_REST }, target, 1 / 60);
    // First frame moves in the right direction but only a fraction of the
    // way — the light must never jump to the target in one step.
    expect(first.x).toBeGreaterThan(REST.x);
    expect(first.x).toBeLessThan(REST.x + target.x);
    expect(first.y).toBeLessThan(REST.y);
    expect(first.y).toBeGreaterThan(REST.y + target.y);
    expect(first.z).toBe(REST.z); // z never couples to the pointer
    // It converges on the coupled goal.
    let light = first;
    for (let frame = 0; frame < 600; frame += 1) {
      light = stepCardKeyLight(light, target, 1 / 60);
    }
    expect(light.x).toBeCloseTo(REST.x + target.x, 3);
    expect(light.y).toBeCloseTo(REST.y + target.y, 3);
    expect(light.z).toBe(REST.z);
  });

  test('release eases back and snaps to the exact rest position', () => {
    let light = stepCardKeyLight({ ...CARD_KEY_LIGHT_REST }, { x: 0.5, y: 0.2, z: 0 }, 1 / 60);
    expect(light).not.toEqual(REST);
    for (let frame = 0; frame < 600; frame += 1) {
      light = stepCardKeyLight(light, null, 1 / 60);
    }
    expect(light).toEqual(REST); // exact snap, not epsilon drift
  });

  test('dt is clamped: zero and negative freeze, a huge step stays bounded', () => {
    const light = { x: 1.2, y: 0.9, z: 2 };
    expect(stepCardKeyLight(light, null, 0)).toEqual(light);
    expect(stepCardKeyLight(light, null, -1)).toEqual(light);
    const afterHuge = stepCardKeyLight(light, null, 10);
    // One clamped step eases toward rest but cannot cross it or teleport.
    expect(Number.isFinite(afterHuge.x)).toBe(true);
    expect(afterHuge.x).toBeLessThan(light.x);
    expect(afterHuge.x).toBeGreaterThan(REST.x);
  });

  test('a non-finite drag target degrades to the rest goal', () => {
    const poisoned = { x: NaN, y: 0, z: 0 };
    let light = stepCardKeyLight({ x: 1.3, y: 0.8, z: 2 }, poisoned, 1 / 60);
    expect(Number.isFinite(light.x)).toBe(true);
    expect(Number.isFinite(light.y)).toBe(true);
    expect(light.x).toBeLessThan(1.3);
    expect(light.x).toBeGreaterThan(REST.x);
    for (let frame = 0; frame < 600; frame += 1) {
      light = stepCardKeyLight(light, poisoned, 1 / 60);
    }
    expect(light).toEqual(REST);
  });
});
