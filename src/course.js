import { blockRampEdges, groundHeight, rampAt, pioneerSupport } from "./terrain.js";

// Coordinates are in metres on the X/Z floor plane. A positive heading turns right.
export const halfWidth = 17;
export const halfDepth = 14;
export const robotRadius = .47;
// Each island shares one painted footprint across its benches and walk-through gaps.
// Overlapping floor rectangles give the islands stepped edges and recessed yards.
export const islands = [
  {floor:[[-10.4,-5.9,9.3,9.4],[-6.4,-8.8,5.8,3.6]],
   benches:[[-12.8,-6,3.5,8.2],[-7.6,-8.9,6.9,2.4],[-8,-4.9,3.2,2.8]]},
  {floor:[[4.1,-9.5,11.1,3.8],[8,-7.4,3.3,6.9]],
   benches:[[2.1,-9.5,6.2,2.8],[8,-7.65,2.45,5.4]]},
  {floor:[[.1,-.6,6.9,5.65],[2.1,-2.95,2.9,3.3]],
   benches:[[-2.45,-.65,1.7,4.5],[1.95,-1.4,2.55,5.3]]},
  {floor:[[12.55,1.15,5.4,5.15],[14.4,-3.25,1.85,5.8]],
   benches:[[14.4,-3.1,1.25,5.9],[12.35,1.9,4.25,2.35]]},
  {floor:[[-8.2,8.7,12.8,4.65],[-12.8,5.95,3.6,3.9]],
   benches:[[-12.8,6.25,2.65,3.8],[-9.4,9.9,8.6,1.55],[-4.6,7.25,4.25,1.15]]},
  {floor:[[6.65,8.7,9.8,7.05],[12.15,10.95,4.6,2.55]],
   benches:[[3.35,8.55,2.35,5.45],[8.9,6.65,4.25,1.95],[10.6,11,6.75,1.55]]},
];
export function furnishLots(random=Math.random) {
  return islands.flatMap(island=>island.benches.map(([x,z,w,d])=>({
    x,z,w:w*(.94+.06*random()),d:d*(.94+.06*random()),
    kind:["power","terminal","rack","scope"][Math.floor(random()*4)],
    rise:.55+.28*random(),height:.72+.65*random(),reverse:random()<.5,
  })));
}
export const blocks=furnishLots();

const furniture = [
  ["chair",-2.6,4,.52], ["printer",5,-1,.67], ["mug",-5,-1,.35],
  ["chair",11,-4,.52], ["mug",2,-12,.35], ["printer",-11,12,.67],
  ["cone",1,4,.24], ["cone",2,4.6,.24], ["cone",3,5.2,.24],
  ["cone",-4,-5,.24], ["cone",8,3,.24], ["pioneer",6,4,.47],
  ["vacuum",-.2,5.8,.4], ["can",-3.1,3,.22], ["can",7,-3,.22],
  ["toy",-5,-4,.35], ["bot",1,12,.46],
];

const routes={
  vacuum:[[-.2,5.8],[-3.4,5.6],[-3.4,4.8],[.4,4.8]],
  pioneer:[[6,4],[10,4],[6,4],[4.8,2]],
  toy:[[-5,-4],[-5,1],[-4.5,2]],
  bot:[[1,12],[1,7],[-1,6],[-1,12]],
};
const attitude=()=>({roll:0,rollRate:0,lift:0,up:0,spin:0,ground:0,pitch:0,bank:0,deck:null});
function tumble(body,force) {
  force*=body.rollResponse??1;
  body.rollRate+=force;
  body.up=Math.max(body.up,Math.min(3,Math.abs(force)*.32));
}
function settle(body,dt) {
  body.lift=Math.max(0,body.lift+body.up*dt);
  body.up=body.lift>0 ? body.up-8*dt : 0;
  // Upright and inverted are both stable resting positions on the floor.
  if(body.lift===0) body.rollRate-=8*Math.sin(2*body.roll)*dt;
  body.rollRate*=Math.exp(-(body.lift>0?.7:4)*dt);
  body.roll+=body.rollRate*dt;
}
const handling = {vacuum:{mass:2.5,drag:2},can:{mass:.45,drag:3.1},chair:{mass:2,drag:1.2},printer:{mass:10,drag:2.8},mug:{mass:.6,drag:4.4},cone:{mass:.4,drag:3},pioneer:{mass:6,drag:1.8},toy:{mass:1,drag:1},bot:{mass:4,drag:1.5}};

function newPioneer() {
  return {...attitude(),charge:0,boost:false,wreck:false,events:[],x:-5,z:4,heading:0,distance:0,turn:0,vx:0,vz:0,mass:9,rollResponse:.72,pitchRate:0,bankRate:0,radius:robotRadius};
}

