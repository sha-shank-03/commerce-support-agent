// The toy box: plain shapes and the few materials everything in the little world is made of.
import * as THREE from "../vendor/three/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/three/RoundedBoxGeometry.js";

const kept = new Map();
/** Each material is made once and shared. */
function keep(key, make) {
  if (!kept.has(key)) kept.set(key, make());
  return kept.get(key);
}

export const clay = (color, roughness = 0.78) =>
  keep(
    `clay ${color} ${roughness}`,
    () => new THREE.MeshStandardMaterial({ color, roughness }),
  );
export const brass = () =>
  keep(
    "brass",
    () =>
      new THREE.MeshStandardMaterial({
        color: "#e0a94a",
        metalness: 0.9,
        roughness: 0.28,
      }),
  );
/** Something that shines by itself: a window, a lamp, a light on a van. */
export const lit = (color = "#ffb14d", power = 2.2) =>
  keep(
    `lit ${color} ${power}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1a0f06",
        emissive: color,
        emissiveIntensity: power,
      }),
  );

export const box = (w, h, d, r = 0.015) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const tube = (top, bottom, h, sides = 28) =>
  new THREE.CylinderGeometry(top, bottom, h, sides);
export const ball = (r) => new THREE.SphereGeometry(r, 28, 20);
export const cone = (r, h, sides = 28) => new THREE.ConeGeometry(r, h, sides);
export const ring = (r, thick) => new THREE.TorusGeometry(r, thick, 14, 40);
export const pill = (r, h) => new THREE.CapsuleGeometry(r, h, 6, 16);

/** A pitched roof, `w` wide, `h` high and `d` deep, standing on its lower edge. */
export function gable(w, h, d) {
  const side = new THREE.Shape([
    new THREE.Vector2(-w / 2, 0),
    new THREE.Vector2(w / 2, 0),
    new THREE.Vector2(0, h),
  ]);
  return new THREE.ExtrudeGeometry(side, {
    depth: d,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  }).translate(0, 0, -d / 2);
}

/** A group from a list of [shape, material, position, rotation]. */
export function make(parts) {
  const group = new THREE.Group();
  parts.forEach(([shape, material, at = [0, 0, 0], turn = [0, 0, 0]]) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(...at);
    mesh.rotation.set(...turn);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  });
  return group;
}

export const lampPost = (x, z) => [
  [tube(0.008, 0.012, 0.3, 10), clay("#2a2018"), [x, 0.15, z]],
  [ball(0.034), lit("#ffc268", 3.4), [x, 0.32, z]],
  [cone(0.045, 0.03, 16), clay("#2a2018"), [x, 0.36, z]],
];

/** Steps, dark doors and lit windows are the same everywhere: [x, y, z] of each window. */
export const windows = (places, w = 0.12, h = 0.1) =>
  places.map((at) => [box(w, h, 0.02), lit(), at]);
