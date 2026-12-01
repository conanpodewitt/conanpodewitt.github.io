import { groundHeight } from "./terrain.js";
import { BoxGeometry, CircleGeometry, Color, InstancedMesh, MeshBasicMaterial, Object3D } from "three";

// One bounded batch serves paper slips, coffee drops and dust from chair casters.
export function createParticles(scene) {
  const limit=192;
  const mesh=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),limit);
  const pose=new Object3D(), tint=new Color();
  const active=[];
  mesh.count=0;
  mesh.frustumCulled=false;
  scene.add(mesh);
  function burst(kind,x,z,height) {
    const ground=groundHeight(x,z,true);
    const plume={
      smoke:{count:3,color:[0x777a83,0xa8a7a5],size:.19,spread:.32,rise:1.15,gravity:-.6,life:.8},
      fire:{count:4,color:[0xff7721,0xffc851,0xc13a20],size:.21,spread:.38,rise:1.4,gravity:-.2,life:.49},
      debris:{count:38,color:[0x677785,0xf4af55,0x333b45],size:.14,spread:4,rise:3.5,gravity:8,life:1.25},
      explosion:{count:45,color:[0xffc24b,0xeb6129,0x494951,0xbec1bf],size:.25,spread:5,rise:4,gravity:6,life:1.15},
    }[kind];
    if(plume) {
      for(let i=0;i<plume.count;i++) {
        if(active.length>=limit) active.shift();
        const angle=Math.random()*Math.PI*2,speed=Math.random()*plume.spread;
        const chip=kind==="debris" ? .35+Math.random()*1.3 : 1;
        active.push({x,y:height??ground+.13,z,ground,vx:Math.cos(angle)*speed,vz:Math.sin(angle)*speed,
          vy:plume.rise*(.5+Math.random()),angle,spin:3,age:0,life:plume.life,
          gravity:plume.gravity,w:plume.size*chip,h:plume.size/chip,d:plume.size,color:plume.color[i%plume.color.length]});
      }
      return;
    }
    const paper=kind==="printer", drink=kind==="can" || kind==="mug";
    for(let i=0;i<(paper?8:12) && active.length<limit;i++) {
      const angle=Math.random()*Math.PI*2, speed=.45+Math.random()*1.65;
      active.push({x,y:ground+(paper?.85:.09),z,ground,vx:Math.cos(angle)*speed,vz:Math.sin(angle)*speed,
        vy:1+Math.random()*2.2,angle,spin:Math.random()*7-3.5,age:0,
        life:(paper?1.45:drink?.85:.55)+Math.random()*.3,
        w:paper?.17:.065,h:paper?.022:.055,d:paper?.24:.07,
        color:paper?(i%3?0xffedc5:0xb5cfd2):drink?(kind==="can"?0xb4cc51:(i%3?0x87472d:0xd8a36b)):0xb7afa0});
    }
  }
  function update(dt) {
    for(let i=active.length-1;i>=0;i--) {
      const p=active[i];
      p.age+=dt;
      if(p.age>=p.life) { active.splice(i,1); continue; }
      p.vy-=(p.gravity??7)*dt;
      p.y+=p.vy*dt;
      if(p.y<=p.ground+.035) {
        p.y=p.ground+.035; p.vy=0; p.vx*=Math.exp(-9*dt); p.vz*=Math.exp(-9*dt);
      } else p.angle+=dt*p.spin;
      p.x+=p.vx*dt; p.z+=p.vz*dt;
    }
    mesh.count=active.length;
    active.forEach((p,i)=>{
      const fade=Math.min(1,(p.life-p.age)*5);
      pose.scale.set(p.w*fade,p.h*fade,p.d*fade);
      pose.position.set(p.x,p.y,p.z);
      pose.rotation.set(p.y>p.ground+.04?p.angle:0,p.angle,0);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,tint.setHex(p.color));
    });
    if(mesh.count) {
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
    }
  }
  return {burst,update,clear(){active.length=0;mesh.count=0;}};
}

// Recycle tyre prints in pairs so long sessions keep a fixed rendering cost.
export function createTracks(scene) {
  const capacity=480;
  const mesh=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial({color:0x24232a}),capacity);
  const pose=new Object3D();
  let cursor=0;
  mesh.count=0;
  mesh.frustumCulled=false;
  scene.add(mesh);
  return {
    stamp(x,z,heading,length) {
      for(const side of [-.27,.27]) {
        pose.position.set(x-Math.sin(heading)*side,groundHeight(x,z,true)+.009,z+Math.cos(heading)*side);
        pose.rotation.y=-heading;
        pose.scale.set(length,.012,.095);
        pose.updateMatrix();
        mesh.setMatrixAt(cursor,pose.matrix);
        cursor=(cursor+1)%capacity;
        mesh.count=Math.min(capacity,mesh.count+1);
      }
      mesh.instanceMatrix.needsUpdate=true;
    },
    clear(){cursor=0;mesh.count=0;},
  };
}

export function createPuddles(scene,drinkCount) {
  // Each container empties once. Overlapping low-poly discs form a pool and drops.
  const shapes=[[0,0,.44,.29],[.23,.12,.26,.16],[-.28,.14,.13,.1],[-.44,.25,.065,.05]];
  const mesh=new InstancedMesh(new CircleGeometry(1,12),new MeshBasicMaterial(),drinkCount*shapes.length);
  const pose=new Object3D(), tint=new Color();
  mesh.count=0;
  mesh.frustumCulled=false;
  scene.add(mesh);
  return {
    spill({x,z,drink}) {
      for(const [dx,dz,w,d] of shapes) {
        pose.position.set(x+dx,groundHeight(x+dx,z+dz,true)+.006,z+dz);
        pose.rotation.x=-Math.PI/2;
        pose.scale.set(w,d,1);
        pose.updateMatrix();
        mesh.setMatrixAt(mesh.count,pose.matrix);
        mesh.setColorAt(mesh.count++,tint.setHex(drink==="can"?0x8d9e42:0x643f32));
      }
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
    },
    clear(){mesh.count=0;},
  };
}
