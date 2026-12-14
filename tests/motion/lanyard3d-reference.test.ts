import { describe, expect, test } from 'vitest';
import {
  createLanyard3dConfig,
  createLanyard3dDropState,
  createLanyard3dRestState,
  isLanyard3dSettled,
  lanyard3dCardFrame,
  stepLanyard3d,
} from '../../src/components/motion/lanyard3dPhysics';

describe.each([347 / 388, 120 / 388])('reference motion with strap %s', (strap) => {
  const config = createLanyard3dConfig(strap, 320 / 388, 1);
  const step = { config, dtSeconds: 1 / 60 };

  test('opens foreshortened, stays front-facing, and settles continuously', () => {
    let state = createLanyard3dDropState(config);
    const spawn = lanyard3dCardFrame(state);
    // Refinement D: the reference drop opens foreshortened (a tilted card
    // plane) but front-facing — yaw ≈ 0 at spawn, no side or back showcase.
    expect(spawn.up.y).toBeLessThan(0.7);
    expect(Math.abs(spawn.right.z)).toBeLessThan(0.1);
    expect(Math.abs(spawn.right.y)).toBeGreaterThan(0.08);

    let previous = spawn;
    let maxAbsRightZ = Math.abs(spawn.right.z);
    let maxRotation = 0;
    let caughtAt = Infinity;
    for (let i = 0; i < 420; i++) {
      state = stepLanyard3d(state, step);
      const frame = lanyard3dCardFrame(state);
      if (frame.center.y < -strap - 0.45) caughtAt = Math.min(caughtAt, (i + 1) / 60);
      // Front-facing lock: the card never turns toward a side view
      // (|right.z| → 1) nor presents the back anywhere in the entrance.
      maxAbsRightZ = Math.max(maxAbsRightZ, Math.abs(frame.right.z));
      const dot = (a: typeof frame.right, b: typeof frame.right) =>
        a.x * b.x + a.y * b.y + a.z * b.z;
      // SO(3) geodesic angle, rather than Euler deltas at a wrap/singularity.
      const normal = (f: typeof frame) => ({
        x: f.right.y * f.up.z - f.right.z * f.up.y,
        y: f.right.z * f.up.x - f.right.x * f.up.z,
        z: f.right.x * f.up.y - f.right.y * f.up.x,
      });
      const trace =
        dot(previous.right, frame.right) +
        dot(previous.up, frame.up) +
        dot(normal(previous), normal(frame));
      maxRotation = Math.max(maxRotation, Math.acos(Math.min(1, Math.max(-1, (trace - 1) / 2))));
      const clip = state.rope.at(-1)!.position;
      const top = state.corners.slice(0, 2).map((c) => c.position);
      expect(
        Math.hypot(
          (top[0]!.x + top[1]!.x) / 2 - clip.x,
          (top[0]!.y + top[1]!.y) / 2 - clip.y,
          (top[0]!.z + top[1]!.z) / 2 - clip.z,
        ),
      ).toBeLessThan(0.015);
      previous = frame;
    }
    // The strap catches the drop quickly — there is no showcase delay.
    // Refinement D removed the showcase gravity boost, so the fall is
    // gentler: caught at 0.40s (desktop strap) / 0.63s (mobile strap),
    // still an order of magnitude short of the old 3.8s showcase hold.
    expect(caughtAt).toBeLessThan(0.75);
    // Front-facing through the drop, the arrest and the whole swing.
    expect(maxAbsRightZ).toBeLessThan(0.5);
    expect((maxRotation * 180) / Math.PI).toBeLessThan(36);
    expect(state).toEqual(createLanyard3dRestState(config));
  });

  test('a zero-time pause freezes the entrance and a grab never spins the card', () => {
    let state = createLanyard3dDropState(config);
    for (let i = 0; i < 165; i++) state = stepLanyard3d(state, step);
    // 2.75s in: front-facing — the right axis spans the visible card face.
    expect(lanyard3dCardFrame(state).right.x).toBeGreaterThan(0.7);
    expect(stepLanyard3d(state, { ...step, dtSeconds: 0 })).toBe(state);
    const before = lanyard3dCardFrame(state);
    state = stepLanyard3d(state, { ...step, dragging: true, target: state.rope.at(-1)!.position });
    const after = lanyard3dCardFrame(state);
    expect(Math.hypot(after.right.x - before.right.x, after.right.z - before.right.z)).toBeLessThan(
      0.15,
    );
    for (let i = 0; i < 480; i++) state = stepLanyard3d(state, step);
    expect(isLanyard3dSettled(state, config)).toBe(true);
    expect(state).toEqual(createLanyard3dRestState(config));
  });
});
