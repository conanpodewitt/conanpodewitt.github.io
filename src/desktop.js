import { education, experience, skills, summary } from "./resumeContent.js";

const TAUPE = "#6B5A4A";
const CREAM = "#FAEDCD";
const INK = "#222222";
const MUTED = "#401F3E";
const ACCENT = "#861657";

export const APPS = [
  { id: "summary", label: "Summary", kind: "page" },
  { id: "experience", label: "Experience", kind: "page" },
  { id: "education", label: "Education", kind: "page" },
  { id: "skills", label: "Skills", kind: "page" },
  { id: "github", label: "GitHub", kind: "link", href: "https://github.com/conanpodewitt" },
  { id: "linkedin", label: "LinkedIn", kind: "link", href: "https://www.linkedin.com/in/conanpodewitt/" },
];

const ICON_COLS = 2;

export function screenCanvasSize(aspect) {
  const width = 768;
  const height = Math.max(480, Math.round(width / aspect));
  return { width, height };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function glyphSvg(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("screen-icon-glyph", `screen-icon-glyph--${id}`);
  const stroke = {
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  };
  const path = (d, extra = stroke) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", "path");
    node.setAttribute("d", d);
    for (const [k, v] of Object.entries(extra)) node.setAttribute(k, v);
    svg.append(node);
  };
  const circle = (cx, cy, r) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    node.setAttribute("cx", cx);
    node.setAttribute("cy", cy);
    node.setAttribute("r", r);
    node.setAttribute("fill", "currentColor");
    svg.append(node);
  };
  const text = (value, size) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", "text");
    node.setAttribute("x", "12");
    node.setAttribute("y", "16");
    node.setAttribute("text-anchor", "middle");
    node.setAttribute("fill", "currentColor");
    node.setAttribute("font-family", "Cabin Sketch, cursive");
    node.setAttribute("font-size", size);
    node.setAttribute("font-weight", "700");
    node.textContent = value;
    svg.append(node);
  };
  if (id === "summary") {
    path("M5 7h14M5 12h14M5 17h9");
  } else if (id === "experience") {
    path("M8 7V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1M4 10h16v9H4z");
  } else if (id === "education") {
    path("M3 10l9-5 9 5-9 5-9-5zm16 2.5V16");
  } else if (id === "skills") {
    circle(8, 14, 2);
    circle(16, 14, 2);
    circle(12, 8, 2);
  } else if (id === "github") {
    text("GH", "9");
  } else if (id === "linkedin") {
    text("in", "11");
  }
  return svg;
}

function pageSummary() {
  const wrap = el("div", "desk-prose");
  for (const para of summary) wrap.append(el("p", null, para));
  return wrap;
}

function pageExperience() {
  const wrap = el("div", "desk-prose");
  for (const job of experience) {
    const article = el("article", "desk-job");
    article.append(el("h3", null, job.company));
    article.append(el("p", "desk-muted", job.tenure));
    for (const role of job.roles) {
      const section = el("section", "desk-role");
      section.append(el("h4", null, role.title));
      section.append(el("p", "desk-muted", `${role.dates} · ${role.place}`));
      if (role.bullets.length) {
        const list = el("ul");
        for (const item of role.bullets) list.append(el("li", null, item));
        section.append(list);
      }
      article.append(section);
    }
    wrap.append(article);
  }
  return wrap;
}

function pageEducation() {
  const wrap = el("div", "desk-prose");
  for (const item of education) {
    const article = el("article", "desk-job");
    article.append(el("h3", null, item.school));
    article.append(el("p", null, item.credential));
    article.append(el("p", "desk-muted", item.dates));
    wrap.append(article);
  }
  return wrap;
}

function pageSkills() {
  const wrap = el("div", "desk-prose");
  const list = el("ul", "desk-skills");
  for (const skill of skills) list.append(el("li", null, skill));
  wrap.append(list);
  return wrap;
}

const PAGES = {
  summary: pageSummary,
  experience: pageExperience,
  education: pageEducation,
  skills: pageSkills,
};

