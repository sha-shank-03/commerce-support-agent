// Six places, one for each part of the tale. Each stands on its own origin and faces +z.
import * as THREE from "../vendor/three/three.module.min.js";
import { brokenParcel, person, robot, tornLabels, van } from "./figures.js";
import {
  ball,
  box,
  brass,
  clay,
  cone,
  gable,
  lampPost,
  lit,
  make,
  pill,
  ring,
  tube,
  windows,
} from "./shapes.js";

const PUFFS = 5;
const RING_FADE = 8;
const NEVER = -99;
const BOOK_HEIGHT = 0.82;

/** Adds things to a group at a place, turned about their own axis. */
function put(group, thing, [x, y, z], turn = 0) {
  thing.position.add(new THREE.Vector3(x, y, z));
  thing.rotation.y += turn;
  group.add(thing);
  return thing;
}

function smokeFrom(group, at) {
  const smoke = make(
    Array.from({ length: PUFFS }, () => [
      ball(0.04),
      new THREE.MeshStandardMaterial({
        color: "#c9b8a4",
        transparent: true,
        roughness: 1,
      }),
    ]),
  );
  put(group, smoke, at);
  return (t) =>
    smoke.children.forEach((puff, i) => {
      const k = (t * 0.16 + i / PUFFS) % 1;
      puff.position.set(Math.sin(k * 4 + i) * 0.05 + k * 0.1, k * 0.42, 0);
      puff.scale.setScalar(0.4 + k * 1.3);
      puff.material.opacity = 0.45 * (1 - k);
      puff.castShadow = false;
    });
}

function house() {
  const fence = [-0.5, -0.42, -0.34, -0.26].map((x) => [
    box(0.03, 0.12, 0.014, 0.006),
    clay("#fff3d8"),
    [x, 0.06, 0.36],
  ]);
  const group = make([
    [box(0.52, 0.3, 0.4), clay("#f0d9b0"), [-0.16, 0.15, 0]],
    [gable(0.66, 0.28, 0.5), clay("#2f5d62"), [-0.16, 0.3, 0]],
    [box(0.08, 0.26, 0.08), clay("#a34a30"), [-0.34, 0.5, -0.08]],
    [box(0.14, 0.21, 0.02), clay("#8f3a24"), [-0.12, 0.105, 0.205]],
    [ball(0.011), brass(), [-0.075, 0.1, 0.22]],
    [box(0.24, 0.03, 0.12), clay("#cbb68f"), [-0.12, 0.015, 0.26]],
    ...windows([
      [-0.32, 0.17, 0.202],
      [0.03, 0.17, 0.202],
      [-0.16, 0.41, 0.264],
    ]),
    ...fence,
    [box(0.24, 0.016, 0.01, 0.004), clay("#fff3d8"), [-0.38, 0.08, 0.36]],
    ...lampPost(-0.6, 0.24),
  ]);
  put(group, brokenParcel(0.24), [0.23, 0, 0.3], -0.45);
  put(group, tornLabels(), [0.44, 0, 0.36]);
  put(group, person("#c8472f", "#5d351c"), [0.06, 0.02, 0.3], 0.5);
  const parked = put(group, van(), [0.62, 0, 0.02], -0.5);
  parked.scale.setScalar(1.35);
  return { group, move: smokeFrom(group, [-0.34, 0.66, -0.08]) };
}

function investigator() {
  const paper = clay("#fff7e4", 0.9);
  const pile = Array.from({ length: 9 }, (_, i) => [
    box(0.15, 0.008, 0.11, 0.003),
    paper,
    [0.34, 0.2 + i * 0.01, 0.34],
    [0, Math.sin(i * 7) * 0.2, 0],
  ]);
  const group = make([
    [box(0.62, 0.38, 0.36), clay("#33415f"), [-0.08, 0.19, -0.2]],
    [gable(0.74, 0.28, 0.46), clay("#c9793a"), [-0.08, 0.38, -0.2]],
    ...windows([
      [-0.27, 0.22, -0.012],
      [0.11, 0.22, -0.012],
    ]),
    [ball(0.05), lit("#ffd38a", 2.6), [-0.08, 0.5, 0.035]],
    [box(0.66, 0.025, 0.22), clay("#7b4a28"), [0.12, 0.185, 0.34]],
    ...[-0.16, 0.4].map((x) => [
      box(0.03, 0.18, 0.18),
      clay("#5d351c"),
      [x, 0.09, 0.34],
    ]),
    ...pile,
    [box(0.13, 0.004, 0.1, 0.001), paper, [0.08, 0.2, 0.36], [0, 0.2, 0]],
    ...lampPost(-0.52, 0.3),
  ]);
  const { body, eyes } = robot();
  body.scale.setScalar(1.18);
  put(group, body, [0.06, 0.05, 0.16]);
  const glass = make([
    [ring(0.062, 0.011), brass()],
    [tube(0.011, 0.014, 0.1, 14), clay("#5d351c"), [0, -0.12, 0]],
  ]);
  put(group, glass, [0.1, 0.32, 0.42]);
  return {
    group,
    move: (t) => {
      eyes.children.forEach((eye) => {
        eye.scale.y = t % 3.7 < 0.13 ? 0.1 : 1;
      });
      body.rotation.y = Math.sin(t * 0.8) * 0.22;
      glass.position.x = 0.12 + Math.sin(t * 0.8) * 0.1;
      glass.rotation.set(-0.5, 0, -0.5 + Math.sin(t * 0.8) * 0.2);
    },
  };
}

