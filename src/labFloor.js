import { BufferGeometry, Float32BufferAttribute, CanvasTexture, Mesh, MeshLambertMaterial, NearestFilter, PlaneGeometry, SRGBColorSpace } from "three";
import { halfWidth, halfDepth, islands } from "./course.js";

import { surfaces } from "./terrain.js";

export function buildFloor() {
  const canvas=document.createElement("canvas");
  const scale=32;
  canvas.width=2*halfWidth*scale;
  // Reserve a separate strip below the floor plan for the vertical ramp panels.
  const atlasDepth=2*halfDepth+1;
  canvas.height=atlasDepth*scale;
  const ctx=canvas.getContext("2d");
  ctx.translate(canvas.width/2,halfDepth*scale);
  ctx.scale(scale,scale);
  function rect(x,z,w,d,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x-w/2,z-d/2,w,d);
  }
  rect(0,0,2*halfWidth,2*halfDepth,"#404854");
  // Expansion joints and paired rivets continue under the painted bays.
  for(let x=-halfWidth;x<halfWidth;x+=3.6) {
    rect(x,0,.04,2*halfDepth,"#353c46");
    for(let z=-halfDepth;z<halfDepth;z+=2.8) {
      if(x===-halfWidth) rect(0,z,2*halfWidth,.035,"#383f49");
      rect(x+.14,z+.14,.07,.07,"#6a7279");
    }
  }
  for(const [i,island] of islands.entries()) {
    // Paint all outlines first so adjoining rectangles read as one footprint.
    for(const [x,z,w,d] of island.floor) rect(x,z,w+.13,d+.13,"#c9b980");
    for(const [x,z,w,d] of island.floor) rect(x,z,w,d,i%2 ? "#596166" : "#515e64");
    const [x,z,w,d]=island.floor[0];
    for(let tick=0;tick<5;tick++) rect(x-w/2+.26+tick*.2,z+d/2-.15,.1,.21,"#d5c898");
  }
  // Woven anti-static mats sit in front of the workbenches.
  for(const {x,z,w,d} of surfaces.filter(s=>s.kind==="mat")) {
    rect(x,z,w,d,"#242e36");
    rect(x,z,w-.13,d-.13,"#49565a");
    for(let row=0;row<(d-.2)/.15;row++) {
      for(let col=0;col<(w-.3)/.21;col++)
        rect(x-w/2+.13+col*.21+(row%2)*.07,z-d/2+.13+row*.15,.12,.045,"#637174");
    }
  }
  // Draw slack leads with an outer sheath, a coloured core and moulded plugs.
  for(const [x,z,dx,dz,color] of [[-3.2,1.2,-1.4,1.7,"#9e7958"],[3.1,-1,1.9,1.4,"#617e90"],[8,1.9,2.4,-.8,"#819583"],[-11,7.6,2.5,.4,"#846b85"]]) {
    ctx.beginPath();
    ctx.moveTo(x,z);
    ctx.bezierCurveTo(x+.9,z+1.4,x+dx-.95,z+dz-.95,x+dx,z+dz);
    ctx.lineWidth=.14; ctx.strokeStyle="#262f39"; ctx.stroke();
    ctx.lineWidth=.055; ctx.strokeStyle=color; ctx.stroke();
    rect(x+dx,z+dz,.23,.16,"#252c34");
    rect(x+dx+.13,z+dz,.08,.085,"#aab4b4");
  }
  // Recessed cable trenches follow the long aisles, with short runs of grate slots.
  for(const [x,z,w,d] of [[-8,4.95,6,.24],[-5.1,1.65,.24,6.8],[4.4,-5.9,6.6,.24],[12.2,6.9,.24,3.4]]) {
    rect(x,z,w+.09,d+.09,"#89918f");
    rect(x,z,w,d,"#29343c");
    const length=Math.max(w,d);
    for(let n=-length/2+.12;n<length/2;n+=.23)
      rect(x+(w>d?n:0),z+(d>w?n:0),w>d?.065:w,d>w?.065:d,"#647275");
  }
  for(const {x,z} of surfaces.filter(s=>s.kind==="hatch")) {
    rect(x,z,1.15,.82,"#899393");
    rect(x,z,1.05,.72,"#485159");
    for(const dx of [-.43,.43]) for(const dz of [-.25,.25]) rect(x+dx,z+dz,.07,.07,"#bec0aa");
    rect(x,z,.34,.09,"#252d36");
  }
  const base=document.createElement("canvas");
  base.width=canvas.width; base.height=canvas.height;
  base.getContext("2d").drawImage(canvas,0,0);
  for(const {x,z,w,d,heights} of surfaces.filter(s=>s.kind==="ramp")) {
    rect(x,z,w,d,"#ac9561");
    rect(x,z,w-.12,d-.12,"#58636b");
    for(let i=-3;i<=3;i++) {
      if(heights[0]===heights[3]) rect(x+i*w/9,z,.055,d-.25,"#b7b3a4");
      else rect(x,z+i*d/9,w-.25,.055,"#b7b3a4");
    }
  }
  rect(0,halfDepth+.5,2*halfWidth,1,"#515b60");
  for(let x=-halfWidth;x<halfWidth;x+=.8) {
    rect(x,halfDepth+.5,.045,1,"#39434a");
    for(const y of [.1,.48]) rect(x+.12,halfDepth+y,.065,.065,"#9ca6a2");
  }
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;
  texture.magFilter=NearestFilter;
  const baseTexture=new CanvasTexture(base);
  baseTexture.colorSpace=SRGBColorSpace;
  baseTexture.magFilter=NearestFilter;
  const topMaterial=new MeshLambertMaterial({map:texture});
  const mesh=new Mesh(new PlaneGeometry(halfWidth*2,halfDepth*2),new MeshLambertMaterial({map:baseTexture}));
  const floorUV=mesh.geometry.getAttribute("uv");
  for(let i=0;i<floorUV.count;i++) floorUV.setY(i,1-(1-floorUV.getY(i))*2*halfDepth/atlasDepth);
  mesh.rotation.x=-Math.PI/2;
  // Reuse the floor atlas on the real raised faces. Coordinates here are local to the rotated plane.
  for(const surface of surfaces) {
    const {kind,x,z,w,d,heights}=surface;
    const positions=[],uv=[];
    function vertex(x,y,z) {
      positions.push(x,-z,y);
      uv.push(.5+x/(2*halfWidth),1-(z+halfDepth)/atlasDepth);
    }

    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sz],i)=>[x+sx*w/2,heights[i]+.001,z+sz*d/2]);
    for(const i of [0,2,1,0,3,2]) vertex(...corners[i]);
    for(let i=0;i<4;i++) {
      const a=corners[i],b=corners[(i+1)%4],lowA=[a[0],0,a[2]],lowB=[b[0],0,b[2]];
      for(const v of [a,b,lowA,b,lowB,lowA]) {
        if(kind!=="ramp") { vertex(...v); continue; }
        positions.push(v[0],-v[2],v[1]);
        const along=Math.hypot(v[0]-a[0],v[2]-a[2]);
        uv.push((.05+along)/(2*halfWidth),(1-.04-v[1])/atlasDepth);
      }
    }
    const raised=new BufferGeometry();
    raised.setAttribute("position",new Float32BufferAttribute(positions,3));
    raised.setAttribute("uv",new Float32BufferAttribute(uv,2));
    raised.computeVertexNormals();
    const deck=new Mesh(raised,topMaterial);
    mesh.add(deck);
  }
  return mesh;
}
