// The small things that live in the world: people, the van, the broken parcel and the letters in the air.
import * as THREE from "../vendor/three/three.module.min.js";
import { ball, box, clay, cone, lit, make, pill, tube } from "./shapes.js";

const CARDBOARD = "#d9a566";

/** A wooden peg doll. */
export function person(coat, hair) {
  return make([
    [pill(0.036, 0.075), clay(coat, 0.6), [0, 0.07, 0]],
    [ball(0.036), clay("#f0c79c", 0.6), [0, 0.182, 0]],
    [ball(0.038), clay(hair), [0, 0.193, -0.008]],
  ]);
}

/** A cardboard box somebody dropped: one top corner is crushed in and the lid has torn. */
export function brokenParcel(size = 0.2) {
  const shape = new THREE.BoxGeometry(1, 0.72, 0.8, 5, 4, 5);
  const at = shape.attributes.position,
    corner = new THREE.Vector3(0.5, 0.36, 0.4),
    p = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i);
    const near = Math.max(0, 1 - p.distanceTo(corner) / 0.62);
    const crease = Math.sin(p.x * 7 - p.z * 8) * 0.03 * near;
    p.addScaledVector(corner, -near * 0.62).addScalar(crease);
    at.setXYZ(i, p.x, p.y, p.z);
  }
  shape.computeVertexNormals();
  const card = clay(CARDBOARD, 0.9).clone();
  card.flatShading = true;
  const group = make([
    [shape, card],
    [box(0.16, 0.012, 0.82, 0.002), clay("#f1dfb8"), [-0.2, 0.362, 0]],
    [box(0.16, 0.5, 0.012, 0.002), clay("#f1dfb8"), [-0.2, 0.11, 0.402]],
    [
      box(0.42, 0.02, 0.3, 0.004),
      clay("#c08d50", 0.9),
      [0.12, 0.42, -0.24],
      [-0.7, 0.2, 0.16],
    ],
    [box(0.2, 0.17, 0.012, 0.002), clay("#c8472f"), [-0.34, -0.1, 0.405]],
  ]);
  group.scale.setScalar(size);
  group.position.y = 0.36 * size;
  return make([]).add(group);
}

/** Torn labels that fell out of it. */
export function tornLabels() {
  const colors = ["#fff3d8", "#c8472f", "#5d8f86", "#fff3d8", "#e0a94a"];
  return make(
    colors.map((color, i) => [
      box(0.05, 0.004, 0.034, 0.001),
      clay(color, 0.9),
      [Math.sin(i * 2.4) * 0.1, 0.012 + i * 0.002, Math.cos(i * 2.4) * 0.07],
      [0.1, i * 1.3, 0.12],
    ]),
  );
}

export function van() {
  const wheels = [
    [-0.06, 1],
    [0.1, 1],
    [-0.06, -1],
    [0.1, -1],
  ].map(([x, z]) => [
    tube(0.028, 0.028, 0.02, 18),
    clay("#20242f"),
    [x, 0.028, z * 0.055],
    [Math.PI / 2, 0, 0],
  ]);
  const group = make([
    [box(0.2, 0.12, 0.11, 0.025), clay("#c8472f", 0.4), [0, 0.09, 0]],
    [box(0.08, 0.075, 0.1, 0.02), clay("#f4e6c8", 0.4), [0.12, 0.07, 0]],
    [box(0.02, 0.034, 0.08, 0.004), clay("#33415f", 0.3), [0.153, 0.088, 0]],
    [box(0.1, 0.05, 0.004, 0.002), clay("#f4e6c8"), [-0.01, 0.1, 0.056]],
    ...wheels,
    [ball(0.014), lit("#ffe2a6", 4), [0.162, 0.055, 0.03]],
    [ball(0.014), lit("#ffe2a6", 4), [0.162, 0.055, -0.03]],
  ]);
  const load = brokenParcel(0.095);
  load.position.set(-0.02, 0.15, 0);
  load.rotation.y = 0.25;
  group.add(load);
  return group;
}

export function paperPlane() {
  const nose = [0, 0, 0.13],
    tail = [0, 0, -0.09],
    keel = [0, -0.035, -0.09],
    [left, right] = [-1, 1].map((side) => [0.075 * side, 0.018, -0.09]);
  const at = [nose, left, tail, nose, tail, right, nose, keel, tail].flat();
  const shape = new THREE.BufferGeometry();
  shape.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(at), 3),
  );
  shape.computeVertexNormals();
  const paper = new THREE.MeshStandardMaterial({
    color: "#fffaf0",
    emissive: "#ffe2b0",
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  return make([[shape, paper]]);
}

/** The investigator: a small robot with a detective's cap, and a glass it leans over the papers. */
export function robot() {
  const cream = clay("#f4e6c8", 0.5);
  const body = make([
    [box(0.16, 0.15, 0.13, 0.045), cream, [0, 0.09, 0]],
    [box(0.19, 0.145, 0.15, 0.055), cream, [0, 0.235, 0]],
    [box(0.145, 0.09, 0.02, 0.01), clay("#20242f", 0.3), [0, 0.235, 0.072]],
    [ball(0.09), clay("#8a5a34"), [0, 0.292, 0]],
    [tube(0.11, 0.115, 0.014), clay("#6f4526"), [0, 0.31, 0.02]],
    [cone(0.02, 0.03, 14), clay("#c8472f"), [0, 0.39, 0]],
  ]);
  const eyes = make(
    [-0.035, 0.035].map((x) => [
      ball(0.016),
      lit("#ffe2a6", 3.4),
      [x, 0.238, 0.082],
    ]),
  );
  body.add(eyes);
  return { body, eyes };
}
