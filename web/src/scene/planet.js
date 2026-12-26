// The planet itself: ground, road, trees, the six places and the letters flying between them.
import * as THREE from "../vendor/three/three.module.min.js";
import { paperPlane, van } from "./figures.js";
import { BUILDERS } from "./places.js";
import { ball, clay, cone, lit, tube } from "./shapes.js";
import { clouds, randomFrom } from "./textures.js";

export const RADIUS = 2.2;
const UP = new THREE.Vector3(0, 1, 0);
/** Where each place stands: latitude and longitude in radians. The bell is on top of the world. */
const SPOTS = {
  house: [0.33, 0],
  investigator: [0.35, 1.22],
  warehouse: [0.33, 2.45],
  library: [0.36, 3.72],
  rulebook: [0.35, 4.98],
  bell: [1.3, 0.6],
};
const BUILDING_SIZE = 1.12;
const ROOM = 0.42;
const ROAD_WIDTH = 0.1;
const SCATTERED = 460;
const TREES = 74;
const STONES = 150;
const GRASS = 400;
/** Who writes to whom, as in the recording: the ticket, two look-ups, the request, the wait. */
const LETTERS = [
  ["house", "investigator"],
  ["investigator", "warehouse"],
  ["library", "investigator"],
  ["investigator", "rulebook"],
  ["rulebook", "bell"],
];
const TRAIL_DOTS = 48;
const PLANE_SIZE = 1.5;

const onPlanet = ([lat, lon], r = RADIUS) =>
  new THREE.Vector3(
    Math.cos(lat) * Math.sin(lon),
    Math.sin(lat),
    Math.cos(lat) * Math.cos(lon),
  ).multiplyScalar(r);

/** How something must be turned to stand upright at a spot. */
export const standing = (place) =>
  new THREE.Quaternion().setFromUnitVectors(UP, onPlanet(SPOTS[place], 1));

/** A sphere in patches of darker and lighter green. */
function greenSphere() {
  const shape = new THREE.SphereGeometry(RADIUS, 160, 110),
    at = shape.attributes.position,
    dark = new THREE.Color("#4e5a28"),
    light = new THREE.Color("#8a8a3e"),
    p = new THREE.Vector3(),
    color = new THREE.Color();
  const colors = [];
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i);
    const patch =
      Math.sin(p.x * 3.1 + p.y) *
        Math.sin(p.y * 2.7 - p.z * 1.3) *
        Math.sin(p.z * 3.3 + p.x) +
      Math.sin(p.x * 9 + p.z * 7) * 0.12;
    color.copy(dark).lerp(light, 0.5 + patch * 0.6);
    colors.push(color.r, color.g, color.b);
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return shape;
}

function makeGround() {
  const rough = new THREE.CanvasTexture(clouds(512, 5));
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(5, 3);
  const ground = new THREE.Mesh(
    greenSphere(),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      bumpMap: rough,
      bumpScale: 3,
    }),
  );
  const strip = new THREE.SphereGeometry(
    RADIUS * 1.003,
    160,
    4,
    0,
    Math.PI * 2,
    (Math.PI - ROAD_WIDTH) / 2,
    ROAD_WIDTH,
  );
  const road = new THREE.Mesh(
    strip,
    new THREE.MeshStandardMaterial({
      color: "#c79c62",
      roughness: 0.9,
      bumpMap: rough,
      bumpScale: 2,
    }),
  );
  ground.receiveShadow = road.receiveShadow = true;
  return [ground, road];
}

/** Free spots for trees, stones and grass, away from the road and the places. */
function freeSpots() {
  const random = randomFrom(77),
    busy = Object.values(SPOTS).map((spot) => onPlanet(spot, 1));
  const spots = [];
  while (spots.length < SCATTERED) {
    const lat = Math.asin(random() * 2 - 1),
      p = onPlanet([lat, random() * Math.PI * 2], 1);
    const free = busy.every((b) => b.angleTo(p) > ROOM);
    if (Math.abs(lat) > ROAD_WIDTH && free) spots.push(p);
  }
  return spots;
}

