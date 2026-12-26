// Little world: a planet under glass. From outside it turns slowly; inside, it brings each place to you.
import * as THREE from "../vendor/three/three.module.min.js";
import { EffectComposer } from "../vendor/three/EffectComposer.js";
import { OutputPass } from "../vendor/three/OutputPass.js";
import { RenderPass } from "../vendor/three/RenderPass.js";
import { UnrealBloomPass } from "../vendor/three/UnrealBloomPass.js";
import { makeFireflies, makeGlass, makeSky } from "./glass.js";
import { makePlanet, standing } from "./planet.js";
import { clamp, createStage, damp, softReflections } from "./stage.js";

const EXPOSURE = 1.02;
const BLOOM = 0.5;
const NARROW = 0.9;
/** In a window lower than this the camera steps back, so tall places clear the menu. */
const LOW_WINDOW = 760;
/** Lower still, as on a phone lying down, the words stand beside the place instead of below it. */
const FLAT_WINDOW = 480;
/** A moment with the letters in the air, for readers who prefer no movement. */
const STILL_TIME = 6.4;
/** The planet starts with the customer's house and the investigator in front. */
const FIRST_VIEW = -0.8;
const TURN_SPEED = 1.9;
const ENTER_SPEED = 1.5;
const TILT_LIMIT = 0.9;
const UP = new THREE.Vector3(0, 1, 0);
const ACROSS = new THREE.Vector3(1, 0, 0);
const FACING = new THREE.Quaternion().setFromAxisAngle(ACROSS, 0.36);

function lightScene(scene) {
  const sun = new THREE.DirectionalLight("#ffd9a6", 2.9),
    cool = new THREE.DirectionalLight("#6f86c9", 0.9),
    fire = new THREE.PointLight("#ff9a3d", 7, 7);
  sun.position.set(-4.5, 6, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const reach = { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6 };
  Object.assign(sun.shadow.camera, { ...reach, near: 1, far: 16 });
  Object.assign(sun.shadow, { bias: -0.0008, normalBias: 0.02, radius: 4 });
  cool.position.set(5, 2, -5);
  fire.position.set(0.9, 3, 2.6);
  scene.add(sun, cool, fire);
}

function makeGlow({ renderer, scene, camera }) {
  const target = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, target),
    bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), BLOOM, 0.7, 0.92);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  return { composer, bloom };
}

/** Dragging turns the world; inside, it swings back when let go. */
function followDrag(host, isInside) {
  const goal = { x: 0, y: 0 },
    now = { x: 0, y: 0 };
  let from = null;
  const start = (e) => {
    from = { x: e.clientX, y: e.clientY, dx: goal.x, dy: goal.y };
  };
  const move = (e) => {
    if (!from) return;
    goal.x = from.dx + (e.clientX - from.x) * 0.006;
    const tilt = from.dy + (e.clientY - from.y) * 0.004;
    goal.y = clamp(tilt, -TILT_LIMIT, TILT_LIMIT);
  };
  const settle = () => Object.assign(goal, { x: 0, y: 0 });
  const end = () => {
    from = null;
    if (isInside()) settle();
  };
  const outside = [
    ["pointermove", move],
    ["pointerup", end],
    ["pointercancel", end],
  ];
  host.addEventListener("pointerdown", start);
  outside.forEach(([name, act]) => addEventListener(name, act));
  return {
    now,
    settle,
    step(dt) {
      now.x = damp(now.x, goal.x, 7, dt);
      now.y = damp(now.y, goal.y, 7, dt);
      return Math.abs(now.x - goal.x) + Math.abs(now.y - goal.y) > 0.001;
    },
    stop() {
      host.removeEventListener("pointerdown", start);
      outside.forEach(([name, act]) => removeEventListener(name, act));
    },
  };
}

