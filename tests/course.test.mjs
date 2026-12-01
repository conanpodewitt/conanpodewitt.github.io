import test from "node:test";
import assert from "node:assert/strict";
import { scanLab } from "../src/lidar.js";
import { ramps } from "../src/terrain.js";
import { blocks, advance, follow, halfWidth, newRun, needsRecovery, rightPioneer, respawnPioneer } from "../src/course.js";

function drive(run,frames) {
  return Array.from({length:frames},()=>advance(run,1,0,1/60)).filter(Boolean);
}
test("pushing the chair moves it and triggers one reaction per contact",()=>{
  const run=newRun(), start=run.props[0].x;
  assert.deepEqual(drive(run,100),["chair"]);
  assert.ok(run.props[0].x>start+1);
  assert.equal(newRun().props[0].x,start);
  const before=run.props[0].x;
  advance(run,0,0,.05);
  assert.ok(run.props[0].x>before);
  assert.deepEqual(drive(run,10),[]);
});
test("a trapped chair stops both the chair and the robot",()=>{
  const run=newRun();
  run.props[0].x=halfWidth-run.props[0].radius;
  run.x=halfWidth-1.5;
  drive(run,90);
  assert.ok(run.x<=run.props[0].x-.98);
  assert.equal(run.props[0].x,halfWidth-run.props[0].radius);
});
test("the chase view turns gradually and settles after steering stops",()=>{
  const run=newRun(), view={x:run.x,z:run.z,heading:0,spin:0};
  run.heading=Math.PI/2;
  follow(view,run,1/60);
  const first=view.heading;
  assert.ok(first>0 && first<.1);
  for(let i=0;i<150;i++) follow(view,run,1/60);
  assert.ok(Math.abs(view.heading-run.heading)<.001);
});

test("the Pioneer fits through the service alley in the central lot",()=>{
  const run=newRun();
  Object.assign(run,{x:-.65,z:3.5,heading:-Math.PI/2});
  drive(run,150);
  assert.ok(run.z < -3.5);
  assert.ok(Math.abs(run.x+.65)<.001);
});

test("steering ramps in, tops out more slowly and settles after release",()=>{
  const run=newRun();
  advance(run,0,1,.05);
  assert.ok(run.turn>0 && run.turn<.4);
  for(let i=0;i<120;i++) advance(run,0,1,1/60);
  assert.ok(run.turn>1.2 && run.turn<=1.25);
  for(let i=0;i<120;i++) advance(run,0,0,1/60);
  assert.ok(run.turn<.001);
});

test("an off-centre hit transfers velocity and spin between loose objects",()=>{
  const run=newRun();
  const [chair,,mug]=run.props;
  Object.assign(chair,{x:0,z:4,vx:3});
  Object.assign(mug,{x:1,z:4.3});
  advance(run,0,0,.05);
  advance(run,0,0,.05);
  assert.ok(mug.vx>0 && mug.vz>0 && Math.abs(mug.spin)>0);
});

test("both pedals charge and full ignition persists until a wall crash",()=>{
  const run=newRun();
  for(let i=0;i<60;i++) advance(run,0,0,1/60,true);
  assert.ok(run.charge>0 && !run.boost);
  advance(run,0,0,1/60);
  assert.equal(run.charge,0);
  for(let i=0;i<122;i++) advance(run,0,0,1/60,true);
  assert.ok(run.boost);
  const events=[];
  let topSpeed=0;
  for(let i=0;i<180 && !run.wreck;i++){
    advance(run,0,0,1/60);
    events.push(...run.events);
    topSpeed=Math.max(topSpeed,Math.hypot(run.vx,run.vz));
  }
  assert.ok(topSpeed>15 && run.wreck);
  assert.ok(run.props.some(p=>p.kind==="cone" && p.destroyed));
  assert.ok(run.props.some(p=>p.kind==="pioneer" && p.destroyed));
  assert.equal(events.filter(event=>event.kind==="explosion").length,1);
  advance(run,1,0,.05);
  assert.equal(run.events.length,0);
  assert.ok(newRun().props.every(p=>!p.destroyed));
});
test("a hard unboosted wall strike can settle the Pioneer upside down",()=>{
  const run=newRun();
  Object.assign(run,{x:13,z:4.8});
  drive(run,390);
  assert.ok(!run.wreck && Math.cos(run.roll)<-.95);
});

