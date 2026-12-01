// Batch the static architecture by colour so a street full of hardware is cheap to draw.
import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Mesh, Matrix4, MeshLambertMaterial } from "three";
import { blocks, halfDepth, halfWidth } from "./course.js";

import { buildFloor } from "./labFloor.js";

export function buildLab(scene) {
  const lamps=[];
  const batches = new Map();
  const concrete = 0x989684, cream = 0xd2c8a7;
  const ink = 0x232d3a, metal = 0x515e68, mint = 0x71d8b0, amber = 0xffbb56;
  function box(x,y,z,w,h,d,color) {
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color).push(new Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  }
  const floor=buildFloor();
  scene.add(floor);
  for (const sign of [-1,1]) {
    box(sign*halfWidth,.12,0,.15,.24,halfDepth*2,cream);
    box(0,.12,sign*halfDepth,halfWidth*2,.24,.15,cream);
  }
  for (const block of blocks) {
    const {x,z,w,d,kind,rise,height,reverse}=block;
    for(const side of [-1,1]) for(const end of [-1,1]) {
      const px=x+side*(w/2-.22), pz=z+end*(d/2-.22);
      box(px,rise/2,pz,.22,rise,.22,metal);
      box(px,.07,pz,.31,.14,.31,ink);
    }
    box(x,rise,z,w,.18,d,concrete);
    box(x,rise-.13,z,w-.32,.18,d-.32,metal);
    // Fit each equipment assembly to its own bench and vary its frontage.
    const direction=reverse ? -1 : 1;
    function equipment(px,py,pz,width,h,depth,color) {
      box(x+(px-x)*w/6.8*direction,rise+.09+(py-.2)*height,z+(pz-z)*d/4.8*direction,
        width*w/6.8,h*height,depth*d/4.8,color);
    }
    if (kind === "rack") {
      for (const offset of [-2,0,2]) {
        const cx=x+offset;
        equipment(cx,1.22,z,1.84,2.08,3.55,metal);
        equipment(cx,1.23,z+1.8,1.64,1.86,.08,ink);
        for(let i=0;i<5;i++) {
          equipment(cx,.58+i*.32,z+1.86,1.38,.22,.09,metal);
          equipment(cx-.52,.59+i*.32,z+1.92,.12,.08,.03,i%2?mint:amber);
          equipment(cx,2.28,z-.74+i*.36,1.1,.05,.15,ink);
        }
      }
    } else if (kind === "terminal") {
      for (const offset of [-1.55,1.55]) {
        const cx=x+offset;
        equipment(cx,.87,z-.45,2.62,1.35,1.85,cream);
        equipment(cx,.92,z+.5,2.16,.93,.09,ink);
        equipment(cx,.92,z+.56,1.86,.69,.05,0x285957);
        for(let i=0;i<3;i++) equipment(cx-.38+i*.1,.75+i*.17,z+.6,.84-i*.16,.05,.04,mint);
        equipment(cx,.29,z+1.28,2.35,.2,.82,cream);
        for(let i=0;i<3;i++) equipment(cx,.40,z+1.08+i*.2,1.86,.03,.09,metal);
        for(let i=0;i<4;i++) equipment(cx,1.56,z-.96+i*.2,1.28,.04,.08,metal);
      }
    } else if (kind==="scope") {
      equipment(x,1.04,z,5.3,1.68,2.95,0x78978d);
      equipment(x-.65,1.08,z+1.5,2.85,1.12,.09,ink);
      for(let i=0;i<11;i++) equipment(x-1.9+i*.24,1.08+.29*Math.sin(i*1.3),z+1.56,.22,.1,.05,mint);
      for(const y of [.73,1.3]) for(const dx of [1.25,1.94]) equipment(x+dx,y,z+1.56,.32,.32,.16,cream);
      for(let i=0;i<7;i++) equipment(x-1.75+i*.53,1.9,z,.18,.06,1.25,metal);
    } else {
      equipment(x,.86,z,5.9,1.32,3.55,metal);
      for (const offset of [-1.45,1.45]) {
        equipment(x+offset,1.55,z,2.24,.12,2.18,ink);
        for(let i=0;i<7;i++) equipment(x+offset,1.65,z-.84+i*.28,1.94,.08,.09,concrete);
        equipment(x+offset,.94,z+1.8,1.96,.68,.09,ink);
        for(let i=0;i<3;i++) equipment(x+offset-.5+i*.48,.94,z+1.88,.26,.26,.1,amber);
      }
    }
  }
  const geometry = new BoxGeometry();
  for (const [color, matrices] of batches) {
    const mesh = new InstancedMesh(geometry,new MeshLambertMaterial({color}),matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    if(color===mint || color===amber) lamps.push(mesh);
    scene.add(mesh);
  }
  let lastStep=-1;
  const tint=new Color();
  return function updateLab(seconds) {
    const step=Math.floor(seconds*3);
    if(step===lastStep) return;
    lastStep=step;
    for(const mesh of lamps) {
      for(let i=0;i<mesh.count;i++) {
        const phase=(i+step)%7;
        mesh.setColorAt(i,tint.setScalar(phase<2 ? 1 : phase<4 ? .62 : .26));
      }
      mesh.instanceColor.needsUpdate=true;
    }
  };
}

export function buildFurniture(kind) {
  const group=new Group();
  const geometry=new BoxGeometry();
  const palette=new Map();
  function part(x,y,z,w,h,d,color) {
    if (!palette.has(color)) palette.set(color,new MeshLambertMaterial({color}));
    const mesh=new Mesh(geometry,palette.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    group.add(mesh);
    return mesh;
  }
  function disc(x,y,z,r,h,color) {
    const mesh=new Mesh(new CylinderGeometry(r,r,h,16),new MeshLambertMaterial({color}));
    mesh.position.set(x,y,z);
    group.add(mesh);
  }
  const dark=0x28313a, steel=0x858f94;
  if (kind==="chair") {
    part(0,.48,0,.74,.18,.72,0x467a98);
    part(0,.82,.3,.7,.58,.14,0x416b88);
    part(0,.25,0,.12,.44,.12,steel);
    for(const angle of [0,Math.PI/3,-Math.PI/3]) {
      part(0,.12,0,.86,.08,.08,dark).rotation.y=angle;
      for(const sign of [-1,1]) part(sign*.38*Math.cos(angle),.07,-sign*.38*Math.sin(angle),.13,.14,.13,dark);
    }
  } else if (kind==="printer") {
    for(const x of [-.42,.42]) for(const z of [-.32,.32]) part(x,.13,z,.17,.26,.16,dark);
    part(0,.32,0,1.04,.13,.84,steel);
    part(0,.62,0,1,.52,.8,0xd4cbb4);
    part(0,.89,0,.84,.07,.6,dark);
    part(0,.97,-.12,.54,.06,.53,0xfff8da);
    part(0,.64,.41,.64,.11,.05,dark);
    part(.37,.78,.41,.12,.09,.04,0x60c9a1);
  } else if (kind==="cone") {
    part(0,.045,0,.43,.09,.43,0xbd5224);
    for(let i=0;i<6;i++) {
      const width=.31-i*.046;
      part(0,.12+i*.07,0,width,.075,width,i===2||i===3?0xffead4:0xf57424);
    }
  } else if(kind==="vacuum") {
    disc(0,.12,0,.39,.19,dark);
    disc(0,.225,0,.365,.055,0xc6c8c0);
    disc(-.1,.27,0,.1,.05,0x426573);
    part(.17,.26,0,.08,.018,.06,0x60c9a1);
    for(const angle of [0,1.05,2.1]) part(.23,.055,.23,.37,.025,.035,steel).rotation.y=angle;
  } else if(kind==="can") {
    disc(0,.22,0,.15,.4,0x438579);
    disc(0,.045,0,.154,.035,steel);
    disc(0,.43,0,.15,.035,0xc3c7bc);
    disc(0,.27,0,.153,.08,0xd4dc63);
    part(.04,.453,0,.07,.012,.045,dark);
  } else if(kind==="toy") {
    part(0,.19,0,.66,.18,.32,0xe6aa38);
    part(-.06,.34,0,.3,.16,.27,0x72b9ce);
    for(const x of [-.23,.23]) for(const z of [-.2,.2]) part(x,.11,z,.16,.2,.11,dark);
    part(-.29,.39,0,.1,.06,.51,0xe7a63b);
  } else if(kind==="bot") {
    for(const z of [-.26,.26]) part(0,.14,z,.65,.23,.14,dark);
    part(0,.32,0,.69,.24,.55,0x70ada2);
    part(.06,.58,0,.43,.27,.42,0xe6dabb);
    for(const z of [-.12,.12]) part(.28,.59,z,.04,.09,.08,0x2c4857);
    part(-.12,.81,.13,.035,.24,.035,steel);
  } else {
    part(0,.24,0,.44,.46,.44,0xe6ac54);
    part(0,.476,0,.34,.02,.34,0x492d25);
    for(const y of [.15,.38]) part(.28,y,0,.19,.08,.10,0xe6ac54);
    part(.36,.265,0,.07,.29,.1,0xe6ac54);
  }
  return group;
}
