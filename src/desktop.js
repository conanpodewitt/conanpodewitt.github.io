import { education, experience, projects, skills } from "./resumeContent.js?v=6";

const workspace = document.querySelector("#workspace");
const pane = document.querySelector("#window");
const bar = pane.querySelector(".titlebar");
const title = document.querySelector("#window-title");
const content = document.querySelector("#content");
const tasks = document.querySelector("#tasks");
const files = document.querySelector(".files");
const about = content.firstElementChild;
const clock = document.querySelector("#clock");
const openFiles = new Map();
let active = null;
let drag = null;
const machines = {
  pioneer: "Pioneer 3-AT",
  mainframe: "Mainframe",
  matrices: "Sparse matrices: a highlighted row and column produce one cell in the result",
  djangoStack: "Django web application: browser, application server and database",
  terminal: "3270 terminal",
  paceClock: "Pool pace clock",
  book: "Engineering textbook with a turning page",
  telephone: "Rotary telephone",
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function illustration(id) {
  const model = document.createElement("desk-model");
  model.dataset.model = id;
  model.setAttribute("aria-label", machines[id]);
  return model;
}

function workFile() {
  const page = element("article", "");

  for (const job of experience) {
    const details = document.createElement("details");
    details.open = job === experience[0];
    details.append(element("summary", job.company));
    for (const role of job.roles) {
      const heading = element("h4", role.title);
      if (role.model) {
        heading.id = "role-" + role.model;
        heading.tabIndex = -1;
      }
      details.append(heading, element("div", role.dates + " · " + role.place, "meta"));
      if (role.summary) details.append(element("p", role.summary));
      if (role.bullets.length) {
        const list = document.createElement("ul");
        for (const bullet of role.bullets) list.append(element("li", bullet));
        details.append(list);
      }
      if (role.model) details.append(illustration(role.model));
    }
    page.append(details);
  }
  page.append(skillsSection());
  return page;
}

function skillsSection() {
  const section = element("section", "");
  section.append(element("h3", "Technical skills"));
  for (const group of skills) {
    const links = element("div", "", "skill-links");
    for (const skill of group.items) {
      const link = element("button", skill, "jump");
      link.dataset.app = group.app;
      link.dataset.entry = group.entry;
      links.append(link);
    }
    section.append(element("h4", group.area), links);
  }
  return section;
}

function projectsFile() {
  const page = element("article", "");
  for (const project of projects) {
    const entry = document.createElement("details");
    entry.open = project === projects[0];
    const heading = element("summary", project.name);
    heading.id = project.id;
    entry.append(heading, element("h4", project.title));
    if (project.meta) entry.append(element("p", project.meta, "meta"));
    entry.append(element("p", project.description));
    if (project.model) entry.append(illustration(project.model));
    if (project.model === "pioneer") {
      const play = element("button", "Drive the Pioneer", "drive-launch");
      play.dataset.playDrive = "";
      entry.append(play);
    }
    if (project.url) {
      const link = element("a", "View source on GitHub");
      link.href = project.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      entry.append(link);
    }
    page.append(entry);
  }
  page.append(skillsSection());
  return page;
}

function studyFile() {
  const page = element("article", "");
  page.append(element("h3", education[0].school));
  for (const degree of education) {
    page.append(element("h4", degree.credential), element("div", degree.dates, "meta"));
  }
  page.append(illustration("book"));
  return page;
}

function contactFile() {
  const page = element("article", "");
  page.className = "contact-list";

  for (const [label, href] of [
    ["conanpodewitt@gmail.com", "mailto:conanpodewitt@gmail.com"],
    ["GitHub", "https://github.com/conanpodewitt"],
    ["LinkedIn", "https://www.linkedin.com/in/conanpodewitt/"],
  ]) {
    const link = element("a", label);
    link.href = href;
    if (href.startsWith("https:")) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    page.append(link);
  }
  page.append(illustration("telephone"));
  return page;
}

const pages = { about: () => about, work: workFile, projects: projectsFile, study: studyFile, contact: contactFile };

function placeWindow(position) {
  pane.style.left = position ? Math.max(0, Math.min(position.x, workspace.clientWidth - pane.offsetWidth)) + "px" : "";
  pane.style.top = position ? Math.max(0, Math.min(position.y, workspace.clientHeight - pane.offsetHeight)) + "px" : "";
}

function show(id, focus = true) {
  if (active) openFiles.get(active).scroll = content.scrollTop;
  if (!openFiles.has(id)) {
    const launcher = files.querySelector('[data-file="' + id + '"]');
    const task = document.createElement("button");
    task.title = launcher.textContent.trim();
    task.append(launcher.querySelector("img").cloneNode(), element("span", task.title));
    task.addEventListener("click", () => active === id ? hide(false) : show(id));
    tasks.append(task);
    openFiles.set(id, { page: pages[id](), task, scroll: 0, position: null });
  }
  active = id;
  const file = openFiles.get(id);
  title.textContent = file.task.title;
  content.replaceChildren(file.page);
  pane.hidden = false;
  content.scrollTop = file.scroll;
  placeWindow(file.position);
  for (const [key, item] of openFiles) item.task.setAttribute("aria-pressed", String(key === id));
  if (focus) content.focus({ preventScroll: true });
}

function hide(close) {
  if (!active) return;
  const id = active;
  const file = openFiles.get(id);
  file.scroll = content.scrollTop;
  active = null;
  pane.hidden = true;
  file.task.setAttribute("aria-pressed", "false");
  if (close) {
    content.replaceChildren();
    for (const model of file.page.querySelectorAll("desk-model")) model.release?.();
    file.task.remove();
    openFiles.delete(id);
  }
  (close ? files.querySelector('[data-file="' + id + '"]') : file.task).focus();
}

files.addEventListener("click", (event) => {
  const file = event.target.closest("[data-file]");
  if (file) show(file.dataset.file);
});
document.querySelector("#show-desktop").addEventListener("click", event => {
  hide(false);
  const button = event.currentTarget;
  button.focus();
  button.animate([{ backgroundColor:"#cbc6b6" }, { backgroundColor:"var(--silver)" }], 180);
});
document.querySelector("#minimise").addEventListener("click", () => hide(false));
document.querySelector("#close").addEventListener("click", () => hide(true));
pane.addEventListener("keydown", (event) => {
  if (event.key === "Escape") hide(false);
});

bar.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary || event.target.closest("button")) return;
  drag = { x: event.clientX - pane.offsetLeft, y: event.clientY - pane.offsetTop };
  bar.setPointerCapture(event.pointerId);
});
bar.addEventListener("pointermove", (event) => {
  if (!active || !drag || !bar.hasPointerCapture(event.pointerId)) return;
  placeWindow({ x: event.clientX - drag.x, y: event.clientY - drag.y });
  openFiles.get(active).position = { x: pane.offsetLeft, y: pane.offsetTop };
});
bar.addEventListener("lostpointercapture", () => { drag = null; });
new ResizeObserver(() => {
  if (active) placeWindow(openFiles.get(active).position);
}).observe(workspace);