test("each drink spills once, even when a later boost destroys the container",()=>{
  for(const kind of ["can","mug"]) {
    const run=newRun();
    const drink=run.props.find(prop=>prop.kind===kind);
    run.props=[drink];
    Object.assign(drink,{x:run.x+.65,z:run.z,roll:Math.PI});
    advance(run,0,0,1/60);
    assert.equal(run.events.filter(event=>event.kind==="spill" && event.drink===kind).length,1);
    run.boost=true;
    for(let i=0;i<15;i++) {
      advance(run,1,0,1/60);
      assert.ok(run.events.every(event=>event.kind!=="spill"));
    }
    assert.ok(drink.destroyed);
  }
});
test("the robot vacuum patrols under its own power",()=>{
  const run=newRun(), vacuum=run.props.find(prop=>prop.kind==="vacuum");
  const start=vacuum.x;
  for(let i=0;i<120;i++) advance(run,0,0,1/60);
  assert.ok(vacuum.x<start-.8);
});

test("upright impacts, partial tips and airborne openings retain their liquid",()=>{
  for(const kind of ["mug","can"]) {
    const run=newRun(), drink=run.props.find(p=>p.kind===kind);
    run.props=[drink];
    Object.assign(drink,{x:run.x+.65,z:run.z});
    run.vx=1.4;
    advance(run,0,0,1/60);
    assert.ok(!drink.spilled);
    Object.assign(drink,{roll:1,lift:0});
    advance(run,0,0,1/60);
    assert.ok(!drink.spilled);
    Object.assign(drink,{roll:Math.PI,lift:.7});
    advance(run,0,0,1/60);
    assert.ok(!drink.spilled);
  }
});

test("the Pioneer climbs a ramp, leaves its lip and lands",()=>{
  const run=newRun();
  Object.assign(run,{x:-.4,z:2.4});
  let climbed=false,airborne=false;
  for(let i=0;i<150;i++){
    advance(run,1,0,1/60);
    if(run.ground>.35 && run.pitch>.12) climbed=true;
    if(climbed && run.lift>.1) airborne=true;
  }
  assert.ok(climbed && airborne);
  assert.equal(run.lift,0);
});

test("recovery rights a settled Pioneer in place without resetting the lab",()=>{
  const run=newRun();
  run.roll=Math.PI;
  run.lift=.6;
  assert.ok(!needsRecovery(run));
  run.lift=0;
  run.props[0].destroyed=true;
  assert.ok(needsRecovery(run));
  rightPioneer(run);
  assert.ok(!needsRecovery(run) && run.props[0].destroyed);
  assert.equal(run.x,-5);
});

test("early release converts stored charge into proportional forward speed once",()=>{
  function launch(charge) {
    const run=newRun();
    run.charge=charge;
    advance(run,0,0,1/120);
    const initial=run.vx;
    advance(run,0,0,1/120);
    assert.ok(run.vx<initial && !run.boost && !run.wreck);
    return initial;
  }
  assert.ok(Math.abs(launch(1.5)-3*launch(.5))<.001);
});

test("respawning preserves lab damage and avoids an occupied spawn",()=>{
  const run=newRun();
  run.wreck=true;
  run.props[0].destroyed=true;
  Object.assign(run.props[1],{x:-5,z:4});
  Object.assign(run,{x:16,vx:12,roll:2});
  respawnPioneer(run);
  assert.ok(!run.wreck && !run.boost && run.props[0].destroyed);
  assert.equal(run.x,-5);
  assert.ok(Math.abs(run.z-4)>run.radius+run.props[1].radius);
  assert.equal(run.vx,0);
  assert.equal(run.roll,0);
});


test("raised faces stop side, diagonal and rear approaches on both ramp orientations",()=>{
  const approaches=[
    [1.65,3.8,-Math.PI/2], [1.1,3.8,-1.15], [3.65,2.4,Math.PI],
    [4.85,-3.65,0], [4.85,-3.3,-.35], [6.4,-5.7,Math.PI/2],
  ];
  for(const [x,z,heading] of approaches) {
    const run=newRun();
    Object.assign(run,{x,z,heading,props:[]});
    for(let i=0;i<100;i++) {
      advance(run,1,0,1/60);
      assert.ok(run.ground<.11 && run.lift<.11 && run.up<=0,`approach from ${x}, ${z}`);
    }
  }
});

test("leaving the side of a ramp drops the Pioneer without an uphill impulse",()=>{
  const run=newRun();
  Object.assign(run,{x:1.8,z:2.4,heading:Math.PI/2,props:[]});
  let dropped=false;
  for(let i=0;i<90;i++) {
    advance(run,1,0,1/60);
    if(run.lift>.1) dropped=true;
    assert.ok(run.up<=0);
  }
  assert.ok(dropped);
  assert.equal(run.lift,0);
});

