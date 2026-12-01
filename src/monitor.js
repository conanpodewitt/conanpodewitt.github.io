import {
  BufferAttribute,
  CanvasTexture,
  FrontSide,
  Group,
  MathUtils,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createDesktop, screenCanvasSize } from "./desktop.js";
import { creamMaterial, createSketchSolid } from "./sketchSolid.js";

const HULL_HALF = 0.5;
const PANEL_AREA = 0.8;
const BOTTOM_GAP = 3;

const MAT_CREAM = creamMaterial(0xfaedcd);
const MAT_POCKET = creamMaterial(0xf0e2c4);
const MAT_SCREEN = creamMaterial(0xffffff, FrontSide);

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
  const H = HULL_HALF;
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
  const H = HULL_HALF;
  const m = panelMetrics();
  const { x0, x1, y0, y1, zFront, zRear, zPocket, zBoss, pocket: p, boss: b } = m;

  solid.addQuad(V(H, -H, -H), V(H, -H, H), V(H, H, H), V(H, H, -H), MAT_CREAM, true);
  solid.addQuad(V(-H, -H, H), V(-H, -H, -H), V(-H, H, -H), V(-H, H, H), MAT_CREAM, true);
  solid.addQuad(V(-H, H, -H), V(H, H, -H), V(H, H, H), V(-H, H, H), MAT_CREAM, true);
  solid.addQuad(V(-H, -H, H), V(H, -H, H), V(H, -H, -H), V(-H, -H, -H), MAT_CREAM, true);

  const bezel = (z, mat) => {
    solid.addQuad(V(-H, y1, z), V(H, y1, z), V(H, H, z), V(-H, H, z), mat, false);
    solid.addQuad(V(-H, -H, z), V(H, -H, z), V(H, y0, z), V(-H, y0, z), mat, false);
    solid.addQuad(V(-H, y0, z), V(x0, y0, z), V(x0, y1, z), V(-H, y1, z), mat, false);
    solid.addQuad(V(x1, y0, z), V(H, y0, z), V(H, y1, z), V(x1, y1, z), mat, false);
  };
  bezel(zFront, MAT_CREAM);
  bezel(zRear, MAT_CREAM);

  solid.addQuad(V(x0, y1, zFront), V(x1, y1, zFront), V(p.x1, p.y1, zPocket), V(p.x0, p.y1, zPocket), MAT_CREAM, true);
  solid.addQuad(V(x1, y0, zFront), V(x0, y0, zFront), V(p.x0, p.y0, zPocket), V(p.x1, p.y0, zPocket), MAT_CREAM, true);
  solid.addQuad(V(x0, y0, zFront), V(x0, y1, zFront), V(p.x0, p.y1, zPocket), V(p.x0, p.y0, zPocket), MAT_CREAM, true);
  solid.addQuad(V(x1, y1, zFront), V(x1, y0, zFront), V(p.x1, p.y0, zPocket), V(p.x1, p.y1, zPocket), MAT_CREAM, true);
  const screen = solid.addQuad(
    V(p.x0, p.y0, zPocket),
    V(p.x1, p.y0, zPocket),
    V(p.x1, p.y1, zPocket),
    V(p.x0, p.y1, zPocket),
    MAT_SCREEN,
    false,
  );
  screen.userData.role = "screen";
  screen.geometry.setAttribute(
    "uv",
    new BufferAttribute(
      new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]),
      2,
    ),
  );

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
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute(
    "aria-label",
    "Interactive 3D monitor. Drag to rotate, scroll to zoom. Click the screen to use the desktop.",
  );

  const desktop = createDesktop();
  const pocket = panelMetrics().pocket;
  const canvasSize = screenCanvasSize((pocket.x1 - pocket.x0) / (pocket.y1 - pocket.y0));
  desktop.canvas.width = canvasSize.width;
  desktop.canvas.height = canvasSize.height;
  const screenTex = new CanvasTexture(desktop.canvas);
  screenTex.colorSpace = SRGBColorSpace;
  MAT_SCREEN.map = screenTex;
  MAT_SCREEN.needsUpdate = true;
  desktop.setTexture(screenTex);

  viewport.replaceChildren(renderer.domElement);
  viewport.append(desktop.overlay);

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

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const screenCenter = new Vector3();
  const screenNormal = new Vector3();
  const ndc = new Vector3();
  let lastScale = 0;
  let faceMode = false;
  let cameraAnim = null;
  let savedView = null;
  let pointerDown = null;

  function frameMonitor(aspect) {
    const scale = aspect >= 1 ? 1.4 : 1.08;
    group.scale.setScalar(scale);
    controls.minDistance = 1.1 * scale;
    if (Math.abs(scale - lastScale) > 0.001) {
      solid.buildInk(ink, scale);
      lastScale = scale;
    }
  }

  function screenFrame(outPos, outTarget) {
    const m = panelMetrics();
    const p = m.pocket;
    screenCenter.set((p.x0 + p.x1) / 2, 0, m.zPocket);
    screenCenter.applyMatrix4(group.matrixWorld);
    screenNormal.set(0, 0, 1).transformDirection(group.matrixWorld);
    const width = (p.x1 - p.x0) * group.scale.x;
    const height = (p.y1 - p.y0) * group.scale.y;
    const margin = 1.12;
    const halfFov = MathUtils.degToRad(camera.fov) / 2;
    const distH = (height * margin) / 2 / Math.tan(halfFov);
    const distW = (width * margin) / 2 / (Math.tan(halfFov) * camera.aspect);
    outTarget.copy(screenCenter);
    outPos.copy(screenCenter).addScaledVector(screenNormal, Math.max(distH, distW) * 1.25);
  }

  function tweenCamera(toPos, toTarget, onDone) {
    cameraAnim = {
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPos: toPos.clone(),
      toTarget: toTarget.clone(),
      t0: performance.now(),
      dur: 520,
      onDone,
    };
  }

  function projectScreenRect() {
    const m = panelMetrics();
    const p = m.pocket;
    const corners = [
      V(p.x0, p.y0, m.zPocket),
      V(p.x1, p.y0, m.zPocket),
      V(p.x1, p.y1, m.zPocket),
      V(p.x0, p.y1, m.zPocket),
    ];
    const width = renderer.domElement.clientWidth;
    const height = renderer.domElement.clientHeight;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const corner of corners) {
      ndc.copy(corner).applyMatrix4(group.matrixWorld).project(camera);
      const x = (ndc.x * 0.5 + 0.5) * width;
      const y = (-ndc.y * 0.5 + 0.5) * height;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    return { left: minX, top: minY, width: maxX - minX, height: maxY - minY };
  }

  function syncDesktop() {
    const on = faceMode && !cameraAnim;
    if (on) {
      group.updateMatrixWorld(true);
      desktop.layout(projectScreenRect());
    }
    desktop.setActive(on);
  }

  function applyCamera(pos, target) {
    camera.position.copy(pos);
    camera.up.set(0, 1, 0);
    controls.target.copy(target);
    camera.lookAt(target);
    controls.update();
  }

  function enterFace() {
    if (faceMode || cameraAnim) return;
    savedView = {
      pos: camera.position.clone(),
      target: controls.target.clone(),
    };
    const toPos = new Vector3();
    const toTarget = new Vector3();
    group.updateMatrixWorld(true);
    screenFrame(toPos, toTarget);
    controls.enabled = false;
    faceMode = true;
    viewport.style.cursor = "default";
    tweenCamera(toPos, toTarget, null);
  }

  function exitFace() {
    if (!faceMode || cameraAnim || !savedView) return;
    desktop.capture();
    desktop.setActive(false);
    const restore = savedView;
    savedView = null;
    tweenCamera(restore.pos, restore.target, () => {
      faceMode = false;
      controls.enabled = true;
      viewport.style.cursor = "grab";
    });
  }

  function pick(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(group.children, true);
  }

  const viewDir = new Vector3();
  const hitNormal = new Vector3();

  function isScreenHit(hit) {
    if (hit.object.userData.role !== "screen" || !hit.face) return false;
    camera.getWorldDirection(viewDir);
    hitNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    return hitNormal.dot(viewDir) < 0;
  }

  function onPointerDown(event) {
    if (event.button !== 0) return;
    if (desktop.contains(event.target)) return;
    pointerDown = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event) {
    if (desktop.contains(event.target)) return;
    if (!pointerDown || event.button !== 0) return;
    const dx = event.clientX - pointerDown.x;
    const dy = event.clientY - pointerDown.y;
    pointerDown = null;
    if (dx * dx + dy * dy > 36 || cameraAnim) return;
    const hits = pick(event);
    if (faceMode) {
      if (hits.length === 0) exitFace();
      return;
    }
    if (hits.some((h) => isScreenHit(h))) enterFace();
  }

  function onPointerMove(event) {
    if (faceMode || cameraAnim) return;
    const hits = pick(event);
    viewport.style.cursor = hits.some((h) => isScreenHit(h)) ? "pointer" : "grab";
  }

  function onWheel(event) {
    if (!faceMode || cameraAnim || desktop.isAppOpen()) return;
    event.preventDefault();
    const offset = new Vector3().subVectors(camera.position, controls.target);
    const next = Math.min(6, Math.max(0.35, offset.length() * (event.deltaY > 0 ? 1.08 : 0.92)));
    offset.setLength(next);
    camera.position.copy(controls.target).add(offset);
  }

  viewport.style.cursor = "grab";
  viewport.addEventListener("pointerdown", onPointerDown);
  viewport.addEventListener("pointerup", onPointerUp);
  viewport.addEventListener("pointermove", onPointerMove);
  viewport.addEventListener("wheel", onWheel, { passive: false });

  function resize() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (width === 0 || height === 0) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    frameMonitor(camera.aspect);
    if (faceMode && !cameraAnim) {
      const pos = new Vector3();
      const target = new Vector3();
      group.updateMatrixWorld(true);
      screenFrame(pos, target);
      applyCamera(pos, target);
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    syncDesktop();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(viewport);
  resize();

  let frame = 0;

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (cameraAnim) {
      const t = Math.min(1, (now - cameraAnim.t0) / cameraAnim.dur);
      const k = t * t * (3 - 2 * t);
      camera.position.lerpVectors(cameraAnim.fromPos, cameraAnim.toPos, k);
      controls.target.lerpVectors(cameraAnim.fromTarget, cameraAnim.toTarget, k);
      camera.up.set(0, 1, 0);
      camera.lookAt(controls.target);
      if (t >= 1) {
        const done = cameraAnim.onDone;
        cameraAnim = null;
        if (done) done();
      }
    } else if (!faceMode) {
      controls.update();
    }
    renderer.render(scene, camera);
    syncDesktop();
  }

  function play() {
    if (!frame) tick(performance.now());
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
