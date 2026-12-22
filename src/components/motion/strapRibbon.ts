import * as THREE from 'three';
import type { Vec3 } from './lanyard3dPhysics';

export const STRAP_SEGMENTS = 48;
/** Length of one texture repeat, in strap widths (the canvas is 16:1). */
const REPEAT_WIDTHS = 16;
/** Fraction of the strap, from the anchor, over which it fades in. */
const ROOT_FADE = 0.18;

export function createStrapRibbonGeometry(): THREE.BufferGeometry {
  const vertices = (STRAP_SEGMENTS + 1) * 2;
  const geometry = new THREE.BufferGeometry();
  const index: number[] = [];
  const color = new Float32Array(vertices * 4).fill(1);
  for (let i = 0; i <= STRAP_SEGMENTS; i += 1) {
    const alpha = Math.min(1, i / STRAP_SEGMENTS / ROOT_FADE);
    color[i * 8 + 3] = alpha;
    color[i * 8 + 7] = alpha;
    if (i < STRAP_SEGMENTS) {
      const a = i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vertices * 2), 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 4));
  return geometry;
}

/**
 * Lays the flat strap along the rope polyline. The width direction turns from
 * flat at the anchor to the card's yaw at the clip, which is the strap twist.
 */
export function updateStrapRibbon(
  geometry: THREE.BufferGeometry,
  rope: Vec3[],
  cardRight: Vec3,
  width: number,
): void {
  const curve = new THREE.CatmullRomCurve3(rope.map((p) => new THREE.Vector3(p.x, p.y, p.z)));
  const length = curve.getLength();
  // The clasp swivels, so the strap is flat whichever face is up and only
  // twists while the card is turning.
  const yaw = Math.atan2(-cardRight.z, Math.abs(cardRight.x));
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const face = new THREE.Vector3();
  for (let i = 0; i <= STRAP_SEGMENTS; i += 1) {
    const t = i / STRAP_SEGMENTS;
    curve.getPointAt(t, point);
    curve.getTangentAt(t, tangent);
    side.set(Math.cos(yaw * t), 0, -Math.sin(yaw * t));
    side.addScaledVector(tangent, -side.dot(tangent)).normalize();
    face.crossVectors(tangent, side).normalize();
    const u = (t * length) / (width * REPEAT_WIDTHS);
    for (let k = 0; k < 2; k += 1) {
      const v = i * 2 + k;
      const offset = (k - 0.5) * width;
      position.setXYZ(
        v,
        point.x + side.x * offset,
        point.y + side.y * offset,
        point.z + side.z * offset,
      );
      normal.setXYZ(v, face.x, face.y, face.z);
      uv.setXY(v, u, k);
    }
  }
  position.needsUpdate = true;
  normal.needsUpdate = true;
  uv.needsUpdate = true;
  geometry.computeBoundingSphere();
}

/** Woven strap with a repeating wordmark, drawn at runtime (no image asset). */
export function createStrapTexture(edgeColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2b2f36';
    ctx.fillRect(0, 0, 512, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let x = 0; x < 512; x += 4) {
      for (let y = x % 8 === 0 ? 0 : 2; y < 32; y += 4) ctx.fillRect(x, y, 2, 2);
    }
    ctx.fillStyle = edgeColor;
    ctx.fillRect(0, 1, 512, 2);
    ctx.fillRect(0, 29, 512, 2);
    ctx.fillStyle = 'rgba(244,244,244,0.82)';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('DENVER.DEV  \u00b7', 128, 17);
    ctx.fillText('DENVER.DEV  \u00b7', 384, 17);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
