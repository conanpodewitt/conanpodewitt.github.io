import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial } from "three";

// Dimensions are illustrative. All parts share a small palette for the pixel renderer.
const palette = {};
for (const [name, color] of Object.entries({
  coal: 0x292d3e, rubber: 0x181b27, steel: 0x84939d, alloy: 0xd6d4bd,
  red: 0xc64138, light: 0xffce76, glass: 0x36546a, blue: 0x506880, phosphor: 0x9ce4a0, jade: 0x347961,
})) palette[name] = new MeshLambertMaterial({ color, flatShading: true });

function part(parent, geometry, finish, x, y, z) {
  const mesh = new Mesh(geometry, palette[finish]);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function box(parent, finish, x, y, z, w, h, d) {
  return part(parent, new BoxGeometry(w, h, d), finish, x, y, z);
}
function drum(parent, finish, x, y, z, radius, length) {
  const mesh = part(parent, new CylinderGeometry(radius, radius, length, 20), finish, x, y, z);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

export function pioneer() {
  const group = new Group();
  const wheels = [];
  box(group,"coal",0,-.09,0,1.25,.36,.84);
  box(group,"red",0,.14,0,1.52,.38,.86);
  box(group,"coal",0,.36,0,1.4,.1,.89);
  box(group,"steel",-.12,.425,0,.76,.04,.65);
  for (const side of [-1,1]) {
    for (const x of [-.49,.49]) {
      const wheel = new Group();
      wheel.name = "Drive wheel";
      wheel.position.set(x,-.12,side*.48);
      group.add(wheel);
      drum(wheel,"rubber",0,0,0,.294,.19);
      drum(wheel,"steel",0,0,side*.105,.16,.035);
      drum(wheel,"light",0,0,side*.13,.095,.02);
      for (let j=0;j<12;j++) {
        const a=j*Math.PI/6;
        box(wheel,"coal",.285*Math.cos(a),.285*Math.sin(a),0,.035,.068,.195).rotation.z=a;
      }
      box(wheel,"coal",.035,0,side*.145,.07,.023,.012);
      wheels.push(wheel);
    }
  }
  for (const x of [-.765,.765]) {
    for (const z of [-.29,0,.29]) {
      const sensor = drum(group,"coal",x,.23,z,.067,.03);
      sensor.rotation.set(0,0,Math.PI/2);
    }
  }
  box(group,"coal",.44,.49,0,.35,.2,.65);
  // Belly access hatch, two axle housings and rear charging socket.
  box(group,"steel",0,-.278,0,.65,.035,.52);
  for (const x of [-.49,.49]) drum(group,"coal",x,-.13,0,.068,.92);
  for (const x of [-.26,.26]) for (const z of [-.2,.2]) {
    part(group,new CylinderGeometry(.026,.026,.014,6),"coal",x,-.303,z);
  }
  box(group,"steel",.768,.045,.1,.023,.085,.17);
  box(group,"rubber",.782,.045,.1,.012,.043,.105);
  const scanner=new Group();
  scanner.name="Lidar scanner";
  scanner.position.set(-.4,.43,0);
  group.add(scanner);
  part(scanner,new CylinderGeometry(.145,.16,.16,12),"alloy",0,.08,0);
  box(scanner,"glass",0,.2,0,.23,.1,.19);
  function animateDrive(seconds,wheelAngle) {
    wheels.forEach(wheel=>{wheel.rotation.z=wheelAngle;});
    scanner.rotation.y=seconds*1.4;
  }
  return {group, animateDrive, animate(t) {
    animateDrive(t,t*1.8);
    group.rotation.y=.2*Math.sin(t*.7);
  }};
}

export function mainframe() {
  const group = new Group();
  const lamps = [];
  box(group,"coal",-.54,0,0,1.17,1.68,.69);
  for (const x of [-.83,-.25]) {
    box(group,"blue",x,.02,.36,.545,1.59,.035);
    for (let i=0;i<11;i++) box(group,"coal",x,-.64+i*.075,.39,.43,.027,.015);
    box(group,"steel",x,.58,.39,.44,.16,.02);
    for(let i=0;i<5;i++) lamps.push(box(group,"light",x-.16+i*.08,.58,.41,.045,.045,.02));
  }
  box(group,"alloy",.68,-.02,.06,.99,1.58,.62);
  box(group,"glass",.68,.19,.386,.86,.83,.026);
  box(group,"coal",.68,-.42,.39,.78,.27,.03);
  for(let i=0;i<5;i++) box(group,"steel",.68,-.52+i*.042,.42,.68,.015,.01);
  const reels=[];
  for(const x of [.47,.89]) {
    const reel=new Group();
    reel.name = "Tape reel";
    reel.position.set(x,.31,.425);
    group.add(reel);
    drum(reel,"alloy",0,0,0,.192,.05);
    for(let i=0;i<3;i++) {
      const a=i*Math.PI*2/3;
      drum(reel,"coal",.097*Math.cos(a),.097*Math.sin(a),.033,.043,.016);
    }
    drum(reel,"steel",0,0,.043,.035,.02);
    reels.push(reel);
  }
  // Follow the outside of each pack to the guides beneath the read head.
  const path = [[.31,.31],[.31,.055],[.32,.023],[.35,.012],[1.01,.012],[1.04,.023],[1.05,.055],[1.05,.31]];
  for (let i=1; i<path.length; i++) {
    const [ax,ay] = path[i-1];
    const [bx,by] = path[i];
    box(group,"rubber",(ax+bx)/2,(ay+by)/2,.425,Math.hypot(bx-ax,by-ay),.014,.035).rotation.z=Math.atan2(by-ay,bx-ax);
  }
  for (const x of [.35,1.01]) drum(group,"steel",x,.053,.43,.04,.05);
  box(group,"steel",.68,.047,.425,.15,.064,.055);
  for (const [x,w,d,z] of [[-.54,1.17,.69,0],[.68,.99,.62,.06]]) {
    box(group,"steel",x,.0,z-d/2-.012,w*.88,1.42,.024);
    box(group,"coal",x+.3,.08,z-d/2-.038,.035,.19,.034);
    for (let i=0;i<8;i++) {
      box(group,"coal",x,-.56+i*.056,z-d/2-.03,w*.68,.023,.015);
      box(group,"coal",x-.23+i*.065,x<0?.85:.78,z,.034,.018,.4);
    }
    for (const side of [-1,1]) {
      for(let i=0;i<6;i++) box(group,"steel",x+side*w/2,.42-i*.073,z,.025,.022,.43);
      for (const end of [-1,1]) box(group,"rubber",x+side*w*.36,-.86,z+end*d*.32,.12,.12,.1);
    }
    box(group,"steel",x,-.82,z,w*.7,.06,d*.55);
  }
  return {group, animate(t) {
    for(const reel of reels) reel.rotation.z=t*1.65;
    lamps.forEach((lamp,i) => { lamp.material = Math.sin(t*2+i*2.3)>.05 ? palette.light : palette.glass; });
  }};
}

export function terminal() {
  const group = new Group();
  box(group,"alloy",0,.16,-.1,1.22,.89,.8);
  box(group,"coal",0,.17,.32,1.02,.7,.05);
  box(group,"glass",0,.17,.355,.94,.61,.02);
  // A block-mode form: aligned field cells, column headings and a status row.
  for (let col=0;col<4;col++) {
    const x=-.33+col*.215;
    box(group,"phosphor",x,.407,.374,.15,.025,.009);
    for(let row=0;row<5;row++) {
      const y=.32-row*.074;
      box(group,"jade",x,y,.374,.188,.053,.008);
      for(let digit=0;digit<2+(row+col)%3;digit++) {
        box(group,"phosphor",x-.065+digit*.033,y,.382,.017,.024,.008);
      }
    }
  }
  box(group,"jade",0,-.074,.376,.84,.012,.009);
  const cursor=box(group,"light",-.35,-.102,.377,.05,.014,.009);
  for(let i=0;i<10;i++) box(group,"coal",-.44+i*.095,.61,-.24,.033,.016,.3);
  box(group,"steel",0,.12,-.515,.94,.56,.034);
  for(let i=0;i<6;i++) box(group,"coal",-.19,.31-i*.06,-.537,.4,.022,.012);
  drum(group,"coal",.27,.12,-.55,.075,.055);
  drum(group,"steel",.27,.12,-.58,.033,.015);
  for(const x of [-.49,.49]) for(const z of [-.02,.49]) box(group,"rubber",x,-.441,z,.13,.035,.095);
  box(group,"alloy",0,-.36,.25,1.4,.13,.75);
  for(let row=0;row<4;row++) for(let col=0;col<13;col++) {
    box(group,col>10?"blue":"steel",-.57+col*.094,-.28,.2+row*.095,.078,.04,.077);
  }
  return {group, animate(t) { cursor.visible = Math.floor(t*2)%2 === 0; }};
}

export function paceClock() {
  const group = new Group();
  drum(group,"blue",0,0,0,.73,.18);
  drum(group,"alloy",0,0,.099,.68,.03);
  for (let i=0;i<60;i++) {
    const a=i*Math.PI/30;
    const major=i%5===0;
    box(group,"coal",.59*Math.sin(a),.59*Math.cos(a),.125,major?.028:.015,major?.12:.05,.014).rotation.z=-a;
  }
  // Raised movement cover, battery door and slotted wall hanger on the back.
  box(group,"coal",0,-.04,-.139,.53,.55,.11);
  box(group,"steel",0,-.145,-.201,.43,.21,.027);
  for(let i=0;i<3;i++) box(group,"coal",0,-.19+i*.037,-.221,.23,.012,.012);
  drum(group,"steel",.15,.1,-.21,.067,.04);
  box(group,"steel",0,.46,-.12,.16,.18,.035);
  drum(group,"coal",0,.45,-.144,.038,.015);
  for(const x of [-.41,.41]) for(const y of [-.4,.4]) drum(group,"steel",x,y,-.097,.029,.025);
  const hand=new Group();
  group.add(hand);
  box(hand,"red",0,.22,.15,.039,.75,.024);
  drum(group,"coal",0,0,.17,.06,.04);
  return {group, animate(t) { hand.rotation.z=-t*Math.PI/30; }};
}

export function book() {
  const group = new Group();
  for (const side of [-1, 1]) {
    const cover = new Group();
    cover.rotation.z = side * .11;
    group.add(cover);
    box(cover,"blue",side*.43,-.1,0,.86,.09,1.12);
    box(cover,"alloy",side*.42,-.024,0,.8,.09,1.04);
    // Folded signatures show at the fore-edge. Gilt corners wrap under both boards.
    for(let i=0;i<3;i++) box(cover,"steel",side*.82,-.054+i*.025,0,.009,.005,.92);
    for(const z of [-.49,.49]) box(cover,"light",side*.79,-.15,z,.125,.017,.12);
    for (let row=0; row<6; row++) {
      box(cover,"steel",side*.42,.025,-.34+row*.12,.54,.008,.026);
    }
  }
  box(group,"coal",0,-.12,0,.115,.1,1.14);
  for(const z of [-.42,-.35,.35,.42]) box(group,"light",0,-.174,z,.12,.013,.03);
  box(group,"red",-.11,-.04,.525,.07,.015,.26);
  const page = new Group();
  page.position.y = .03;
  group.add(page);
  box(page,"alloy",.4,0,0,.8,.014,1);
  for (let row=0; row<5; row++) box(page,"blue",.38,.011,-.33+row*.13,.52,.008,.02);
  for(let i=0;i<3;i++) box(page,"jade",.26+i*.14,-.011,0,.085,.009,.12+i*.1);
  box(page,"steel",.69,-.011,.39,.07,.008,.022);
  group.rotation.x = .32;
  return {group, animate(t) { page.rotation.z = .17 + (1-Math.cos(t*.85))*1.37; }};
}

export function telephone() {
  const group = new Group();
  box(group,"blue",0,-.18,0,1.25,.3,.82);
  box(group,"glass",0,.02,-.12,1.08,.17,.55);
  const dial = new Group();
  dial.position.set(0,.11,.16);
  dial.rotation.x = .32;
  group.add(dial);
  part(dial,new CylinderGeometry(.29,.29,.07,24),"alloy",0,0,0);
  const ring = new Group();
  dial.add(ring);
  for (let i=0; i<10; i++) {
    const angle = i*.52;
    part(ring,new CylinderGeometry(.039,.039,.014,8),"coal",.216*Math.cos(angle),.043,.216*Math.sin(angle));
  }
  box(group,"coal",0,.25,-.25,1.03,.14,.18);
  for (const x of [-.48,.48]) box(group,"coal",x,.18,-.25,.25,.2,.29);
  box(group,"steel",0,-.335,0,.79,.02,.52);
  for(const x of [-.5,.5]) for(const z of [-.31,.31]) box(group,"rubber",x,-.352,z,.14,.045,.1);
  box(group,"coal",.21,-.15,-.418,.18,.09,.028);
  for(const x of [-.48,.48]) for(let i=0;i<3;i++) {
    box(group,"steel",x-.05+i*.05,.072,-.25,.018,.014,.13);
  }
  return {group, animate(t) { ring.rotation.y = .85*(1-Math.cos(t*1.6)); }};
}

// A cutaway teaching model for the web application, arranged in request order.
export function djangoStack() {
  const group = new Group();
  box(group,"coal",0,-.55,0,1.65,.1,.83);
  for(const x of [-.64,.64]) for(const z of [-.28,.28]) box(group,"rubber",x,-.62,z,.14,.06,.12);
  // Browser, application tier and cylindrical data store are physically distinct.
  box(group,"alloy",-.42,.32,0,.82,.61,.14);
  box(group,"glass",-.42,.32,.081,.7,.49,.02);
  box(group,"jade",-.42,.49,.1,.66,.09,.013);
  for(let row=0;row<3;row++) {
    box(group,"phosphor",-.53,.37-row*.092,.103,.33,.025,.01);
    box(group,"steel",-.21,.37-row*.092,.103,.13,.025,.01);
  }
  box(group,"steel",-.42,-.105,0,.12,.26,.11);
  box(group,"alloy",-.42,-.26,0,.58,.06,.31);
  box(group,"jade",-.42,-.403,0,.75,.19,.49);
  for(let i=0;i<5;i++) box(group,"coal",-.68+i*.075,-.4,.25,.038,.09,.012);
  for(let i=0;i<3;i++) {
    part(group,new CylinderGeometry(.28,.28,.18,24),"steel",.49,-.39+i*.175,0);
    part(group,new CylinderGeometry(.288,.288,.035,24),"blue",.49,-.32+i*.175,0);
  }
  box(group,"steel",.02,-.42,0,.42,.045,.06);
  for(let i=0;i<5;i++) box(group,"coal",-.64+i*.082,.26,-.079,.037,.21,.016);
  box(group,"steel",-.41,-.4,-.254,.51,.11,.018);
  for(let i=0;i<3;i++) box(group,"coal",-.55+i*.14,-.4,-.269,.092,.057,.014);
  const request = box(group,"light",0,-.37,.04,.058,.058,.058);
  return {group, animate(t) { request.position.x = .10 + .145*Math.sin(t*2.4); }};
}

// Advance one output cell at a time. The two inputs contain only zeroes and ones.
export function matrices() {
  const group = new Group();
  const left = [[1,0,1],[0,1,0],[0,0,1]];
  const right = [[0,1,0],[1,0,0],[0,0,1]];
  const product = left.map(row => row.map((_, col) =>
    row.reduce((sum, value, k) => sum + value * right[k][col], 0)));
  const panels = [left, right, product];
  const cells = panels.map((values, panel) => {
    const x = (panel-1)*.67;
    box(group,"blue",x,0,0,.62,.72,.1);
    box(group,"steel",x,-.42,0,.26,.13,.24);
    for (const side of [-1,1]) drum(group,"steel",x+side*.23,.29,-.062,.025,.025);
    return values.map((row, r) => row.map((value, c) =>
      box(group,value ? "phosphor" : "coal",x+(c-1)*.17,(1-r)*.17,.073,.135,.135,.05)));
  });
  box(group,"coal",0,-.52,0,2.05,.08,.37);
  return {group, animate(t) {
    const step = Math.floor(t*1.6)%9;
    const row = Math.floor(step/3);
    const col = step%3;
    cells.forEach((panel, i) => panel.forEach((line, r) => line.forEach((cell, c) => {
      const selected = i === 0 ? r === row : i === 1 ? c === col : r === row && c === col;
      const value = panels[i][r][c];
      cell.material = selected ? (value ? palette.light : palette.steel) : (value ? palette.phosphor : palette.coal);
    })));
  }};
}
