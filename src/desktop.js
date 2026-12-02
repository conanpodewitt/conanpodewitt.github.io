import { education, experience, projects, skills } from "./resumeContent.js?v=6";

const workspace = document.querySelector("#workspace");
const shell = workspace.querySelector(".window");
const about = shell.querySelector(".card");
about.remove();
shell.remove();
const tasks = document.querySelector("#tasks");
const files = document.querySelector(".files");
const clock = document.querySelector("#clock");
const openFiles = new Map();
let active = null;
let layer = 0;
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
  page.append(element("h3", "Work experience"));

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
  page.append(element("h3", "Projects"));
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
  page.append(element("h3", "Contact details"));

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

function placeWindow(pane, x, y) {
  pane.style.left = Math.max(0, Math.min(x, workspace.clientWidth - pane.offsetWidth)) + "px";
  pane.style.top = Math.max(0, Math.min(y, workspace.clientHeight - pane.offsetHeight)) + "px";
}

function activate(file) {
  if (active === file) return;
  if (active) {
    active.task.setAttribute("aria-pressed", "false");
    active.pane.classList.remove("foreground");
  }
  active = file;
  if (file) {
    file.pane.style.zIndex = ++layer;
    file.pane.classList.add("foreground");
    file.task.setAttribute("aria-pressed", "true");
  }
}

function hide(file, close = false) {
  file.pane.hidden = true;
  if (close) {
    file.pane.remove();
    for (const model of file.content.querySelectorAll("desk-model")) model.release?.();
    file.task.remove();
    openFiles.delete(file.id);
  }
  const next = [...openFiles.values()].filter(item => !item.pane.hidden)
    .sort((a,b) => Number(b.pane.style.zIndex) - Number(a.pane.style.zIndex))[0];
  activate(next);
  (next?.content ?? (close ? file.launcher : file.task)).focus({preventScroll:true});
}

function createWindow(id) {
  const launcher = files.querySelector('[data-file="' + id + '"]');
  const pane = shell.cloneNode(true);
  const title = pane.querySelector("h2");
  title.id = "title-" + id;
  title.textContent = launcher.textContent.trim();
  pane.setAttribute("aria-labelledby", title.id);
  const content = pane.querySelector(".content");
  content.append(pages[id]());
  const task = element("button", "");
  task.title = title.textContent;
  task.append(launcher.querySelector("img").cloneNode(), element("span", task.title));
  tasks.append(task);
  workspace.append(pane);
  const file = {id, launcher, pane, content, task};
  const offset = openFiles.size * (workspace.clientWidth <= 640 ? 5 : 26);
  placeWindow(pane, pane.offsetLeft + offset, pane.offsetTop + offset);
  openFiles.set(id, file);
  task.addEventListener("click", () => active === file ? hide(file) : show(id));
  pane.addEventListener("pointerdown", () => activate(file), true);
  pane.addEventListener("focusin", () => activate(file));
  pane.querySelector("[data-minimise]").addEventListener("click", () => hide(file));
  pane.querySelector("[data-close]").addEventListener("click", () => hide(file, true));
  pane.addEventListener("keydown", event => {
    if (event.key === "Escape") hide(file);
  });
  const bar = pane.querySelector(".titlebar");
  let grab;
  bar.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary || event.target.closest("button")) return;
    grab = [event.clientX - pane.offsetLeft, event.clientY - pane.offsetTop];
    bar.setPointerCapture(event.pointerId);
  });
  bar.addEventListener("pointermove", event => {
    if (bar.hasPointerCapture(event.pointerId)) placeWindow(pane, event.clientX-grab[0], event.clientY-grab[1]);
  });
  return file;
}

function show(id, focus = true) {
  const file = openFiles.get(id) ?? createWindow(id);
  file.pane.hidden = false;
  placeWindow(file.pane, file.pane.offsetLeft, file.pane.offsetTop);
  activate(file);
  if (focus) file.content.focus({preventScroll:true});
  return file;
}

files.addEventListener("click", event => {
  const launcher = event.target.closest("[data-file]");
  if (launcher) show(launcher.dataset.file);
});
document.querySelector("#show-desktop").addEventListener("click", event => {
  for (const file of openFiles.values()) file.pane.hidden = true;
  activate(null);
  event.currentTarget.focus();
});
document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button) button.animate([{backgroundColor:getComputedStyle(button).getPropertyValue("--pressed-face")}, {}], 180);
});
new ResizeObserver(() => {
  for (const {pane} of openFiles.values()) {
    if (!pane.hidden) placeWindow(pane, pane.offsetLeft, pane.offsetTop);
  }
}).observe(workspace);

const marquee = element("div", "", "selection-box");
marquee.hidden = true;
workspace.append(marquee);
let origin;
function drawSelection(event) {
  const rect = workspace.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
  marquee.style.left = Math.min(x, origin.x) + "px";
  marquee.style.top = Math.min(y, origin.y) + "px";
  marquee.style.width = Math.abs(x - origin.x) + "px";
  marquee.style.height = Math.abs(y - origin.y) + "px";
  const selection = marquee.getBoundingClientRect();
  for (const launcher of files.children) {
    const icon = launcher.getBoundingClientRect();
    launcher.classList.toggle("selected", selection.width > 0 && selection.height > 0 &&
      icon.left < selection.right && icon.right > selection.left &&
      icon.top < selection.bottom && icon.bottom > selection.top);
  }
}
workspace.addEventListener("pointerdown", event => {
  if (event.target !== workspace || event.pointerType !== "mouse" || event.button !== 0) return;
  event.preventDefault();
  const rect = workspace.getBoundingClientRect();
  origin = {x:event.clientX-rect.left, y:event.clientY-rect.top};
  marquee.hidden = false;
  drawSelection(event);
  workspace.setPointerCapture(event.pointerId);
});
workspace.addEventListener("pointermove", event => {
  if (workspace.hasPointerCapture(event.pointerId)) drawSelection(event);
});
workspace.addEventListener("lostpointercapture", event => {
  if (event.target === workspace) marquee.hidden = true;
});

const perthTime = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Perth", hour: "2-digit", minute: "2-digit", hour12: false });
function updateClock() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = "Perth · " + perthTime.format(now);
}
updateClock();
setInterval(updateClock, 10000);


about.querySelector(".jump").hidden = false;
workspace.addEventListener("click", event => {
  const link = event.target.closest("button[data-entry]");
  if (!link) return;
  const {content} = show(link.dataset.app, false);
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
