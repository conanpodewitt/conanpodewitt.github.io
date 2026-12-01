// Corner heights run clockwise from the low-X, low-Z corner of the footprint.
export const surfaces=[
  {kind:"ramp",x:1.4,z:2.4,w:2.6,d:1.45,heights:[0,.68,.68,0]},
  {kind:"ramp",x:6.4,z:-3.2,w:1.65,d:3.1,heights:[.86,.86,0,0]},
  ...[[-1.4,5.3,3.8,1.55],[6.1,-8.1,1.45,3.5],[-9.6,-3.9,1.5,2.7],[11,3.55,3.6,.95]]
    .map(([x,z,w,d])=>({kind:"mat",x,z,w,d,heights:[.045,.045,.045,.045]})),
  ...[[-3.9,3.05],[5.6,-3.7],[.3,10.1],[-11.9,-11.9]]
    .map(([x,z])=>({kind:"hatch",x,z,w:1.15,d:.82,heights:[.09,.09,.09,.09]})),
];

export const ramps=surfaces.filter(surface=>surface.kind==="ramp");

export function rampAt(x,z) {
  return ramps.find(r=>Math.abs(x-r.x)<=r.w/2 && Math.abs(z-r.z)<=r.d/2);
}

export function surfaceHeight(surface,x,z) {
  const {w,d,heights}=surface;
  return heights[0]+((x-surface.x)/w+.5)*(heights[1]-heights[0])
    +((z-surface.z)/d+.5)*(heights[3]-heights[0]);
}

export function groundHeight(x,z,includeRamps=true) {
  let height=0;
  for(const surface of surfaces) {
    if((!includeRamps && surface.kind==="ramp")) continue;
    if(Math.abs(x-surface.x)>surface.w/2 || Math.abs(z-surface.z)>surface.d/2) continue;
    height=Math.max(height,surfaceHeight(surface,x,z));
  }
  return height;
}

// Sample the four tyre patches. A wheel outside the side edge loses support
// over its tread width. The chassis can straddle the deck after entering low.
export function pioneerSupport(body,oldX,oldZ) {
  const cx=Math.cos(body.heading),cz=Math.sin(body.heading);
  const deck=body.deck || rampAt(oldX,oldZ) || ramps.find(r=>{
    const x=Math.max(-r.w/2,Math.min(r.w/2,body.x-r.x));
    const z=Math.max(-r.d/2,Math.min(r.d/2,body.z-r.z));
    return Math.hypot(body.x-r.x-x,body.z-r.z-z)<body.radius && surfaceHeight(r,x+r.x,z+r.z)<.04;
  });
  let total=0,longitudinal=0,lateral=0,contact=false;
  for(const axle of [-1,1]) for(const side of [-1,1]) {
    const x=body.x+.28*(axle*cx-side*cz),z=body.z+.28*(axle*cz+side*cx);
    let h=groundHeight(x,z,false);
    if(deck) {
      const alongX=deck.heights[1]!==deck.heights[0];
      const along=alongX ? x-deck.x : z-deck.z;
      const across=alongX ? z-deck.z : x-deck.x;
      const length=alongX ? deck.w : deck.d,width=alongX ? deck.d : deck.w;
      const tread=Math.max(0,Math.min(1,(width/2+.05-Math.abs(across))/.1));
      if(tread && Math.abs(along)<=length/2+.28) {
        const top=Math.max(...deck.heights);
        const elevation=Math.max(0,Math.min(top,surfaceHeight(deck,x,z)));
        // The rear axle supports the nose as it crosses the upper lip.
        if(Math.abs(along)<=length/2 || rampAt(body.x,body.z)===deck || elevation===0) {
          h=Math.max(h,elevation*tread);
          contact=true;
        }
      }
    }
    total+=h; longitudinal+=axle*h; lateral+=side*h;
  }
  return {height:total/4,pitch:Math.atan2(longitudinal,1.12),bank:Math.atan2(lateral,1.12),deck:contact?deck:null};
}

// A robot below the deck slides along a vertical face. A robot on the deck can drive off.
export function blockRampEdges(body,oldX,oldZ) {
  let hit=false;
  for(const ramp of ramps) {
    if(body.deck===ramp) continue;
    const left=ramp.x-ramp.w/2,right=ramp.x+ramp.w/2;
    const near=ramp.z-ramp.d/2,far=ramp.z+ramp.d/2;
    if(oldX>=left && oldX<=right && oldZ>=near && oldZ<=far) continue;
    const x=Math.max(left,Math.min(right,body.x)),z=Math.max(near,Math.min(far,body.z));
    const dx=body.x-x,dz=body.z-z,gap=Math.hypot(dx,dz);
    if(gap>=body.radius || gap===0 || surfaceHeight(ramp,x,z)<=body.ground+body.lift+.025) continue;
    hit=true;
    const nx=dx/gap,nz=dz/gap;
    body.x+=nx*(body.radius-gap);
    body.z+=nz*(body.radius-gap);
    const inward=Math.min(0,body.vx*nx+body.vz*nz);
    body.vx-=inward*nx;
    body.vz-=inward*nz;
  }
  return hit;
}