function warehouse() {
  const stacks = [
    [0.6, 0.06, 0.1],
    [0.6, 0.17, 0.1],
    [0.72, 0.06, 0.05],
    [0.62, 0.06, -0.04],
    [-0.62, 0.06, 0.16],
    [-0.6, 0.17, 0.14],
  ].map((at, i) => [
    box(0.11, 0.11, 0.11, 0.01),
    clay(i % 2 ? "#c99355" : "#dba968"),
    at,
    [0, i * 0.4, 0],
  ]);
  const bays = [-0.26, 0.2].flatMap((x) => [
    [box(0.3, 0.25, 0.02), lit("#ffbd66", 1.5), [x, 0.125, 0.232]],
    [box(0.3, 0.05, 0.03), clay("#38435f"), [x, 0.27, 0.236]],
    ...[-0.08, 0.04].map((dx, i) => [
      box(0.1, 0.1 + i * 0.05, 0.03),
      clay("#a8733c"),
      [x + dx, 0.05 + i * 0.025, 0.238],
    ]),
  ]);
  const group = make([
    [box(1, 0.36, 0.46), clay("#d8bf97"), [0, 0.18, 0]],
    ...[-0.375, -0.125, 0.125, 0.375].map((x) => [
      gable(0.25, 0.13, 0.48),
      clay("#38435f"),
      [x, 0.36, 0],
    ]),
    ...bays,
    ...stacks,
    [box(0.18, 0.03, 0.44), clay("#4a4038"), [-0.03, 0.045, 0.44]],
    ...lampPost(0.46, 0.34),
  ]);
  const boxes = make(
    [0, 1, 2].map(() => [box(0.09, 0.08, 0.09, 0.01), clay("#dba968")]),
  );
  put(group, boxes, [-0.03, 0.1, 0]);
  put(group, person("#33415f", "#2a2018"), [0.22, 0, 0.4], -0.7);
  return {
    group,
    move: (t) =>
      boxes.children.forEach((crate, i) => {
        const k = (t * 0.12 + i / 3) % 1;
        crate.position.z = 0.24 + k * 0.4;
        crate.scale.setScalar(Math.min(1, k * 9, (1 - k) * 9));
      }),
  };
}

function library() {
  const stone = clay("#e6d5b0"),
    step = clay("#d9c69f");
  const group = make([
    [box(0.86, 0.05, 0.64), clay("#cbb68f"), [0, 0.025, 0]],
    [box(0.76, 0.05, 0.56), step, [0, 0.075, 0]],
    [box(0.62, 0.34, 0.32), stone, [0, 0.27, -0.03]],
    ...[-0.26, -0.13, 0.13, 0.26].map((x) => [
      tube(0.03, 0.036, 0.34),
      clay("#f6ead0"),
      [x, 0.27, 0.21],
    ]),
    [box(0.74, 0.05, 0.54), step, [0, 0.465, 0]],
    [gable(0.74, 0.17, 0.5), stone, [0, 0.49, 0]],
    [box(0.14, 0.23, 0.02), lit("#ff9a4d", 2.2), [0, 0.215, 0.135]],
    ...lampPost(0.52, 0.24),
    ...lampPost(-0.52, 0.24),
  ]);
  const book = openBook();
  put(group, book.group, [0, BOOK_HEIGHT, 0.04]);
  return { group, move: book.move };
}

/** An open book in the air, with a page that keeps turning. */
function openBook() {
  const paper = clay("#dccba6", 0.95),
    cover = clay("#8f3a24");
  const half = (side) => [
    [
      box(0.25, 0.024, 0.32, 0.008),
      cover,
      [side * 0.122, -0.018, 0],
      [0, 0, side * 0.22],
    ],
    [
      box(0.225, 0.04, 0.29, 0.008),
      paper,
      [side * 0.114, 0.014, 0],
      [0, 0, side * 0.22],
    ],
  ];
  const group = make([...half(-1), ...half(1)]);
  const page = new THREE.Group();
  page.add(
    ...make([[box(0.21, 0.003, 0.28, 0.001), paper, [0.105, 0, 0]]]).children,
  );
  page.position.y = 0.03;
  group.add(page);
  group.rotation.x = 0.62;
  return {
    group,
    move: (t) => {
      const k = Math.min(1, (t * 0.35) % 1.5);
      page.rotation.z = 0.24 + (Math.PI - 0.48) * k * k * (3 - 2 * k);
      group.position.y = BOOK_HEIGHT + Math.sin(t * 1.3) * 0.022;
      group.rotation.y = Math.sin(t * 0.5) * 0.25;
    },
  };
}

