import { Group, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { creamMaterial, createSketchSolid } from "./sketchSolid.js";

const CUBE_HALF = 0.5;
const PANEL_AREA = 0.8;
const BOTTOM_GAP = 3;

const MAT_PX = creamMaterial(0xfaedcd);
const MAT_NX = creamMaterial(0xf3e4b8);
const MAT_PY = creamMaterial(0xfefae0);
const MAT_NY = creamMaterial(0xf0e2c4);
const MAT_PZ = creamMaterial(0xfaedcd);
const MAT_POCKET = creamMaterial(0xf0e2c4);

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

function V(x, y, z) {
  return new Vector3(x, y, z);
}

function insetRect(x0, x1, y0, y1, amount) {
  return {
    x0: x0 + amount,
    x1: x1 - amount,
    y0: y0 + amount,
    y1: y1 - amount,
  };
}

function panelMetrics() {
  const H = CUBE_HALF;
  const inset = H * (1 - Math.sqrt(PANEL_AREA));
  const recess = inset / 2;
  const extrude = inset * BOTTOM_GAP;
  const x0 = -H + inset;
  const x1 = H - inset;
  const y0 = -H + inset * BOTTOM_GAP;
  const y1 = H - inset;
  return {
    inset,
    x0,
    x1,
    y0,
    y1,
    zFront: H,
    zRear: -H,
    zPocket: H - recess,
    zBoss: -H - extrude,
    pocket: insetRect(x0, x1, y0, y1, recess),
    boss: insetRect(x0, x1, y0, y1, extrude),
  };
}

function buildModel(solid) {
  const H = CUBE_HALF;
  const m = panelMetrics();
  const { x0, x1, y0, y1, zFront, zRear, zPocket, zBoss, pocket: p, boss: b } = m;

  solid.addQuad(V(H, -H, -H), V(H, -H, H), V(H, H, H), V(H, H, -H), MAT_PX, true);
  solid.addQuad(V(-H, -H, H), V(-H, -H, -H), V(-H, H, -H), V(-H, H, H), MAT_NX, true);
  solid.addQuad(V(-H, H, -H), V(H, H, -H), V(H, H, H), V(-H, H, H), MAT_PY, true);
  solid.addQuad(V(-H, -H, H), V(H, -H, H), V(H, -H, -H), V(-H, -H, -H), MAT_NY, true);

  const bezel = (z, mat) => {
    solid.addQuad(V(-H, y1, z), V(H, y1, z), V(H, H, z), V(-H, H, z), mat, false);
    solid.addQuad(V(-H, -H, z), V(H, -H, z), V(H, y0, z), V(-H, y0, z), mat, false);
    solid.addQuad(V(-H, y0, z), V(x0, y0, z), V(x0, y1, z), V(-H, y1, z), mat, false);
    solid.addQuad(V(x1, y0, z), V(H, y0, z), V(H, y1, z), V(x1, y1, z), mat, false);
  };
  bezel(zFront, MAT_PZ);
  bezel(zRear, MAT_PZ);

  solid.addQuad(V(x0, y1, zFront), V(x1, y1, zFront), V(p.x1, p.y1, zPocket), V(p.x0, p.y1, zPocket), MAT_POCKET, true);
  solid.addQuad(V(x1, y0, zFront), V(x0, y0, zFront), V(p.x0, p.y0, zPocket), V(p.x1, p.y0, zPocket), MAT_POCKET, true);
  solid.addQuad(V(x0, y0, zFront), V(x0, y1, zFront), V(p.x0, p.y1, zPocket), V(p.x0, p.y0, zPocket), MAT_POCKET, true);
  solid.addQuad(V(x1, y1, zFront), V(x1, y0, zFront), V(p.x1, p.y0, zPocket), V(p.x1, p.y1, zPocket), MAT_POCKET, true);
  solid.addQuad(V(p.x0, p.y0, zPocket), V(p.x1, p.y0, zPocket), V(p.x1, p.y1, zPocket), V(p.x0, p.y1, zPocket), MAT_POCKET, false);

  solid.addQuad(V(x0, y1, zRear), V(x1, y1, zRear), V(b.x1, b.y1, zBoss), V(b.x0, b.y1, zBoss), MAT_POCKET, true);
  solid.addQuad(V(x1, y0, zRear), V(x0, y0, zRear), V(b.x0, b.y0, zBoss), V(b.x1, b.y0, zBoss), MAT_POCKET, true);
  solid.addQuad(V(x0, y0, zRear), V(x0, y1, zRear), V(b.x0, b.y1, zBoss), V(b.x0, b.y0, zBoss), MAT_POCKET, true);
  solid.addQuad(V(x1, y1, zRear), V(x1, y0, zRear), V(b.x1, b.y0, zBoss), V(b.x1, b.y1, zBoss), MAT_POCKET, true);
  solid.addQuad(V(b.x0, b.y0, zBoss), V(b.x1, b.y0, zBoss), V(b.x1, b.y1, zBoss), V(b.x0, b.y1, zBoss), MAT_POCKET, false);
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

  const solid = createSketchSolid();
  buildModel(solid);
  const ink = new Group();
  const group = new Group();
  group.add(solid.group, ink);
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
      solid.buildInk(ink, scale);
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
