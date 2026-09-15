import {
  BoxGeometry,
  CatmullRomCurve3,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const INK = 0x333333;
const STROKE_WORLD = 0.0055;
const FACE_COLORS = [
  0xfaedcd, 0xf3e4b8,
  0xfefae0, 0xf0e2c4,
  0xfaedcd, 0xf6e8c8,
];

const viewport = document.getElementById("viewport");

function showFallback(message) {
  if (!viewport) return;
  viewport.replaceChildren();
  const note = document.createElement("p");
  note.className = "viewport-fallback";
  note.textContent = message;
  viewport.append(note);
}

function createRenderer() {
  try {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      return null;
    }
    return renderer;
  } catch {
    return null;
  }
}

function sketchOffset(t, edgeIndex, axis) {
  const envelope = Math.sin(Math.PI * t);
  const phase = edgeIndex * 17.13 + axis * 9.7;
  return (
    envelope *
    (Math.sin(t * Math.PI * 2.15 + phase) * 0.0042 +
      Math.sin(t * Math.PI * 5.4 + phase * 1.7) * 0.002 +
      Math.sin(t * Math.PI * 11.0 + phase * 0.4) * 0.001)
  );
}

function cubeCorners(half) {
  const v = (x, y, z) => new Vector3(x * half, y * half, z * half);
  return [
    [v(-1, -1, -1), v(1, -1, -1)],
    [v(1, -1, -1), v(1, -1, 1)],
    [v(1, -1, 1), v(-1, -1, 1)],
    [v(-1, -1, 1), v(-1, -1, -1)],
    [v(-1, 1, -1), v(1, 1, -1)],
    [v(1, 1, -1), v(1, 1, 1)],
    [v(1, 1, 1), v(-1, 1, 1)],
    [v(-1, 1, 1), v(-1, 1, -1)],
    [v(-1, -1, -1), v(-1, 1, -1)],
    [v(1, -1, -1), v(1, 1, -1)],
    [v(1, -1, 1), v(1, 1, 1)],
    [v(-1, -1, 1), v(-1, 1, 1)],
  ];
}

function sketchStroke(a, b, edgeIndex, inkMat, radius) {
  const dir = new Vector3().subVectors(b, a).normalize();
  const hint = Math.abs(dir.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  const n1 = new Vector3().crossVectors(dir, hint).normalize();
  const n2 = new Vector3().crossVectors(dir, n1).normalize();
  const steps = 28;
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const p = new Vector3().lerpVectors(a, b, t);
    p.addScaledVector(n1, sketchOffset(t, edgeIndex, 0));
    p.addScaledVector(n2, sketchOffset(t, edgeIndex, 1));
    pts.push(p);
  }
  const geometry = new TubeGeometry(
    new CatmullRomCurve3(pts),
    steps * 2,
    radius,
    5,
    false,
  );
  return new Mesh(geometry, inkMat);
}

function clearMeshes(group) {
  const geos = new Set();
  while (group.children.length) {
    const child = group.children[0];
    group.remove(child);
    if (child.geometry) geos.add(child.geometry);
  }
  geos.forEach((geometry) => geometry.dispose());
}

function buildInk(ink, inkMat, scale) {
  clearMeshes(ink);
  const radius = STROKE_WORLD / scale;
  cubeCorners(0.5).forEach(([a, b], i) => {
    const r = radius * (1 + (i % 5) * 0.08);
    ink.add(sketchStroke(a, b, i, inkMat, r));
  });
  const joint = new SphereGeometry(radius * 1.15, 8, 6);
  for (const x of [-0.5, 0.5]) {
    for (const y of [-0.5, 0.5]) {
      for (const z of [-0.5, 0.5]) {
        const blob = new Mesh(joint, inkMat);
        blob.position.set(x, y, z);
        ink.add(blob);
      }
    }
  }
}

function startScene() {
  if (!viewport) {
    return;
  }

  const renderer = createRenderer();
  if (!renderer) {
    showFallback("WebGL is not available in this browser.");
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = "block";
  viewport.replaceChildren(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.1, 50);
  camera.position.set(1.6, 1.2, 1.8);

  const faces = new Mesh(
    new BoxGeometry(0.99, 0.99, 0.99),
    FACE_COLORS.map((color) => new MeshBasicMaterial({ color })),
  );

  const inkMat = new MeshBasicMaterial({ color: INK });
  const ink = new Group();

  const group = new Group();
  group.add(faces, ink);
  scene.add(group);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.autoRotate = false;
  controls.maxDistance = 8;
  controls.target.set(0, 0, 0);
  controls.update();

  let lastScale = 0;

  function frameCube(aspect) {
    const scale = aspect >= 1 ? 1.4 : 1.08;
    group.scale.setScalar(scale);
    controls.minDistance = 1.1 * scale;
    if (Math.abs(scale - lastScale) > 0.001) {
      buildInk(ink, inkMat, scale);
      lastScale = scale;
    }
  }

  function resize() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (width === 0 || height === 0) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    frameCube(camera.aspect);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(viewport);
  resize();

  let frame = 0;

  function tick() {
    frame = requestAnimationFrame(tick);
    controls.update();
    renderer.render(scene, camera);
  }

  function play() {
    if (!frame) tick();
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else play();
  });

  play();
}

startScene();