export function newRun() {
  return {...newPioneer(),
    lastReaction:-10,time:0,props:furniture.map(([kind,x,z,radius])=>({
      ...attitude(),distance:0,waypoint:1,destroyed:false,kind,x,z,radius,...handling[kind],vx:0,vz:0,angle:0,spin:0,
    }))};
}

export function respawnPioneer(run) {
  if(!run.wreck) return;
  const fresh=newPioneer();
  // The starting aisle stays clear of benches. A roaming prop may occupy its usual bay.
  for(const z of [4,3,2,1,0,-1,-2,-3,-4]) {
    if(run.props.every(prop=>prop.destroyed || Math.hypot(prop.x-fresh.x,prop.z-z)>prop.radius+fresh.radius)) {
      fresh.z=z;
      break;
    }
  }
  Object.assign(run,fresh);
}

function separate(body,nx,nz,depth) {
  body.x+=nx*depth;
  body.z+=nz*depth;
  const speed=body.vx*nx+body.vz*nz;
  if (speed<0) {
    if (-speed>2.7) tumble(body,-speed*1.9);
    body.vx-=1.12*speed*nx;
    body.vz-=1.12*speed*nz;
  }
}
function confine(body) {
  const beforeX=body.x,beforeZ=body.z;
  const {radius}=body;
  for (const block of blocks) {
    const dx=body.x-block.x, dz=body.z-block.z;
    const px=Math.max(0,Math.abs(dx)-block.w/2), pz=Math.max(0,Math.abs(dz)-block.d/2);
    const gap=Math.hypot(px,pz);
    if (gap>=radius) continue;
    if (gap>0) separate(body,Math.sign(dx)*px/gap,Math.sign(dz)*pz/gap,radius-gap);
    else if (block.w/2-Math.abs(dx)<block.d/2-Math.abs(dz))
      separate(body,Math.sign(dx)||1,0,radius+block.w/2-Math.abs(dx));
    else separate(body,0,Math.sign(dz)||1,radius+block.d/2-Math.abs(dz));
  }
  for (const sign of [-1,1]) {
    const px=sign*body.x+radius-halfWidth, pz=sign*body.z+radius-halfDepth;
    if(px>0) separate(body,-sign,0,px);
    if(pz>0) separate(body,0,-sign,pz);
  }
  return body.x!==beforeX || body.z!==beforeZ;
}

// Resolve circular contact along its normal. Sliding contact also spins loose items.
function overlapsHeight(a,b) {
  const separation=(b.ground+b.lift)-(a.ground+a.lift);
  return separation<=a.radius*2 && -separation<=b.radius*2;
}
function collide(a,b) {
  if(!overlapsHeight(a,b)) return 0;
  const dx=b.x-a.x,dz=b.z-a.z, gap=Math.hypot(dx,dz);
  const depth=a.radius+b.radius-gap;
  if (depth<=0) return 0;
  const nx=gap ? dx/gap : 1, nz=gap ? dz/gap : 0;
  const share=b.mass/(a.mass+b.mass);
  a.x-=nx*depth*share; a.z-=nz*depth*share;
  b.x+=nx*depth*(1-share); b.z+=nz*depth*(1-share);
  const vx=a.vx-b.vx,vz=a.vz-b.vz;
  const approach=Math.max(0,vx*nx+vz*nz);
  const impulse=1.13*approach;
  a.vx-=nx*impulse*share; a.vz-=nz*impulse*share;
  b.vx+=nx*impulse*(1-share); b.vz+=nz*impulse*(1-share);
  const twist=(vx*nz-vz*nx)*Math.min(approach,1);
  if(approach>1.6) {
    tumble(b,approach*(1-share)*2.4);
    tumble(a,-approach*share*2.4);
  }
  a.spin+=twist*share;
  b.spin+=twist*(1-share);
  return approach;
}

const drinks={mug:{height:.48,width:.22,rim:.17,offset:0},can:{height:.45,width:.154,rim:.022,offset:.04}};

export function pivotHeight(prop) {
  const shape=drinks[prop.kind];
  if(!shape) return prop.radius*.8+.12*Math.abs(Math.sin(prop.roll));
  return Math.abs(Math.cos(prop.roll))*shape.height/2+Math.abs(Math.sin(prop.roll))*shape.width;
}