/** One shape, drawn many times at once. */
function field(shape, material, spots, lift) {
  const mesh = new THREE.InstancedMesh(shape, material, spots.length),
    matrix = new THREE.Matrix4();
  spots.forEach((spot, i) => {
    const size = 0.62 + ((i * 37) % 50) / 80;
    const turn = new THREE.Quaternion()
      .setFromUnitVectors(UP, spot)
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, i * 2.4));
    matrix.compose(
      spot.clone().multiplyScalar(RADIUS + lift * size),
      turn,
      new THREE.Vector3(size, size, size),
    );
    mesh.setMatrixAt(i, matrix);
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function makeNature() {
  const spots = freeSpots(),
    trees = spots.slice(0, TREES);
  return [
    field(tube(0.022, 0.032, 0.14, 10), clay("#5d351c"), trees, 0.06),
    field(cone(0.15, 0.24, 9), clay("#4c6b2f"), trees, 0.2),
    field(cone(0.12, 0.2, 9), clay("#5d7d38"), trees, 0.32),
    field(cone(0.085, 0.17, 9), clay("#6f9142"), trees, 0.43),
    field(
      new THREE.DodecahedronGeometry(0.045),
      clay("#a8957a"),
      spots.slice(TREES, STONES),
      0.01,
    ),
    field(
      cone(0.012, 0.075, 5),
      clay("#87a04a"),
      spots.slice(STONES, GRASS),
      0.03,
    ),
    field(ball(0.018), lit("#ffe0a0", 1.1), spots.slice(GRASS), 0.05),
  ];
}

/** The way from one place to another, high over the ground: 0 to 1. */
function flightPath([fromPlace, toPlace]) {
  const from = onPlanet(SPOTS[fromPlace], 1),
    turn = new THREE.Quaternion().setFromUnitVectors(
      from,
      onPlanet(SPOTS[toPlace], 1),
    );
  return (t) =>
    from
      .clone()
      .applyQuaternion(new THREE.Quaternion().slerp(turn, t))
      .multiplyScalar(RADIUS + 0.45 + Math.sin(t * Math.PI) * 0.42);
}

function makeTrails(paths) {
  const dots = paths.flatMap((where) =>
    Array.from({ length: TRAIL_DOTS - 3 }, (_, i) =>
      where((i + 2) / TRAIL_DOTS).toArray(),
    ).flat(),
  );
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(dots, 3));
  return new THREE.Points(
    shape,
    new THREE.PointsMaterial({
      color: "#ffdba3",
      size: 0.022,
      transparent: true,
      opacity: 0.6,
    }),
  );
}

/** Letters on their way, each along a dotted trail. */
function makeLetters() {
  const paths = LETTERS.map(flightPath),
    group = new THREE.Group(),
    look = new THREE.Matrix4();
  const planes = paths.map((where) => ({ where, body: paperPlane() }));
  group.add(makeTrails(paths), ...planes.map(({ body }) => body));
  const move = (t) =>
    planes.forEach(({ where, body }, n) => {
      const k = (t * 0.085 + n * 0.23) % 1,
        here = where(k);
      body.position.copy(here);
      look.lookAt(where(Math.min(1, k + 0.02)), here, here.clone().normalize());
      body.quaternion.setFromRotationMatrix(look);
      body.rotateZ(Math.sin(t * 2 + n) * 0.22);
      body.scale.setScalar(PLANE_SIZE * Math.min(1, k * 12, (1 - k) * 12));
    });
  return { group, move };
}

/** A van that never stops driving round the world. */
function makeTraffic() {
  const track = new THREE.Group(),
    body = van();
  body.position.set(0, 0, RADIUS * 1.003);
  body.rotation.set(Math.PI / 2, 0, 0);
  body.scale.setScalar(1.25);
  track.add(body);
  return {
    track,
    move: (t) => {
      track.rotation.y = t * 0.09 + 0.55;
    },
  };
}

export function makePlanet() {
  const planet = new THREE.Group();
  const places = Object.fromEntries(
    Object.entries(BUILDERS).map(([name, build]) => {
      const place = build();
      place.group.quaternion.copy(standing(name));
      place.group.position.copy(onPlanet(SPOTS[name], RADIUS - 0.012));
      place.group.scale.setScalar(BUILDING_SIZE);
      return [name, place];
    }),
  );
  const letters = makeLetters(),
    traffic = makeTraffic();
  planet.add(
    ...makeGround(),
    ...makeNature(),
    ...Object.values(places).map(({ group }) => group),
    letters.group,
    traffic.track,
  );
  return {
    planet,
    ring: (t) => places.bell.ring(t),
    move(t) {
      letters.move(t);
      traffic.move(t);
      Object.values(places).forEach((place) => place.move(t));
    },
  };
}
