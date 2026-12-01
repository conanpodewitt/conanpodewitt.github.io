import { AmbientLight, DirectionalLight, PerspectiveCamera, Spherical, Scene, WebGLRenderer } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import * as models from "./hardware.js?v=6";

// Copy each small frame to its own canvas so all applets share one WebGL context.
let renderer;
const visible = new Set();
let frame = 0;
let lastFrame = 0;

function tick(now) {
  frame = requestAnimationFrame(tick);
  if (now - lastFrame < 1000 / 18) return;
  const delta = Math.min((now - lastFrame) / 1000, .1);
  lastFrame = now;
  for (const view of visible) view.draw(delta);
}

function schedule() {
  if (visible.size && !document.hidden) {
    if (!frame) frame = requestAnimationFrame(tick);
  } else {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

const observer = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (isIntersecting && target.isConnected && target.prepare()) visible.add(target);
    else visible.delete(target);
  }
  schedule();
});
document.addEventListener("visibilitychange", schedule);

class DeskModel extends HTMLElement {
  connectedCallback() {
    observer.observe(this);
  }

  disconnectedCallback() {
    observer.unobserve(this);
    visible.delete(this);
    this.controls?.dispose();
    this.controls = null;
    schedule();
  }

  // Closing an app discards its models. Switching apps only disconnects them.
  release() {
    this.model?.group.traverse(part => part.geometry?.dispose());
    this.scene = null;
    this.model = null;
    this.canvas = null;
    this.context = null;
    this.replaceChildren();
  }

  rotateWithKeys(event) {
    const steps = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
    const direction = steps[event.key];
    if (!direction || (!this.controls && !this.prepare())) return;
    event.preventDefault();
    const orbit = new Spherical().setFromVector3(this.camera.position);
    orbit.theta += direction[0] * Math.PI / 12;
    orbit.phi += direction[1] * Math.PI / 12;
    orbit.makeSafe();
    this.camera.position.setFromSpherical(orbit);
    this.controls.update();
  }

  prepare() {
    try {
      renderer ??= new WebGLRenderer({ alpha:true, antialias:false });
      if (!this.scene) {
        this.model = models[this.dataset.model]();
        this.scene = new Scene();
        const light = new DirectionalLight(0xffeed8, 2.7);
        light.position.set(-3,5,4);
        this.scene.add(this.model.group, light, new AmbientLight(0xffeee0, 1.7));
        this.camera = new PerspectiveCamera(40,1,.1,50);
        this.camera.position.set(1.4,.9,2.6).multiplyScalar(this.dataset.model === "mainframe" ? 1.35 : 1);
        this.canvas = document.createElement("canvas");
        this.canvas.tabIndex = 0;
        this.canvas.title = "Drag or use arrow keys to rotate";
        this.canvas.setAttribute("aria-description", this.canvas.title);
        this.canvas.addEventListener("keydown", event => this.rotateWithKeys(event));
        this.canvas.setAttribute("role","img");
        this.canvas.setAttribute("aria-label", this.getAttribute("aria-label"));
        this.context = this.canvas.getContext("2d");
        this.time = 0;
        this.replaceChildren(this.canvas);
      }
      if (!this.controls) {
        this.controls = new OrbitControls(this.camera, this.canvas);
        this.controls.enablePan = false;
        this.controls.enableZoom = false;
      }
      return true;
    } catch {
      this.textContent = "The illustration could not start. Try a WebGL-enabled browser.";
      observer.unobserve(this);
      return false;
    }
  }

  draw(delta) {
    const width = this.clientWidth;
    const height = this.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(1,320/width,210/height);
    const w = Math.max(1,Math.round(width*scale));
    const h = Math.max(1,Math.round(height*scale));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.camera.aspect = width/height;
      this.camera.zoom = Math.min(1,this.camera.aspect);
      this.camera.updateProjectionMatrix();
    }
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w,h,false);
    this.time += delta;
    this.model.animate(this.time);
    renderer.render(this.scene,this.camera);
    this.context.clearRect(0,0,w,h);
    this.context.drawImage(renderer.domElement,0,0);
  }
}
customElements.define("desk-model", DeskModel);