function spill(run,prop) {
  const shape=drinks[prop.kind];
  if(!shape || prop.spilled || Math.cos(prop.roll)>.35) return;
  // Rotate the lowest point of the opening about the same centre as the rendered container.
  const sin=Math.sin(prop.roll),cos=Math.cos(prop.roll);
  const rimZ=Math.sign(sin)*shape.rim;
  const side=sin*shape.height/2+cos*rimZ;
  const x=prop.x+shape.offset*Math.cos(prop.angle)+side*Math.sin(prop.angle);
  const z=prop.z-shape.offset*Math.sin(prop.angle)+side*Math.cos(prop.angle);
  const y=prop.ground+prop.lift+pivotHeight(prop)+cos*shape.height/2-sin*rimZ;
  if(y-groundHeight(x,z)>.075) return;
  prop.spilled=true;
  run.events.push({kind:"spill",drink:prop.kind,x,z});
}

export function needsRecovery(run) {
  return !run.wreck && run.lift<.02 && Math.cos(run.roll)<-.75 && Math.abs(run.rollRate)<1;
}

export function rightPioneer(run) {
  if(!needsRecovery(run)) return;
  Object.assign(run,{roll:0,rollRate:0,up:0,lift:0,spin:0,vx:0,vz:0,turn:0,charge:0,boost:false});
}

function rideTerrain(body,oldX,oldZ,dt,dropSpeed=0) {
  const ramp=rampAt(body.x,body.z);
  const previous=rampAt(oldX,oldZ);
  const heading=body.heading ?? -body.angle;
  const dx=Math.cos(heading)*.28,dz=Math.sin(heading)*.28;
  const front=groundHeight(body.x+dx,body.z+dz,false),rear=groundHeight(body.x-dx,body.z-dz,false);
  const support=body.kind ? null : pioneerSupport(body,oldX,oldZ);
  const ground=support ? support.height : groundHeight(body.x,body.z);
  if(support) {
    body.deck=support.deck;
  }
  const change=ground-body.ground;
  const grounded=body.lift===0;
  if(change<0 || !grounded) body.lift=Math.max(0,body.lift-change);
  body.ground=ground;
  // Only departure through the upper lip carries uphill velocity into flight.
  // A vertical step between height samples is never a launch impulse.
  let pitch=Math.atan2(front-rear,.56);
  const deck=ramp || previous;
  if(deck) {
    const sx=(deck.heights[1]-deck.heights[0])/deck.w;
    const sz=(deck.heights[3]-deck.heights[0])/deck.d;
    if(ramp) pitch=Math.atan((sx*dx+sz*dz)/.28);
    else if(grounded) {
      const tx=sx ? (deck.x+Math.sign(sx)*deck.w/2-oldX)/(body.x-oldX) : Infinity;
      const tz=sz ? (deck.z+Math.sign(sz)*deck.d/2-oldZ)/(body.z-oldZ) : Infinity;
      const t=sx ? tx : tz;
      if(t>=0 && t<=1 && Math.abs(oldX+t*(body.x-oldX)-deck.x)<=deck.w/2+1e-8
        && Math.abs(oldZ+t*(body.z-oldZ)-deck.z)<=deck.d/2+1e-8)
        body.up=Math.max(body.up,sx*body.vx+sz*body.vz);
    }
  }
  if(support) {
    const airborne=body.lift>.025;
    if(!airborne && dropSpeed>1) {
      // Longitudinal momentum loads the leading axle on touchdown.
      const forward=body.vx*Math.cos(heading)+body.vz*Math.sin(heading);
      body.pitchRate-=Math.tanh(forward)*Math.min(3,dropSpeed*.7);
      body.bankRate-=Math.sin(body.bank)*Math.min(3,dropSpeed);
    }
    if(airborne) {
      body.pitchRate*=Math.exp(-1.3*dt);
      body.bankRate*=Math.exp(-1.3*dt);
    } else {
      body.pitchRate+=(90*(support.pitch-body.pitch)-6*body.pitchRate)*dt;
      body.bankRate+=(110*(support.bank-body.bank)-9*body.bankRate)*dt;
    }
    body.pitch+=body.pitchRate*dt;
    body.bank+=body.bankRate*dt;
    return;
  }
  if(body.lift>.04) pitch=0;
  body.pitch+=(pitch-body.pitch)*(1-Math.exp(-12*dt));
}

