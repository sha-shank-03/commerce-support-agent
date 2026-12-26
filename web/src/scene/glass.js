// What surrounds the planet: the glass dome on its stand, the fireflies and the warm dark.
import * as THREE from "../vendor/three/three.module.min.js";
import { lit } from "./shapes.js";
import { randomFrom } from "./textures.js";

const FIREFLIES = 150;

const DOME = {
  vertexShader: `varying vec3 n, v;
    void main() {
      n = normalize(normalMatrix * normal);
      vec4 p = modelViewMatrix * vec4(position, 1.);
      v = normalize(-p.xyz);
      gl_Position = projectionMatrix * p;
    }`,
  // The clamp matters: a tiny negative number under pow() would turn into a black hole.
  fragmentShader: `varying vec3 n, v;
    uniform float shown;
    void main() {
      vec3 m = normalize(n);
      float rim = pow(clamp(1. - abs(dot(m, normalize(v))), 0., 1.), 4.2);
      float shine = smoothstep(.9, .99, dot(m, normalize(vec3(-.62, .62, .48)))) * .5
        + smoothstep(.955, .995, dot(m, normalize(vec3(.7, -.42, .55)))) * .22;
      gl_FragColor = vec4(mix(vec3(1., .74, .42), vec3(1.), shine), (rim * .62 + shine * .45) * shown);
    }`,
};

function makeStand() {
  const wood = new THREE.MeshStandardMaterial({
    color: "#3a1e10",
    roughness: 0.42,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: "#e0a94a",
    metalness: 1,
    roughness: 0.25,
  });
  const stand = new THREE.Group();
  const add = (shape, material, y, flat) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.y = y;
    if (flat) mesh.rotation.x = Math.PI / 2;
    stand.add(mesh);
  };
  add(new THREE.CylinderGeometry(1.95, 2.15, 0.34, 120), wood, -2.98);
  add(new THREE.CylinderGeometry(2.3, 2.42, 0.2, 120), wood, -3.24);
  add(new THREE.TorusGeometry(2.0, 0.055, 20, 140), gold, -2.78, true);
  const glow = lit("#ffb14d", 2.6);
  add(new THREE.TorusGeometry(2.36, 0.028, 16, 140), glow, -3.13, true);
  return stand;
}

/** `show(1)` is the closed dome, `show(0)` no glass at all. */
export function makeGlass() {
  const material = new THREE.ShaderMaterial({
    ...DOME,
    transparent: true,
    depthWrite: false,
    uniforms: { shown: { value: 1 } },
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.14, 96, 64), material);
  const group = new THREE.Group();
  group.add(dome, makeStand());
  return {
    group,
    show(share) {
      material.uniforms.shown.value = Math.max(0, share);
      dome.visible = share > 0;
    },
  };
}

export function makeFireflies() {
  const random = randomFrom(19);
  const at = Array.from({ length: FIREFLIES }, () => [
    (random() - 0.5) * 12,
    (random() - 0.4) * 8,
    (random() - 0.5) * 10,
  ]).flat();
  const luck = Array.from({ length: FIREFLIES }, random);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  shape.setAttribute("luck", new THREE.Float32BufferAttribute(luck, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, size: { value: 60 }, cheer: { value: 0 } },
    vertexShader: `attribute float luck;
      uniform float time, size, cheer;
      varying float a;
      void main() {
        vec3 p = position;
        p.x += sin(time * .3 + luck * 40.) * .5;
        p.y += sin(time * .23 + luck * 70.) * .4 + cheer * luck * 1.6;
        vec4 v = modelViewMatrix * vec4(p, 1.);
        a = (.25 + .75 * pow(.5 + .5 * sin(time * (.6 + luck) + luck * 90.), 3.)) * (1. + cheer);
        gl_Position = projectionMatrix * v;
        gl_PointSize = size * (.25 + luck * luck * 1.5) / max(1.2, -v.z);
      }`,
    fragmentShader: `varying float a;
      void main() {
        float d = length(gl_PointCoord - .5);
        gl_FragColor = vec4(1., .74, .36, smoothstep(.5, .32, d) * a * .42);
      }`,
  });
  return { points: new THREE.Points(shape, material), set: material.uniforms };
}

/** Almost black, with a warm glow behind the planet. */
export const makeSky = () =>
  new THREE.Mesh(
    new THREE.SphereGeometry(60, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 d;
        void main() {
          d = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `varying vec3 d;
        void main() {
          float glow = exp(-pow(distance(d, vec3(.0, .02, -1.)) * 1.9, 2.));
          gl_FragColor = vec4(mix(vec3(.006, .004, .003), vec3(.075, .03, .009), glow), 1.);
        }`,
    }),
  );