function glyphPath(id, ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = ACCENT;
  ctx.fillStyle = ACCENT;
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (id === "summary") {
    for (let i = 0; i < 3; i += 1) {
      const y = -s * 0.28 + i * s * 0.28;
      ctx.beginPath();
      ctx.moveTo(-s * 0.38, y);
      ctx.lineTo(s * (i === 2 ? 0.12 : 0.38), y);
      ctx.stroke();
    }
  } else if (id === "experience") {
    ctx.strokeRect(-s * 0.36, -s * 0.12, s * 0.72, s * 0.42);
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, -s * 0.12);
    ctx.lineTo(-s * 0.12, -s * 0.28);
    ctx.lineTo(s * 0.12, -s * 0.28);
    ctx.lineTo(s * 0.12, -s * 0.12);
    ctx.stroke();
  } else if (id === "education") {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.34);
    ctx.lineTo(s * 0.42, -s * 0.12);
    ctx.lineTo(0, s * 0.1);
    ctx.lineTo(-s * 0.42, -s * 0.12);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.42, -s * 0.12);
    ctx.lineTo(s * 0.42, s * 0.18);
    ctx.stroke();
  } else if (id === "skills") {
    ctx.beginPath();
    ctx.arc(-s * 0.22, 0, s * 0.1, 0, Math.PI * 2);
    ctx.arc(s * 0.22, 0, s * 0.1, 0, Math.PI * 2);
    ctx.arc(0, -s * 0.22, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "github") {
    ctx.font = `700 ${s * 0.55}px "Cabin Sketch", cursive`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("GH", 0, s * 0.04);
  } else if (id === "linkedin") {
    ctx.font = `700 ${s * 0.7}px "Cabin Sketch", cursive`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("in", 0, s * 0.06);
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function iconMetrics(w, h) {
  const tile = w * 0.14;
  const labelH = h * 0.05;
  return {
    padX: w * 0.045,
    padY: h * 0.05,
    gapX: w * 0.035,
    gapY: h * 0.038,
    colW: w * 0.16,
    tile,
    labelH,
    rowH: tile + labelH + h * 0.01,
  };
}

export function paintDesktop(canvas) {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = TAUPE;
  ctx.fillRect(0, 0, w, h);

  const m = iconMetrics(w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  APPS.forEach((app, i) => {
    const c = i % ICON_COLS;
    const r = Math.floor(i / ICON_COLS);
    const cellX = m.padX + c * (m.colW + m.gapX);
    const y = m.padY + r * (m.rowH + m.gapY);
    const x = cellX + (m.colW - m.tile) / 2;
    roundRect(ctx, x, y, m.tile, m.tile, m.tile * 0.16);
    ctx.fillStyle = CREAM;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.4, w * 0.0035);
    ctx.stroke();
    glyphPath(app.id, ctx, x + m.tile / 2, y + m.tile * 0.5, m.tile * 0.38);
    ctx.fillStyle = CREAM;
    ctx.font = `${Math.max(11, h * 0.032)}px Neucha, sans-serif`;
    ctx.fillText(app.label, cellX + m.colW / 2, y + m.tile + m.labelH * 0.55);
  });
}

function wrapText(ctx, text, x, y, maxW, lineHeight) {
  const words = text.split(/\s+/);
  let line = "";
  let yy = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxW) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = next;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

function isHidden(node) {
  if (!(node instanceof Element)) return false;
  if (node.hidden) return true;
  const cs = getComputedStyle(node);
  return cs.display === "none" || cs.visibility === "hidden";
}

function paintElement(ctx, node) {
  if (node.nodeType === Node.TEXT_NODE) return;
  if (!(node instanceof Element) || isHidden(node)) return;

  const cs = getComputedStyle(node);
  const r = node.getBoundingClientRect();
  if (r.width < 0.5 || r.height < 0.5) return;

  const clip =
    cs.overflow === "auto" ||
    cs.overflow === "hidden" ||
    cs.overflow === "scroll" ||
    cs.overflowY === "auto" ||
    cs.overflowY === "scroll" ||
    cs.overflowY === "hidden";

  ctx.save();
  if (clip) {
    ctx.beginPath();
    ctx.rect(r.left, r.top, r.width, r.height);
    ctx.clip();
  }

  const bg = cs.backgroundColor;
  if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
    const radius = parseFloat(cs.borderTopLeftRadius) || 0;
    ctx.fillStyle = bg;
    if (radius > 0.5) {
      roundRect(ctx, r.left, r.top, r.width, r.height, radius);
      ctx.fill();
    } else {
      ctx.fillRect(r.left, r.top, r.width, r.height);
    }
  }

  const bw = parseFloat(cs.borderTopWidth) || 0;
  if (bw > 0.4 && cs.borderTopStyle !== "none") {
    ctx.strokeStyle = cs.borderTopColor;
    ctx.lineWidth = bw;
    const radius = parseFloat(cs.borderTopLeftRadius) || 0;
    if (radius > 0.5) {
      roundRect(
        ctx,
        r.left + bw / 2,
        r.top + bw / 2,
        Math.max(0, r.width - bw),
        Math.max(0, r.height - bw),
        Math.max(0, radius - bw / 2),
      );
      ctx.stroke();
    } else {
      ctx.strokeRect(r.left + bw / 2, r.top + bw / 2, r.width - bw, r.height - bw);
    }
  }

  const tag = node.tagName.toLowerCase();
  if (tag === "svg") {
    const id = [...node.classList]
      .find((c) => c.startsWith("screen-icon-glyph--"))
      ?.replace("screen-icon-glyph--", "");
    if (id) {
      glyphPath(id, ctx, r.left + r.width / 2, r.top + r.height / 2, Math.min(r.width, r.height) * 0.42);
    }
    ctx.restore();
    return;
  }

  const hasElementChild = [...node.childNodes].some(
    (child) => child.nodeType === Node.ELEMENT_NODE,
  );
  if (!hasElementChild) {
    const text = (node.textContent || "").replace(/\s+/g, " ").trim();
    if (text) {
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const padT = parseFloat(cs.paddingTop) || 0;
      const fontSize = parseFloat(cs.fontSize) || 14;
      let lineHeight = parseFloat(cs.lineHeight);
      if (!Number.isFinite(lineHeight)) lineHeight = fontSize * 1.35;
      ctx.fillStyle = cs.color;
      ctx.font = cs.font;
      ctx.textBaseline = "top";
      const centered = cs.textAlign === "center" || node.classList.contains("screen-icon-label");
      ctx.textAlign = centered ? "center" : "left";
      const x = centered ? r.left + r.width / 2 : r.left + padL;
      wrapText(ctx, text, x, r.top + padT, Math.max(8, r.width - padL - padR), lineHeight);
    }
  } else {
    for (const child of node.childNodes) paintElement(ctx, child);
  }

  ctx.restore();
}

function beginOverlaySpace(ctx, overlay, canvas) {
  const bounds = overlay.getBoundingClientRect();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (bounds.width < 2 || bounds.height < 2) return null;
  const sx = canvas.width / bounds.width;
  const sy = canvas.height / bounds.height;
  ctx.setTransform(sx, 0, 0, sy, -bounds.left * sx, -bounds.top * sy);
  return bounds;
}

function snapshotOverlay(overlay, canvas) {
  const ctx = canvas.getContext("2d");
  const app = overlay.querySelector(".screen-desktop-app");
  const bounds = beginOverlaySpace(ctx, overlay, canvas);
  if (!bounds) {
    paintDesktop(canvas);
    return;
  }

  if (!app || app.hidden) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    paintDesktop(canvas);
    return;
  }

  ctx.fillStyle = CREAM;
  ctx.fillRect(bounds.left, bounds.top, bounds.width, bounds.height);

  const bar = app.querySelector(".screen-app-bar");
  const body = app.querySelector(".screen-app-body");
  const barH = bar ? Math.min(bar.getBoundingClientRect().height || 46, bounds.height * 0.14) : 46;

  if (body) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(bounds.left, bounds.top + barH, bounds.width, Math.max(0, bounds.height - barH));
    ctx.clip();
    paintElement(ctx, body);
    ctx.restore();
  }

  ctx.setTransform(
    canvas.width / bounds.width,
    0,
    0,
    canvas.height / bounds.height,
    -bounds.left * (canvas.width / bounds.width),
    -bounds.top * (canvas.height / bounds.height),
  );

  ctx.fillStyle = CREAM;
  ctx.fillRect(bounds.left, bounds.top, bounds.width, barH);
  ctx.fillStyle = INK;
  ctx.fillRect(bounds.left, bounds.top + barH - 2, bounds.width, 2);

  const title = bar && bar.querySelector(".screen-app-title");
  const close = bar && bar.querySelector(".screen-app-close");
  if (title) {
    const tcs = getComputedStyle(title);
    ctx.fillStyle = tcs.color || INK;
    ctx.font = tcs.font;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title.textContent || "", bounds.left + 10, bounds.top + barH / 2);
  }
  if (close) {
    const ccs = getComputedStyle(close);
    ctx.font = ccs.font;
    const label = close.textContent || "Close";
    const cw = Math.max(52, ctx.measureText(label).width + 24);
    const ch = Math.min(30, barH - 10);
    const x = bounds.left + bounds.width - 10 - cw;
    const y = bounds.top + (barH - ch) / 2;
    roundRect(ctx, x, y, cw, ch, 8);
    ctx.fillStyle = "#FEFAE0";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + cw / 2, y + ch / 2);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function renderPage(id) {
  return PAGES[id] ? PAGES[id]() : el("p", null, "");
}