export function advance(run, throttle, steering, seconds, bothPedals=false) {
  run.events.length=0;
  if(run.wreck) return;
  const duration=Math.min(.05,Math.max(0,seconds));
  if (!duration) return;
  const steps=Math.ceil(duration*120);
  const dt=duration/steps;
  let reaction;
  for(let step=0;step<steps;step++) {
    run.time+=dt;
    const dropSpeed=run.lift>0 ? -run.up : 0;
    settle(run,dt);
    const wheelsDown=Math.cos(run.roll)>.35;
    const releaseSpeed=!bothPedals && wheelsDown ? 12*(run.charge/2) : 0;
    run.charge=bothPedals && wheelsDown && !run.boost ? run.charge+dt : 0;
    if(run.charge>=2) {run.boost=true;run.charge=0;}
    run.spin*=Math.exp(-3*dt);
    run.turn+=((wheelsDown?steering:0)*1.25-run.turn)*(1-Math.exp(-4.6*dt));
    run.heading+=(run.turn+run.spin)*dt;
    const cx=Math.cos(run.heading), cz=Math.sin(run.heading);
    const speed=run.vx*cx+run.vz*cz+releaseSpeed;
    const side=(-run.vx*cz+run.vz*cx)*Math.exp(-6*dt);
    const target=run.boost ? 17 : !wheelsDown ? 0 : run.charge ? .45 : throttle*(throttle<0 ? 2.2 : 3.9);
    const grip=run.boost ? 10 : throttle*speed<0 ? 6 : throttle ? 2.4 : 1.8;
    const forward=speed+(target-speed)*(1-Math.exp(-grip*dt));
    run.vx=cx*forward-cz*side; run.vz=cz*forward+cx*side;
    const oldX=run.x, oldZ=run.z;
    run.x+=run.vx*dt; run.z+=run.vz*dt;
    for(const prop of run.props) {
      if(prop.destroyed) continue;
      prop.oldX=prop.x;
      prop.oldZ=prop.z;
      settle(prop,dt);
      const route=routes[prop.kind];
      if(route && Math.cos(prop.roll)>.5 && prop.lift===0) {
        const [x,z]=route[prop.waypoint];
        const dx=x-prop.x,dz=z-prop.z, gap=Math.hypot(dx,dz);
        if(gap<.35) prop.waypoint=(prop.waypoint+1)%route.length;
        else {
          prop.vx+=dx/gap*2*dt; prop.vz+=dz/gap*2*dt;
          const delta=Math.atan2(-dz,dx)-prop.angle;
          prop.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,3*dt);
        }
      }
      const damping=Math.exp(-(prop.lift>0 ? .08 : prop.drag)*dt);
      prop.vx*=damping; prop.vz*=damping; prop.spin*=damping;
      prop.x+=prop.vx*dt; prop.z+=prop.vz*dt; prop.angle+=prop.spin*dt;
    }

    // Revisit contacts so a chair can push a mug or jam against a bench.
    for(let pass=0;pass<4;pass++) {
      const hitRamp=blockRampEdges(run,oldX,oldZ);
      if((confine(run) || hitRamp) && run.boost) {
        run.wreck=true;
        run.boost=false;
        run.events.push({kind:"explosion",x:run.x,z:run.z});
        return reaction;
      }
      for(const [i,prop] of run.props.entries()) {
        if(prop.destroyed) continue;
        if(run.boost && overlapsHeight(run,prop) && Math.hypot(run.x-prop.x,run.z-prop.z)<run.radius+prop.radius) {
          prop.destroyed=true;
          run.events.push({kind:"debris",x:prop.x,z:prop.z,height:prop.ground+prop.lift+pivotHeight(prop)});
          continue;
        }
        const impact=collide(run,prop);
        if(impact>.55 && run.time-run.lastReaction>2) {
          reaction=prop.kind;
          run.impact={x:(run.x+prop.x)/2,z:(run.z+prop.z)/2};
          run.lastReaction=run.time;
        }
        for(let j=i+1;j<run.props.length;j++) {
          const other=run.props[j];
          if(!other.destroyed) collide(prop,other);
        }
        confine(prop);
        blockRampEdges(prop,prop.oldX,prop.oldZ);
      }
    }
    for(const prop of run.props) if(!prop.destroyed) {
      if(prop.kind==="pioneer") prop.distance+=(prop.x-prop.oldX)*Math.cos(prop.angle)-(prop.z-prop.oldZ)*Math.sin(prop.angle);
      rideTerrain(prop,prop.oldX,prop.oldZ,dt);
      spill(run,prop);
    }
    blockRampEdges(run,oldX,oldZ);
    rideTerrain(run,oldX,oldZ,dt,run.lift===0 ? dropSpeed : 0);
    run.distance+=(run.x-oldX)*cx+(run.z-oldZ)*cz;
  }
  return reaction;
}

// Smooth both the pivot and the camera's angular velocity as the robot turns.
export function follow(view,run,dt) {
  const blend=1-Math.exp(-7*dt);
  view.x+=(run.x-view.x)*blend;
  view.z+=(run.z-view.z)*blend;
  const turn=run.heading-view.heading;
  const step=Math.min(dt,.05);
  view.spin+=(32*turn-9*view.spin)*step;
  view.heading+=view.spin*step;
}