test("a chair pushed off the ramp carries its speed and falls from the lip",()=>{
  const run=newRun(), chair=run.props[0];
  run.props=[chair];
  Object.assign(run,{x:.55,z:2.4});
  Object.assign(chair,{x:1.6,z:2.4});
  let leftRamp=false,landed=false;
  for(let i=0;i<150;i++){
    const previousGround=chair.ground;
    advance(run,1,0,1/60);
    if(previousGround>.6 && chair.ground===0) {
      leftRamp=true;
      assert.ok(chair.lift>.55 && chair.vx>0 && chair.up>0);
    }
    if(leftRamp && chair.lift===0) landed=true;
  }
  assert.ok(leftRamp && landed);
});

test("an airborne prop can pass over a grounded prop without pushing it",()=>{
  const run=newRun(), [chair,,mug]=run.props;
  run.props=[chair,mug];
  Object.assign(chair,{x:0,z:4,lift:1.3,vx:4});
  Object.assign(mug,{x:.8,z:4});
  advance(run,0,0,.05);
  assert.equal(mug.vx,0);
  assert.equal(mug.x,.8);
});

test("boost wrecks against benches and raised ramp faces",()=>{
  for(const target of [blocks[0],ramps[0]]) {
    const run=newRun();
    Object.assign(run,{props:[],x:target.x+target.w/2+.48,z:target.z,heading:Math.PI,vx:-16,boost:true});
    advance(run,0,0,.05);
    assert.equal(run.wreck,true);
    assert.deepEqual(run.events.map(event=>event.kind),["explosion"]);
  }
});

test("one wheel pair can climb along either side of the ramp",()=>{
  for(const side of [-1,1]) {
    const run=newRun(),r=ramps[0];
    // Leave clearance from the neighbouring equipment on the inner aisle.
    const z=r.z+side*(r.d/2)+(side<0 ? .12 : .08);
    Object.assign(run,{props:[],x:-.5,z});
    while(run.x<1.7 && run.time<3) advance(run,1,0,1/60);
    assert.ok(run.x>=1.7 && run.ground>.17 && run.ground<.27);
    assert.ok(side*run.bank<-.4 && run.up===0);
    assert.ok(Math.abs(run.z-z)<.001);
  }
});

test("lidar returns the nearest surviving object along the robot heading",()=>{
  const run=newRun();
  assert.ok(Math.abs(scanLab(run)[0]-1.88)<.001);
  run.props[0].destroyed=true;
  assert.ok(Math.abs(scanLab(run)[0]-5.76)<.001);
  const bench=blocks[0];
  Object.assign(run,{x:bench.x-bench.w/2-1,z:bench.z});
  assert.ok(Math.abs(scanLab(run)[0]-1)<.001);
  run.heading=Math.PI;
  assert.ok(Math.abs(scanLab(run)[0]-(run.x+halfWidth))<.001);
});

test("the chassis carries pitch off the lip, dips on landing and rebounds",()=>{
  const run=Object.assign(newRun(),{props:[],x:-.4,z:2.4});
  let leftLip=false,dipped=false,rebounded=false;
  for(let i=0;i<155;i++) {
    advance(run,1,0,1/60);
    if(run.lift>.4 && run.pitch>.1) leftLip=true;
    if(leftLip && run.lift===0 && run.pitch<-.08) dipped=true;
    if(dipped && run.pitch>.01) rebounded=true;
  }
  assert.ok(leftLip && dipped && rebounded);
});

test("lidar resolves both ramp slopes at distinct heights and respects occlusion",()=>{
  for(const ramp of ramps) {
    const alongX=ramp.heights[1]!==ramp.heights[0];
    const length=alongX?ramp.w:ramp.d;
    const run=Object.assign(newRun(),{props:[],heading:alongX?0:-Math.PI/2,
      x:ramp.x-(alongX?length/2+.5:0),z:ramp.z+(alongX?0:length/2+.5)});
    const echoes=[];
    const distance=scanLab(run,echoes)[0];
    const expected=height=>.5+length*height/Math.max(...ramp.heights);
    assert.ok(Math.abs(distance-expected(.18))<.001);
    assert.deepEqual(echoes.filter(([beam])=>beam===0).map(([,d])=>d.toFixed(3)),
      [.06,.45].map(h=>expected(h).toFixed(3)));
    run.props.push({x:run.x+.3*Math.cos(run.heading),z:run.z+.3*Math.sin(run.heading),radius:.15});
    const obscured=[];
    scanLab(run,obscured);
    assert.ok(!obscured.some(([beam])=>beam===0));
  }
});