const perthTime = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Perth", hour: "2-digit", minute: "2-digit", hour12: false });
function updateClock() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = "Perth · " + perthTime.format(now);
}
updateClock();
setInterval(updateClock, 10000);


about.querySelector(".jump").hidden = false;
content.addEventListener("click", event => {
  const link = event.target.closest("button[data-entry]");
  if (!link) return;
  if (active !== link.dataset.app) show(link.dataset.app, false);
  const heading = document.getElementById(link.dataset.entry);
  const entry = heading.closest("details");
  if (entry) entry.open = true;
  heading.focus({ preventScroll: true });
  // Keep the desktop itself stationary when jumping inside a scrollable window.
  content.scrollTop += heading.getBoundingClientRect().top - content.getBoundingClientRect().top - 6;
});
show("about", false);

// Keep the files usable when the optional 3D module cannot start.
import("./illustrations.js?v=8").catch(() => {
  customElements.define("desk-model", class extends HTMLElement {
    connectedCallback() {
      this.textContent = "The illustration could not load. Reload the page to try again.";
    }
  });
});

const driveGame = document.querySelector("#drive-game");
let stopDrive;
let driveSession = 0;
for (const launch of document.querySelectorAll("[data-play-drive]")) launch.hidden = false;
workspace.addEventListener("click", async event => {
  if (!event.target.closest("[data-play-drive]")) return;
  const session = ++driveSession;
  const status = driveGame.querySelector("[role=status]");
  status.textContent = "Opening lab…";
  const controls = driveGame.querySelector(".drive-controls");
  controls.inert = true;
  driveGame.showModal();
  try {
    const { startDrive } = await import("./drive.js");
    if (driveGame.open && session === driveSession) {
      stopDrive = startDrive(driveGame);
      controls.inert = false;
    }
  } catch {
    status.textContent = "The lab could not open. Close it and try again in a WebGL-enabled browser.";
  }
});
driveGame.addEventListener("close", () => {
  driveSession++;
  stopDrive?.();
  stopDrive = null;
});