/** A rulebook as big as a house, with a gate in front that only opens when the rules agree. */
function rulebook() {
  const green = clay("#2f6b52", 0.6);
  const corner = [-1, 1].flatMap((x) =>
    [0.06, 0.7].map((y) => [
      box(0.07, 0.07, 0.03, 0.008),
      brass(),
      [x * 0.24, y, 0.115],
    ]),
  );
  const group = make([
    [box(0.56, 0.76, 0.05, 0.02), green, [0, 0.38, 0.085]],
    [box(0.56, 0.76, 0.05, 0.02), green, [0, 0.38, -0.115]],
    [box(0.06, 0.76, 0.25, 0.024), green, [-0.27, 0.38, -0.015]],
    [box(0.5, 0.72, 0.16, 0.01), clay("#fff1d2", 0.95), [0.02, 0.38, -0.015]],
    ...corner,
    [box(0.15, 0.2, 0.02), lit("#ffbd66", 2), [0, 0.11, 0.115]],
    [
      box(0.035, 0.11, 0.02, 0.008),
      brass(),
      [-0.055, 0.45, 0.115],
      [0, 0, 0.75],
    ],
    [
      box(0.035, 0.21, 0.02, 0.008),
      brass(),
      [0.045, 0.485, 0.115],
      [0, 0, -0.65],
    ],
    [box(0.06, 0.22, 0.06), clay("#f0e0c0"), [-0.34, 0.11, 0.4]],
    [ball(0.03), lit("#8fd07a", 2.4), [-0.34, 0.25, 0.4]],
    ...lampPost(0.48, 0.2),
  ]);
  const arm = make(
    Array.from({ length: 6 }, (_, i) => [
      box(0.1, 0.03, 0.03, 0.006),
      clay(i % 2 ? "#fff3d8" : "#c8472f"),
      [0.05 + i * 0.1, 0, 0],
    ]),
  );
  put(group, arm, [-0.33, 0.18, 0.44]);
  put(group, person("#2f6b52", "#8a5a34"), [0.4, 0, 0.42], -0.6);
  return {
    group,
    move: (t) => {
      const k = Math.sin(t * 0.55) * 0.5 + 0.5;
      arm.rotation.z = Math.max(0, k * 2 - 1) * 1.1;
    },
  };
}

function bellShape() {
  const curve = [
    [0.0, 0.2],
    [0.05, 0.2],
    [0.075, 0.16],
    [0.085, 0.08],
    [0.12, 0.01],
    [0.13, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const metal = brass().clone();
  metal.side = THREE.DoubleSide;
  return make([
    [new THREE.LatheGeometry(curve, 48), metal, [0, -0.22, 0]],
    [ball(0.03), clay("#5d351c"), [0, -0.23, 0]],
  ]);
}

function bell() {
  const posts = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, z]) => [
    box(0.05, 0.42, 0.05),
    clay("#7b4a28"),
    [x * 0.15, 0.56, z * 0.15],
  ]);
  const group = make([
    [box(0.46, 0.36, 0.46), clay("#e9d9b4"), [0, 0.18, 0]],
    [box(0.13, 0.2, 0.02), lit("#ffbd66", 2), [0, 0.12, 0.232]],
    ...posts,
    [cone(0.34, 0.26, 4), clay("#b5522f"), [0, 0.9, 0], [0, Math.PI / 4, 0]],
    [ball(0.03), brass(), [0, 1.05, 0]],
    [pill(0.006, 0.34), clay("#f0e0c0"), [0.25, 0.42, 0.25]],
    ...lampPost(-0.42, 0.26),
  ]);
  put(group, person("#e0a94a", "#2a2018"), [0.3, 0, 0.3], -0.6);
  const swing = new THREE.Group();
  swing.add(bellShape());
  swing.position.y = 0.76;
  group.add(swing);
  let rung = NEVER;
  return {
    group,
    ring: (t) => {
      rung = t;
    },
    move: (t) => {
      const since = t - rung;
      swing.rotation.z =
        since < RING_FADE
          ? Math.sin(since * 6.4) * 0.75 * Math.exp(-since * 0.5)
          : Math.sin(t * 0.7) * 0.04;
    },
  };
}

export const BUILDERS = {
  house,
  investigator,
  warehouse,
  library,
  rulebook,
  bell,
};
