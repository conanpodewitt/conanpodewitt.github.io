import { blocks, halfWidth, halfDepth } from "./course.js";
import { ramps } from "./terrain.js";

const range=8;
const beams=180;

// Return the entry distance where the ray crosses both rectangle slabs.
function rectangle(x,z,dx,dz,box) {
  let near=0, far=range;
  for(const [offset,direction,half] of [[x-box.x,dx,box.w/2],[z-box.z,dz,box.d/2]]) {
    if(Math.abs(direction)<1e-8) {
      if(Math.abs(offset)>half) return Infinity;
      continue;
    }
    const a=(-half-offset)/direction,b=(half-offset)/direction;
    near=Math.max(near,Math.min(a,b));
    far=Math.min(far,Math.max(a,b));
  }
  return near<=far ? near : Infinity;
}

// The intersection of a level scan with the wedge starts partway up its slope.
function rampSections(height) {
  return ramps.flatMap(ramp=>{
    const [base,xEnd,,zEnd]=ramp.heights;
    const fraction=height/Math.max(...ramp.heights);
    if(fraction>=1) return [];
    if(xEnd!==base) return [{...ramp,x:ramp.x+Math.sign(xEnd-base)*ramp.w*fraction/2,w:ramp.w*(1-fraction)}];
    return [{...ramp,z:ramp.z+Math.sign(zEnd-base)*ramp.d*fraction/2,d:ramp.d*(1-fraction)}];
  });
}

export function scanLab(run,rampEchoes) {
  const elevation=run.ground+run.lift;
  const primary=rampSections(elevation+.18);
  // Two quieter height bands reveal the rising surface behind the first return.
  const bands=rampEchoes ? [.06,.45].map(height=>rampSections(elevation+height)) : [];
  const hits=[];
  for(let i=0;i<beams;i++) {
    const angle=run.heading+i*2*Math.PI/beams;
    const dx=Math.cos(angle),dz=Math.sin(angle);
    let distance=Math.min(dx===0?Infinity:(Math.sign(dx)*halfWidth-run.x)/dx,
      dz===0?Infinity:(Math.sign(dz)*halfDepth-run.z)/dz);
    for(const box of blocks) distance=Math.min(distance,rectangle(run.x,run.z,dx,dz,box));
    for(const prop of run.props) {
      if(prop.destroyed) continue;
      const x=prop.x-run.x,z=prop.z-run.z;
      const along=x*dx+z*dz,side=x*dz-z*dx;
      if(along<0 || Math.abs(side)>prop.radius) continue;
      distance=Math.min(distance,Math.max(0,along-Math.sqrt(prop.radius**2-side**2)));
    }
    for(const band of bands) {
      let echo=Infinity;
      for(const section of band) echo=Math.min(echo,rectangle(run.x,run.z,dx,dz,section));
      if(echo>0 && echo<distance && echo<=range) rampEchoes.push([i,echo]);
    }
    for(const section of primary) {
      const echo=rectangle(run.x,run.z,dx,dz,section);
      if(echo>0) distance=Math.min(distance,echo);
    }
    hits.push(distance<=range ? distance : Infinity);
  }
  return hits;
}

export function drawLidar(ctx,hits,yaw,rampEchoes=[]) {
  const size=ctx.canvas.width, middle=size/2, radius=middle-9;
  ctx.fillStyle="#101d20";
  ctx.fillRect(0,0,size,size);
  ctx.save();
  ctx.translate(middle,middle);
  ctx.strokeStyle="#305147";
  for(let i=1;i<=4;i++) {
    ctx.beginPath(); ctx.arc(0,0,radius*i/4,0,2*Math.PI); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-radius,0);ctx.lineTo(radius,0);ctx.moveTo(0,-radius);ctx.lineTo(0,radius);ctx.stroke();
  ctx.rotate(yaw);
  ctx.fillStyle="#548e80";
  for(const [i,distance] of rampEchoes) {
    const angle=i*2*Math.PI/hits.length,r=distance*radius/range;
    ctx.fillRect(Math.sin(angle)*r-1,-Math.cos(angle)*r-1,2,2);
  }
  ctx.fillStyle="#a2efd0";
  hits.forEach((distance,i)=>{
    if(!Number.isFinite(distance)) return;
    const angle=i*2*Math.PI/hits.length,r=distance*radius/range;
    ctx.fillRect(Math.sin(angle)*r-1,-Math.cos(angle)*r-1,2.5,2.5);
  });
  ctx.fillStyle="#fff3b7";
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,5);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();
  ctx.restore();
}
