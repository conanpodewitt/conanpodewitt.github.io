import { AmbientLight, Color, DirectionalLight, Group,
  OrthographicCamera, Scene, WebGLRenderer } from "three";
import { pioneer } from "./hardware.js?v=6";
import { advance, newRun, follow, needsRecovery, rightPioneer, respawnPioneer, pivotHeight } from "./course.js";

import { buildLab, buildFurniture } from "./lab.js";

import { createParticles, createPuddles, createTracks } from "./labParticles.js";

import { scanLab, drawLidar } from "./lidar.js";

export function startDrive(dialog) {
  const track = dialog.querySelector(".drive-view");
  const radar = dialog.querySelector(".radar").getContext("2d");
  const status = dialog.querySelector("[role=status]");
  const popup=dialog.querySelector(".drive-popup");
  const accept=popup.querySelector("[data-accept]");
  const dismiss=popup.querySelector("[data-dismiss]");
  const restart=dialog.querySelector("[data-restart]");
  const toggle=dialog.querySelector("[data-toggle-controls]");
  let prompt="";
  const renderer = new WebGLRenderer({antialias:false});
  renderer.shadowMap.enabled=true;
  renderer.domElement.setAttribute("role","img");
  renderer.domElement.setAttribute("aria-label","A rotating overhead view of the Pioneer and loose furniture in the computer lab.");
  track.replaceChildren(renderer.domElement);
  const scene = new Scene();
  scene.background = new Color(0x242b40);
  const camera = new OrthographicCamera(-7,7,5,-5,.1,60);
  camera.position.set(0,18,6);
  camera.lookAt(0,0,0);
  scene.add(new AmbientLight(0xfff4dd,1.7));
  const sun = new DirectionalLight(0xffeed2,2.5);
  sun.position.set(-18,26,14);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:65});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.022;
  scene.add(sun);
  const updateLab=buildLab(scene);
  scene.traverse(mesh=>{if(mesh.isMesh) {mesh.castShadow=true;mesh.receiveShadow=true;}});
  const particles=createParticles(scene);
  const tracks=createTracks(scene);
  const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
  let run=newRun();
  const puddles=createPuddles(scene,run.props.filter(prop=>["can","mug"].includes(prop.kind)).length);
  const furniture=run.props.map(prop=>{
    const pivot=new Group();
    if(prop.kind==="pioneer") {
      const model=pioneer();
      model.group.scale.setScalar(.58);
      model.group.rotation.y=Math.PI;
      pivot.add(model.group);
      pivot.userData.animate=model.animateDrive;
      pivot.userData.center=.245;
    } else {
      const model=buildFurniture(prop.kind);
      const center=pivotHeight(prop);
      model.position.y=-center;
      pivot.add(model);
      pivot.userData.center=center;
    }
    pivot.rotation.order="YXZ";
    return pivot;
  });
  scene.add(...furniture);
  let view, exhaustTime=0, wheelSlip=0;
  const wheelRadius=.294*.58;
  const robot = pioneer();
  robot.group.scale.setScalar(.58);
  robot.group.rotation.order="YXZ";
  scene.add(robot.group);
  for(const model of [robot.group,...furniture]) model.traverse(mesh=>{
    if(mesh.isMesh) {mesh.castShadow=true;mesh.receiveShadow=true;}
  });
  const abort = new AbortController();
  const listen = (el,event,fn) => el.addEventListener(event,fn,{signal:abort.signal});
  const keys = new Set(), touches = new Map();
  const bindings = {ArrowUp:"forward",KeyW:"forward",ArrowDown:"reverse",KeyS:"reverse",
    ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right"};
  const touchDevice=matchMedia("(pointer:coarse), (hover:none)");
  function setTouch(active) { dialog.classList.toggle("touch-drive",active); toggle.setAttribute("aria-pressed",String(active)); }
  setTouch(touchDevice.matches);
  listen(toggle,"click",()=>setTouch(!dialog.classList.contains("touch-drive")));
  listen(touchDevice,"change",()=>setTouch(touchDevice.matches));
  listen(dialog,"pointerdown",event=>{if(event.pointerType==="touch" && !event.target.closest("[data-toggle-controls]")) setTouch(true);});
  let nextScan=0;
  const pulses=new Map();
  const pedals=dialog.querySelectorAll("[data-drive]");
  function clearInputs() {
    keys.clear(); touches.clear(); pulses.clear();
    for(const button of pedals) button.classList.remove("held");
  }
  for (const type of ["keydown","keyup"]) listen(dialog,type,event => {
    if (prompt || !bindings[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
    pulses.clear();
    setTouch(false);
    event.preventDefault();
    if (type === "keydown") keys.add(event.code);
    else keys.delete(event.code);
  });
  for(const button of pedals) {
    let pressedAt;
    listen(button,"pointerdown",e=>{
      if(prompt || e.button !== 0) return;
      pressedAt=performance.now();
      pulses.delete(button.dataset.drive);
      button.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,button.dataset.drive);
      button.classList.add("held");
    });
    // A brief tap or keyboard activation nudges the robot. Held pedals remain continuous.
    listen(button,"click",e=>{
      if(!prompt && (e.detail===0 || performance.now()-pressedAt<160)) pulses.set(button.dataset.drive,.25);
    });
    listen(button,"lostpointercapture",e=>{
      touches.delete(e.pointerId);
      button.classList.toggle("held",[...touches.values()].includes(button.dataset.drive));
    });
  }
  function cancelInputs() { clearInputs(); run.charge=0; }
  listen(window,"blur",cancelInputs);
  let frame = 0, previous = 0;
  let promptTimer=0;
  function queueRecovery(kind) {
    if(prompt || !dialog.open) return;
    prompt=kind;
    cancelInputs();
    promptTimer=setTimeout(()=>{
      if(dialog.open && (kind!=="flip" || needsRecovery(run))) openPrompt(kind);
      else prompt="";
    },1200);
  }
  function draw() {
    if(run.wreck || needsRecovery(run)) queueRecovery(run.wreck ? "wreck" : "flip");
    updateLab(reducedMotion.matches ? 0 : run.time);
    robot.group.visible=!run.wreck;
    robot.group.position.set(run.x,.245+run.ground+run.lift+.1*Math.abs(Math.sin(run.roll)),run.z);
    robot.group.rotation.x=run.roll+run.bank;
    robot.group.rotation.z=-run.pitch;
    robot.animateDrive(run.time,(run.distance+wheelSlip)/wheelRadius);
    robot.group.rotation.y=Math.PI-run.heading;
    for (const [i,prop] of run.props.entries()) {
      const model=furniture[i];
      model.visible=!prop.destroyed;
      model.position.set(prop.x,(prop.kind==="pioneer"?model.userData.center:pivotHeight(prop))+prop.ground+prop.lift,prop.z);
      model.rotation.set(prop.roll,prop.angle,0,"YXZ");
      model.userData.animate?.(run.time,prop.distance/wheelRadius);
    }
    camera.position.set(view.x-7*Math.cos(view.heading),13,view.z-7*Math.sin(view.heading));
    camera.lookAt(view.x,0,view.z);
    renderer.render(scene,camera);
    if(run.time>=nextScan) {
      nextScan=run.time+.1;
      const rampEchoes=[];
      const hits=scanLab(run,rampEchoes);
      if(radar) drawLidar(radar,hits,run.heading-view.heading,rampEchoes);
      const degrees=(Math.round(run.heading*180/Math.PI)%360+360)%360;
      const front=Number.isFinite(hits[0]) ? hits[0].toFixed(1)+" m" : "over 8 m";
      radar?.canvas.setAttribute("aria-label",`Lidar · X ${run.x.toFixed(2)} m · Z ${run.z.toFixed(2)} m · Heading ${degrees}° · Ahead ${front}`);
    }
  }

  function reset() {
    clearInputs();
    particles.clear();
    tracks.clear();
    puddles.clear();
    exhaustTime=0;
    wheelSlip=0;
    nextScan=0;
    run=newRun();
    view={x:run.x,z:run.z,heading:run.heading,spin:0};
    status.textContent="";
    draw();
  }
  function tick(now) {
    frame=0;
    if (!dialog.open || prompt==="reset" || document.hidden) return;
    const actions = new Set([...keys].map(code=>bindings[code]).concat([...touches.values()]));
    const dt=previous ? Math.min(.05,(now-previous)/1000) : 0;
    for(const [action,remaining] of pulses) {
      actions.add(action);
      if(remaining<=dt) pulses.delete(action);
      else pulses.set(action,remaining-dt);
    }
    const burning=actions.has("forward") && actions.has("reverse");
    const reaction=advance(run, Number(actions.has("forward"))-Number(actions.has("reverse")),
      Number(actions.has("right"))-Number(actions.has("left")), dt,burning);
    previous=now;
    if(reaction && reaction!=="mug" && reaction!=="can" && !reducedMotion.matches) particles.burst(reaction,run.impact.x,run.impact.z);
    const cx=Math.cos(run.heading),cz=Math.sin(run.heading);
    if(run.charge || run.boost) {
      wheelSlip+=dt*7;
      exhaustTime+=dt;
      if(exhaustTime>=.04) {
        const length=Math.max(.22,Math.hypot(run.vx,run.vz)*exhaustTime+.1);
        if(run.lift<.02) tracks.stamp(run.x-.25*cx,run.z-.25*cz,run.heading,length);
        if(!reducedMotion.matches) {
          // The scaled Pioneer has rear wheel centres at -.284 fore/aft and ±.278 laterally.
          for(const side of [-.278,.278]) particles.burst(run.boost?"fire":"smoke",
            run.x-.40*cx-side*cz,run.z-.40*cz+side*cx);
        }
        exhaustTime=0;
      }
    } else exhaustTime=0;
    for(const event of run.events) {
      if(event.kind==="spill") {
        puddles.spill(event);
        if(!reducedMotion.matches) particles.burst(event.drink,event.x,event.z);
        continue;
      }
      if(!reducedMotion.matches) particles.burst(event.kind,event.x,event.z,event.height);
      if(event.kind==="explosion") nextScan=0;
    }
    particles.update(dt);
    follow(view,run,dt);
    draw();
    frame=requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    previous=0;
    frame=requestAnimationFrame(tick);
  }
  const observer=new ResizeObserver(()=>{
    const width=track.clientWidth, height=track.clientHeight;
    if (!width || !height) return;
    const aspect=width/height, half=Math.max(4.3,3.3/aspect);
    camera.left=-half*aspect; camera.right=half*aspect;
    camera.top=half; camera.bottom=-half;
    camera.updateProjectionMatrix();
    const scale=Math.min(1,480/width);
    renderer.setSize(Math.round(width*scale),Math.round(height*scale),false);
    draw();
  });
  observer.observe(track);
  function openPrompt(kind) {
    const options={
      reset:["Reset the lab?", "Restore the equipment and return the Pioneer to its starting point?", "Cancel", "Reset lab"],
      wreck:["Pioneer wrecked", "Return to the starting point and keep driving?", "Leave lab", "Respawn Pioneer"],
      flip:["Pioneer overturned", "Set the Pioneer back on its wheels?", "Leave lab", "Right the Pioneer"]
    };
    const [title,message,secondary,primary]=options[kind];
    prompt=kind;
    cancelInputs();
    popup.querySelector("h2").textContent=title;
    popup.querySelector("p").textContent=message;
    dismiss.textContent=secondary;
    accept.textContent=primary;
    popup.showModal();
    (kind==="reset" ? dismiss : accept).focus();
  }
  function finishPrompt(confirmed) {
    const kind=prompt;
    popup.close();
    prompt="";
    if(kind==="reset") {
      status.textContent="";
      if(confirmed) reset();
      restart.focus();
    } else if(!confirmed) {
      dialog.close();
      return;
    } else {
      if(kind==="wreck") {
        respawnPioneer(run);
        view={x:run.x,z:run.z,heading:run.heading,spin:0};
        wheelSlip=0;
        exhaustTime=0;
      } else rightPioneer(run);
      nextScan=0;
      track.focus({preventScroll:true});
      draw();
    }
    resume();
  }
  listen(restart,"click",()=>{
    clearTimeout(promptTimer);
    openPrompt("reset");
  });
  listen(accept,"click",()=>finishPrompt(true));
  listen(dismiss,"click",()=>finishPrompt(false));
  listen(popup,"cancel",event=>{event.preventDefault();finishPrompt(false);});
  listen(document,"visibilitychange",()=>{cancelInputs();resume();});
  reset();
  resume();
  return () => {
    clearTimeout(promptTimer);
    abort.abort();
    if(popup.open) popup.close();
    observer.disconnect();
    cancelAnimationFrame(frame);
    const floorMaterials=new Set();
    scene.traverse(mesh=>{
      mesh.geometry?.dispose();
      if(mesh.material?.map) floorMaterials.add(mesh.material);
      if (mesh.isInstancedMesh) {
        mesh.dispose();
        mesh.material.dispose();
      }
    });
    floorMaterials.forEach(material=>{ material.map.dispose(); material.dispose(); });
    const propMaterials=new Set();
    for (const prop of furniture.filter(model=>!model.userData.animate)) prop.traverse(part=>{if(part.material) propMaterials.add(part.material);});
    propMaterials.forEach(material=>material.dispose());
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    track.replaceChildren();
  };
}