export function createDesktop() {
  const canvas = document.createElement("canvas");
  const overlay = el("div", "screen-desktop");
  overlay.id = "screen-desktop";
  overlay.setAttribute("role", "region");
  overlay.setAttribute("aria-label", "Monitor desktop");
  overlay.setAttribute("aria-hidden", "true");

  const home = el("div", "screen-desktop-home");
  for (const app of APPS) {
    const btn = el("button", "screen-icon");
    btn.type = "button";
    btn.dataset.app = app.id;
    const tile = el("span", "screen-icon-tile");
    tile.setAttribute("aria-hidden", "true");
    tile.append(glyphSvg(app.id));
    btn.append(tile, el("span", "screen-icon-label", app.label));
    home.append(btn);
  }

  const appPane = el("div", "screen-desktop-app");
  appPane.hidden = true;
  const bar = el("div", "screen-app-bar");
  const title = el("h2", "screen-app-title", "");
  const close = el("button", "screen-app-close", "Close");
  close.type = "button";
  bar.append(title, close);
  const body = el("div", "screen-app-body");
  appPane.append(bar, body);
  overlay.append(home, appPane);

  let appOpen = false;
  let texture = null;

  function setTexture(tex) {
    texture = tex;
    const refresh = () => {
      paintDesktop(canvas);
      if (texture) texture.needsUpdate = true;
    };
    refresh();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refresh);
    }
  }

  function openPage(id, label) {
    title.textContent = label;
    body.replaceChildren(renderPage(id));
    body.scrollTop = 0;
    home.hidden = true;
    appPane.hidden = false;
    appOpen = true;
    close.focus();
  }

  function closeApp() {
    appPane.hidden = true;
    home.hidden = false;
    appOpen = false;
    body.replaceChildren();
  }

  function setActive(on) {
    overlay.classList.toggle("is-on", on);
    overlay.setAttribute("aria-hidden", on ? "false" : "true");
  }

  function capture() {
    snapshotOverlay(overlay, canvas);
    if (texture) texture.needsUpdate = true;
  }

  function layout(rect) {
    overlay.style.left = `${rect.left}px`;
    overlay.style.top = `${rect.top}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;
    overlay.style.setProperty("--screen-w", `${rect.width}px`);
    overlay.style.setProperty("--screen-h", `${rect.height}px`);
  }

  overlay.addEventListener("pointerdown", (event) => event.stopPropagation());
  overlay.addEventListener("pointerup", (event) => event.stopPropagation());
  overlay.addEventListener("pointermove", (event) => event.stopPropagation());
  overlay.addEventListener(
    "wheel",
    (event) => {
      if (appOpen) event.stopPropagation();
    },
    { passive: true },
  );

  home.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-app]");
    if (!btn) return;
    const app = APPS.find((item) => item.id === btn.dataset.app);
    if (!app) return;
    if (app.kind === "link") {
      window.open(app.href, "_blank", "noopener,noreferrer");
      return;
    }
    openPage(app.id, app.label);
  });

  close.addEventListener("click", () => closeApp());

  return {
    canvas,
    overlay,
    setTexture,
    setActive,
    layout,
    capture,
    closeApp,
    isAppOpen: () => appOpen,
    contains: (node) => overlay.contains(node),
  };
}
