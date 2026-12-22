import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { createCardMaterials } from '../../src/components/motion/cardMaterials';
import {
  STRAP_SEGMENTS,
  createStrapRibbonGeometry,
  updateStrapRibbon,
} from '../../src/components/motion/strapRibbon';

const ROPE = [0, -0.25, -0.5, -0.75, -1].map((y) => ({ x: 0, y, z: 0 }));

/** Width vector (edge 1 - edge 0) of ribbon row `i`. */
function side(geometry: THREE.BufferGeometry, i: number): THREE.Vector3 {
  const p = geometry.getAttribute('position');
  return new THREE.Vector3()
    .fromBufferAttribute(p, i * 2 + 1)
    .sub(new THREE.Vector3().fromBufferAttribute(p, i * 2));
}

describe('strap ribbon', () => {
  test('keeps its width and twists from flat at the anchor to the card yaw at the clip', () => {
    const geometry = createStrapRibbonGeometry();
    updateStrapRibbon(geometry, ROPE, { x: 0, y: 0, z: -1 }, 0.06);
    expect(side(geometry, 0).x).toBeCloseTo(0.06, 5);
    expect(side(geometry, STRAP_SEGMENTS).z).toBeCloseTo(-0.06, 5);
    expect(side(geometry, STRAP_SEGMENTS / 2).length()).toBeCloseTo(0.06, 5);
  });

  test('a half turn never collapses the ribbon', () => {
    const geometry = createStrapRibbonGeometry();
    updateStrapRibbon(geometry, ROPE, { x: -1, y: 0, z: 0 }, 0.06);
    for (let i = 0; i <= STRAP_SEGMENTS; i += 1) {
      expect(side(geometry, i).length()).toBeCloseTo(0.06, 5);
    }
  });

  test('fades in from the anchor', () => {
    const color = createStrapRibbonGeometry().getAttribute('color');
    expect(color.getW(0)).toBe(0);
    expect(color.getW(STRAP_SEGMENTS * 2)).toBe(1);
  });

  test('a printed reverse shows its texture unlit by the dark base colour', () => {
    const texture = new THREE.Texture();
    const back = createCardMaterials(null, texture)[5] as THREE.MeshStandardMaterial;
    expect(back.map).toBe(texture);
    expect(back.color.getHexString()).toBe('ffffff');
  });
});
