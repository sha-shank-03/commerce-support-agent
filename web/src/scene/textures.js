// Every surface is painted in code, so the page carries no stock pictures.
const CLOUD_LAYERS = [
  [4, 0.6],
  [9, 0.45],
  [24, 0.35],
  [80, 0.25],
];
const FINE_GRAIN = 0.18;

/** The same "random" numbers on every visit (mulberry32). */
export function randomFrom(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasOf(width, height, paint = () => {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  return canvas;
}

const speckle = (size, random) =>
  canvasOf(size, size, (g) => {
    const data = g.createImageData(size, size);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = random() * 255;
      data.data.set([v, v, v, 255], i);
    }
    g.putImageData(data, 0, 0);
  });

/** Cloudy grey noise: a few layers of speckle, from very large to very fine. */
export function clouds(
  size,
  seed,
  layers = [...CLOUD_LAYERS, [size, FINE_GRAIN]],
) {
  const random = randomFrom(seed);
  return canvasOf(size, size, (g) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, size, size);
    g.imageSmoothingQuality = "high";
    layers.forEach(([cells, alpha]) => {
      g.globalAlpha = alpha;
      g.drawImage(speckle(cells, random), 0, 0, size, size);
    });
  });
}