/** `k` is 0 outside the glass and 1 inside. */
function aimCamera(camera, canvas, k, pointer) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    narrow = w / h < NARROW,
    beside = !narrow && h <= FLAT_WINDOW,
    low = clamp((LOW_WINDOW - h) / LOW_WINDOW) * 4,
    [far, near] = narrow ? [24, 10.4] : [15, 7.1 + low];
  camera.position.set(
    pointer.x * (0.8 - k * 0.35),
    0.7 + k * (narrow ? 2.7 : 2.25) - pointer.y * 0.3,
    far + (near - far) * k,
  );
  const aimY = narrow ? 0.4 + k * 1.35 : -0.15 + k * 2.22;
  camera.lookAt(0, aimY, k * 0.7);
  const aside = narrow ? 0 : -0.2 * w * (beside ? 1 : 1 - k),
    raised = beside ? -0.12 : 0.09,
    lift = narrow ? h * (0.13 - 0.03 * k) : h * raised * k;
  camera.setViewOffset(w, h, aside, lift, w, h);
}

/** How the planet is turned: slowly round and round, or with one place in front. */
function planetTurn(state, time) {
  if (!state.place)
    return new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0.42, time * 0.12 + FIRST_VIEW, 0.1),
    );
  const sway = Math.sin(time * 0.25) * 0.14;
  return FACING.clone()
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, sway))
    .multiply(standing(state.place).invert());
}

function buildWorld(stage) {
  const planet = makePlanet(),
    glass = makeGlass(),
    flies = makeFireflies(),
    world = new THREE.Group();
  world.add(planet.planet);
  stage.scene.add(makeSky(), world, glass.group, flies.points);
  lightScene(stage.scene);
  return { planet, glass, flies, world, ...makeGlow(stage) };
}

/** One frame. Returns false when nothing moved, which only matters for a still scene. */
function drawer(stage, parts, state, drag, still) {
  const { planet, glass, flies, world, bloom } = parts;
  const turn = new THREE.Quaternion();
  let inside = 0,
    cheer = 0;
  return ({ dt, time, pointer }) => {
    const now = still ? STILL_TIME : time,
      goal = Number(Boolean(state.place));
    state.time = now;
    inside = still ? goal : damp(inside, goal, ENTER_SPEED, dt);
    cheer = still ? Number(state.rung) : damp(cheer, +state.rung, 1.4, dt);
    const dragged = drag.step(dt),
      changed = state.changed;
    state.changed = false;
    planet.move(now);
    const quick = still ? 1 : 1 - Math.exp(-TURN_SPEED * dt);
    planet.planet.quaternion.slerp(planetTurn(state, now), quick);
    world.quaternion
      .setFromAxisAngle(UP, drag.now.x)
      .multiply(turn.setFromAxisAngle(ACROSS, drag.now.y));
    aimCamera(stage.camera, stage.canvas, inside, pointer);
    glass.show(1 - inside * 2.4);
    flies.set.time.value = now;
    flies.set.cheer.value = cheer;
    bloom.strength = BLOOM + cheer * 0.4;
    stage.renderer.toneMappingExposure = EXPOSURE + cheer * 0.3;
    return changed || dragged;
  };
}

function furnish(stage, host, still) {
  softReflections(stage, 0.16);
  const state = { place: null, rung: false, changed: true, time: 0 };
  const parts = buildWorld(stage),
    drag = followDrag(host, () => state.place !== null);
  const { composer, flies, planet } = parts;
  stage.start(drawer(stage, parts, state, drag, still), {
    size(w, h, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      flies.set.size.value = h * dpr * 0.11;
    },
    render: () => composer.render(),
  });
  return {
    /** `place` null: outside the glass. `rung`: the bell has just been rung. */
    show({ place, rung }) {
      if (rung && !state.rung) planet.ring(state.time);
      Object.assign(state, { place, rung, changed: true });
      drag.settle();
    },
    hold: stage.hold,
    stop() {
      drag.stop();
      composer.dispose();
      stage.stop();
    },
  };
}

/** Draws the world inside `host`. `still`: the reader prefers less movement. */
export async function openWorld(host, { still }) {
  const stage = createStage(host, {
    exposure: EXPOSURE,
    maxDpr: 1.75,
    fov: 30,
    still,
  });
  try {
    return furnish(stage, host, still);
  } catch (error) {
    stage.stop();
    throw error;
  }
}
