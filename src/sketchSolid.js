import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";

export const STROKE_WORLD = 0.0055;

function vertKey(p) {
  return `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
}

function edgeKey(a, b) {
  const ka = vertKey(a);
  const kb = vertKey(b);
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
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
  return new Mesh(
    new TubeGeometry(new CatmullRomCurve3(pts), steps * 2, radius, 5, false),
    inkMat,
  );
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

function quadGeometry(a, b, c, d) {
  const geometry = new BufferGeometry();
  const pos = new Float32Array([
    a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z,
    a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z,
  ]);
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function creamMaterial(color, side = DoubleSide) {
  return new MeshBasicMaterial({
    color,
    side,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

export function createSketchSolid() {
  const group = new Group();
  const verts = new Map();
  const edges = new Map();

  function intern(p) {
    const k = vertKey(p);
    if (!verts.has(k)) verts.set(k, p.clone());
    return verts.get(k);
  }

  function crease(a, b) {
    const ea = intern(a);
    const eb = intern(b);
    const k = edgeKey(ea, eb);
    if (!edges.has(k)) edges.set(k, [ea, eb]);
  }

  function addQuad(a, b, c, d, material, ink) {
    const mesh = new Mesh(quadGeometry(a, b, c, d), material);
    group.add(mesh);
    if (ink) {
      crease(a, b);
      crease(b, c);
      crease(c, d);
      crease(d, a);
    }
    return mesh;
  }

  function buildInk(ink, scale) {
    clearMeshes(ink);
    const radius = STROKE_WORLD / scale;
    const inkMat = new MeshBasicMaterial({ color: 0x333333 });
    let i = 0;
    for (const [a, b] of edges.values()) {
      const r = radius * (1 + (i % 5) * 0.08);
      ink.add(sketchStroke(a, b, i, inkMat, r));
      i += 1;
    }
    const joint = new SphereGeometry(radius * 1.15, 8, 6);
    for (const p of verts.values()) {
      const blob = new Mesh(joint, inkMat);
      blob.position.copy(p);
      ink.add(blob);
    }
  }

  return { group, addQuad, crease, buildInk };
}
