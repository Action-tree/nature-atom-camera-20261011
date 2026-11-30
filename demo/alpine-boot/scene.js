import * as THREE from 'three';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(value)=>{
  const t=clamp(value,0,1);
  return t*t*(3-2*t);
};
const storyPhases=new Set(['STORY','COLD','ZIPPER','HANDS','MOUNTAIN','REPLAY']);
export const motionValue=(reducedMotion,value)=>reducedMotion?0:value;

function seeded(seed){
  let value=seed>>>0;
  return ()=>{
    value=(value*1664525+1013904223)>>>0;
    return value/4294967296;
  };
}

function softTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const context=canvas.getContext('2d');
  const gradient=context.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(238,242,236,.9)');
  gradient.addColorStop(.35,'rgba(191,215,218,.38)');
  gradient.addColorStop(1,'rgba(191,215,218,0)');
  context.fillStyle=gradient;
  context.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(canvas);
}

function fabricTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const context=canvas.getContext('2d');
  const random=seeded(121);
  context.fillStyle='#d8d2c8';
  context.fillRect(0,0,128,128);
  for(let i=0;i<1800;i++){
    const shade=Math.floor(150+random()*80);
    context.fillStyle=`rgba(${shade},${shade},${shade},${.04+random()*.08})`;
    context.fillRect(random()*128,random()*128,1,1);
  }
  context.strokeStyle='rgba(255,255,255,.1)';
  context.lineWidth=.5;
  for(let i=0;i<128;i+=4){
    context.beginPath();context.moveTo(i,0);context.lineTo(i,128);context.stroke();
    context.beginPath();context.moveTo(0,i);context.lineTo(128,i);context.stroke();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(4,4);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

export function createCarabiner(){
  const group=new THREE.Group();
  const curve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.42,-1.12,0),
    new THREE.Vector3(-.78,-.62,0),
    new THREE.Vector3(-.68,.48,0),
    new THREE.Vector3(-.26,1.08,0),
    new THREE.Vector3(.42,.92,0),
    new THREE.Vector3(.68,.34,0),
    new THREE.Vector3(.62,-.08,0)
  ]);
  const metal=new THREE.MeshPhysicalMaterial({
    color:0xd7e4e3,metalness:.48,roughness:.2,clearcoat:1,clearcoatRoughness:.14
  });
  const body=new THREE.Mesh(new THREE.TubeGeometry(curve,96,.13,14,false),metal);
  body.castShadow=true;
  group.add(body);

  const gateCurve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(.62,-.08,0),
    new THREE.Vector3(.42,-.28,0),
    new THREE.Vector3(.04,-.32,0),
    new THREE.Vector3(-.28,-.64,0)
  ]);
  const gate=new THREE.Mesh(
    new THREE.TubeGeometry(gateCurve,40,.095,12,false),
    new THREE.MeshPhysicalMaterial({color:0xe77745,metalness:.52,roughness:.29,clearcoat:.8})
  );
  gate.castShadow=true;
  group.add(gate);

  const sleeve=new THREE.Mesh(
    new THREE.CylinderGeometry(.16,.16,.34,16),
    new THREE.MeshStandardMaterial({color:0x17333a,metalness:.45,roughness:.38})
  );
  sleeve.position.set(.61,.02,0);
  sleeve.rotation.z=-.88;
  group.add(sleeve);

  const highlightCurve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.65,-.56,.1),
    new THREE.Vector3(-.56,.46,.1),
    new THREE.Vector3(-.18,1.02,.1)
  ]);
  const highlight=new THREE.Mesh(
    new THREE.TubeGeometry(highlightCurve,28,.018,6,false),
    new THREE.MeshBasicMaterial({color:0xeef2ec,transparent:true,opacity:.72})
  );
  group.add(highlight);

  group.userData.gate=gate;
  group.userData.sleeve=sleeve;
  return group;
}

export function createMountainLayer(color,z,scale,seed=0,opacity=.16){
  const random=seeded(seed+11);
  const shape=new THREE.Shape();
  shape.moveTo(-14,-5);
  let x=-14;
  shape.lineTo(x,-1.4);
  const peaks=[];
  while(x<14){
    const step=1.1+random()*1.4;
    x=Math.min(14,x+step);
    const peak=-.2+random()*1.7+(Math.sin(x*.7+seed)*.25);
    shape.lineTo(x,peak);
    peaks.push(new THREE.Vector3(x,peak,.02));
  }
  shape.lineTo(14,-5);
  shape.closePath();

  const group=new THREE.Group();
  const mesh=new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false})
  );
  group.add(mesh);

  const snow=new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(peaks),
    new THREE.LineBasicMaterial({color:0xdde9e6,transparent:true,opacity:.2})
  );
  group.add(snow);
  group.position.set(0,-.9,z);
  group.scale.setScalar(scale);
  group.userData.baseX=0;
  group.userData.baseScaleY=scale;
  group.userData.baseOpacity=opacity;
  group.userData.seed=seed;
  return group;
}

function panel(vertices,material){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex([0,1,2,0,2,3]);
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,material);
  mesh.material.side=THREE.DoubleSide;
  return mesh;
}

export function createTent(){
  const group=new THREE.Group();
  const fabricMap=fabricTexture();
  const fabric=new THREE.MeshStandardMaterial({color:0xc96741,map:fabricMap,bumpMap:fabricMap,bumpScale:.018,roughness:.96,metalness:0});
  const darkFabric=new THREE.MeshStandardMaterial({color:0x7b3e2c,map:fabricMap,bumpMap:fabricMap,bumpScale:.018,roughness:1});
  const seamMaterial=new THREE.LineBasicMaterial({color:0xf0cf73,transparent:true,opacity:.65});

  const left=panel([-2,-1.25,1.2,0,1.5,1.2,0,1.5,-2.6,-2,-1.25,-2.6],fabric);
  const right=panel([2,-1.25,1.2,2,-1.25,-2.6,0,1.5,-2.6,0,1.5,1.2],fabric);
  const backGeometry=new THREE.BufferGeometry();
  backGeometry.setAttribute('position',new THREE.Float32BufferAttribute([-2,-1.25,-2.6,2,-1.25,-2.6,0,1.5,-2.6],3));
  backGeometry.computeVertexNormals();
  const back=new THREE.Mesh(backGeometry,darkFabric);
  back.material.side=THREE.DoubleSide;
  group.add(left,right,back);

  const floor=new THREE.Mesh(
    new THREE.PlaneGeometry(4,3.8),
    new THREE.MeshStandardMaterial({color:0x203e48,roughness:1})
  );
  floor.rotation.x=-Math.PI/2;
  floor.position.set(0,-1.24,-.7);
  group.add(floor);

  const ridge=new THREE.Mesh(
    new THREE.CylinderGeometry(.035,.035,3.8,8),
    new THREE.MeshStandardMaterial({color:0xf0cf73,roughness:.55})
  );
  ridge.rotation.x=Math.PI/2;
  ridge.position.set(0,1.5,-.7);
  group.add(ridge);

  const doorPivot=new THREE.Group();
  doorPivot.position.set(-.88,-1.22,1.22);
  const door=new THREE.Mesh(new THREE.PlaneGeometry(1.76,2.62),fabric);
  door.position.set(.88,1.31,0);
  doorPivot.add(door);
  const zipper=new THREE.Mesh(
    new THREE.BoxGeometry(.045,2.55,.035),
    new THREE.MeshStandardMaterial({color:0xeef2ec,roughness:.45,metalness:.5})
  );
  zipper.position.set(1.7,1.31,.025);
  doorPivot.add(zipper);
  const pull=new THREE.Mesh(
    new THREE.TorusGeometry(.075,.018,6,12),
    new THREE.MeshStandardMaterial({color:0xe77745,metalness:.6,roughness:.3})
  );
  pull.position.set(1.7,.48,.06);
  doorPivot.add(pull);
  const teeth=new THREE.Group();
  for(let i=0;i<24;i++){
    const tooth=new THREE.Mesh(
      new THREE.BoxGeometry(.07,.025,.028),
      new THREE.MeshStandardMaterial({color:0xf0cf73,metalness:.45,roughness:.4})
    );
    tooth.position.set(1.7,.08+i*.1,.035);
    teeth.add(tooth);
  }
  doorPivot.add(teeth);
  group.add(doorPivot);

  const seamPoints=[
    new THREE.Vector3(-2,-1.25,1.22),new THREE.Vector3(0,1.5,1.22),
    new THREE.Vector3(2,-1.25,1.22),new THREE.Vector3(2,-1.25,-2.62),
    new THREE.Vector3(0,1.5,-2.62),new THREE.Vector3(-2,-1.25,-2.62),
    new THREE.Vector3(-2,-1.25,1.22)
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(seamPoints),seamMaterial));

  const sleepingBag=new THREE.Mesh(
    new THREE.CapsuleGeometry(.48,1.55,6,12),
    new THREE.MeshStandardMaterial({color:0x31555c,roughness:1})
  );
  sleepingBag.rotation.x=Math.PI/2;
  sleepingBag.position.set(-.25,-.82,-1.05);
  group.add(sleepingBag);

  const bagRim=new THREE.Mesh(
    new THREE.TorusGeometry(.39,.065,8,20),
    new THREE.MeshStandardMaterial({color:0xbfd7da,roughness:.85})
  );
  bagRim.position.set(-.25,-.55,-.22);
  bagRim.rotation.x=.18;
  group.add(bagRim);

  group.userData.door=doorPivot;
  group.userData.pull=pull;
  group.userData.sleepingBag=sleepingBag;
  group.scale.setScalar(.86);
  return group;
}

function createHands(){
  const group=new THREE.Group();
  const skin=new THREE.MeshStandardMaterial({color:0xe0ad8f,roughness:.9});
  const cuff=new THREE.MeshStandardMaterial({color:0xc96741,roughness:.95});
  const left=new THREE.Group();
  const right=new THREE.Group();
  for(const [hand,direction] of [[left,1],[right,-1]]){
    const palm=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),skin);
    palm.scale.set(1.25,.58,.62);
    hand.add(palm);
    for(let i=0;i<4;i++){
      const finger=new THREE.Mesh(new THREE.CapsuleGeometry(.055,.32,4,8),skin);
      finger.rotation.z=Math.PI/2+direction*(i-1.5)*.08;
      finger.position.set(direction*.34,.08+(i-1.5)*.09,.02);
      hand.add(finger);
    }
    const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.22,.28,.7,12),cuff);
    sleeve.rotation.z=Math.PI/2;
    sleeve.position.set(-direction*.63,0,0);
    hand.add(sleeve);
    const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.2,4,8),skin);
    thumb.rotation.z=-direction*.72;
    thumb.position.set(direction*.16,-.24,.08);
    hand.add(thumb);
    group.add(hand);
  }
  group.userData.left=left;
  group.userData.right=right;
  group.scale.setScalar(.95);
  return group;
}

function createWind(count){
  const random=seeded(83);
  const positions=new Float32Array(count*6);
  for(let i=0;i<count;i++){
    const y=(random()-.5)*5;
    const z=(random()-.5)*8;
    const x=(random()-.5)*10;
    const offset=i*6;
    positions[offset]=x;positions[offset+1]=y;positions[offset+2]=z;
    positions[offset+3]=x-.45-random()*.5;positions[offset+4]=y+.04;positions[offset+5]=z;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const material=new THREE.LineBasicMaterial({color:0xbfd7da,transparent:true,opacity:.28});
  return new THREE.LineSegments(geometry,material);
}

export function createScene(canvas,quality='high',reducedMotion=false){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:quality!=='low',alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x071317,0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality==='high'?2:1.25));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.22;

  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2(0x17333a,.028);
  const camera=new THREE.PerspectiveCamera(38,1,.1,90);
  camera.position.set(0,.1,8);

  scene.add(new THREE.HemisphereLight(0xbfd7da,0x071317,3.1));
  const key=new THREE.DirectionalLight(0xeef2ec,5.2);
  key.position.set(-3,5,6);
  scene.add(key);
  const rim=new THREE.PointLight(0xe77745,20,14);
  rim.position.set(3,-.5,3);
  scene.add(rim);
  const coldLight=new THREE.PointLight(0x9bc9d4,10,12);
  coldLight.position.set(-2,2,-1);
  scene.add(coldLight);

  const carabiner=createCarabiner();
  carabiner.position.set(0,.22,0);
  scene.add(carabiner);

  const mountains=new THREE.Group();
  const colors=[0x31525a,0x3f6469,0x55787b,0x6d8c8d,0x89a3a3,0xa9bfbd];
  for(let i=0;i<6;i++){
    mountains.add(createMountainLayer(colors[i],8+i*3,1+i*.2,i*1.9,.1-i*.012));
  }
  scene.add(mountains);

  const tent=createTent();
  tent.visible=false;
  scene.add(tent);

  const hands=createHands();
  hands.visible=false;
  hands.position.set(.2,-.05,6.8);
  scene.add(hands);

  const ground=new THREE.Mesh(
    new THREE.PlaneGeometry(60,60),
    new THREE.MeshStandardMaterial({color:0x9fb8b7,roughness:1,metalness:0})
  );
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-1.28;
  ground.visible=false;
  scene.add(ground);

  const count=reducedMotion?180:quality==='high'?650:320;
  const random=seeded(47);
  const dustPositions=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    dustPositions[i*3]=(random()-.5)*18;
    dustPositions[i*3+1]=(random()-.5)*10;
    dustPositions[i*3+2]=(random()-.5)*18;
  }
  const dustGeometry=new THREE.BufferGeometry();
  dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
  const dust=new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({color:0xbfd7da,size:.045,transparent:true,opacity:.4,depthWrite:false})
  );
  scene.add(dust);

  const breathCount=reducedMotion?28:90;
  const breathPositions=new Float32Array(breathCount*3);
  const breathSeeds=[];
  for(let i=0;i<breathCount;i++)breathSeeds.push(random());
  const breathGeometry=new THREE.BufferGeometry();
  breathGeometry.setAttribute('position',new THREE.BufferAttribute(breathPositions,3));
  const sprite=softTexture();
  const breath=new THREE.Points(
    breathGeometry,
    new THREE.PointsMaterial({
      color:0xeef2ec,size:.34,map:sprite,transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending
    })
  );
  breath.visible=false;
  scene.add(breath);

  const wind=createWind(reducedMotion?18:48);
  wind.visible=false;
  scene.add(wind);

  const lookTarget=new THREE.Vector3(0,0,0);
  const desiredCamera=new THREE.Vector3();
  const desiredLook=new THREE.Vector3();
  let reboundStarted=0;
  let previousPhase='';

  function resize(){
    const width=canvas.clientWidth||window.innerWidth;
    const height=canvas.clientHeight||window.innerHeight;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  }

  function updateStory(state,time,snap=false){
    const ms=state.storyTime||0;
    const isStory=storyPhases.has(state.phase);
    tent.visible=isStory&&ms<3900;
    ground.visible=isStory&&ms>2200;
    carabiner.visible=!isStory;
    mountains.visible=state.phase==='MOUNTAIN'||state.phase==='REPLAY';

    if(state.phase==='REPLAY'||state.phase==='MOUNTAIN'){
      const progress=state.phase==='REPLAY'?1:smooth((ms-5000)/2800);
      desiredCamera.set(mix(.2,0,progress),mix(.3,.65,progress),mix(6.4,3.2,progress));
      desiredLook.set(0,mix(.55,1.15,progress),mix(13,18,progress));
    }else if(state.phase==='HANDS'){
      const progress=smooth((ms-3200)/1800);
      desiredCamera.set(mix(.7,.2,progress),mix(.35,.5,progress),mix(.8,.1,progress));
      desiredLook.set(0,-.02,6.8);
    }else if(state.phase==='ZIPPER'){
      const progress=smooth((ms-1600)/1600);
      desiredCamera.set(mix(3.1,2.4,progress),mix(.9,1,progress),mix(10.5,12,progress));
      desiredLook.set(mix(0,.05,progress),mix(.12,.32,progress),mix(.7,2.4,progress));
    }else if(isStory){
      desiredCamera.set(-.12,-.18,-2.12);
      desiredLook.set(0,.12,1.05);
    }else{
      desiredCamera.set(0,.12,8);
      desiredLook.set(0,.15,0);
    }

    const cameraEase=reducedMotion?.22:.095;
    if(snap&&['COLD','ZIPPER','HANDS'].includes(state.phase)){
      camera.position.copy(desiredCamera);
      lookTarget.copy(desiredLook);
    }else{
      camera.position.lerp(desiredCamera,cameraEase);
      lookTarget.lerp(desiredLook,cameraEase);
    }
    camera.lookAt(lookTarget);

    const fogTarget=ms<1600?.068:ms<3200?.045:ms<5000?.032:.024;
    scene.fog.density=mix(scene.fog.density,fogTarget,.06);

    const doorOpen=state.zipperOpen?1:0;
    tent.userData.door.rotation.y=mix(tent.userData.door.rotation.y,-doorOpen*1.5,.34);
    tent.userData.pull.position.y=mix(tent.userData.pull.position.y,doorOpen?2.2:.48,.2);
    tent.userData.sleepingBag.scale.y=1+motionValue(reducedMotion,Math.sin(time*7)*.015);

    hands.visible=isStory&&ms>=3000&&ms<5200;
    const rub=reducedMotion?0:Math.sin(time*18)*.12;
    hands.userData.left.position.x=-.42-rub;
    hands.userData.right.position.x=.42+rub;
    hands.userData.left.rotation.z=-.12+rub*.5;
    hands.userData.right.rotation.z=.12-rub*.5;
    hands.position.y=-.05+motionValue(reducedMotion,Math.sin(time*2)*.025);

    wind.visible=isStory&&ms>=1600&&ms<3800;
    if(wind.visible){
      wind.position.x=motionValue(reducedMotion,((time*2.8)%5)-2.5);
      wind.material.opacity=.16+motionValue(reducedMotion,Math.sin(time*9)*.05);
    }

    breath.visible=isStory&&ms>=900;
    if(breath.visible){
      const positions=breathGeometry.attributes.position.array;
      const drift=reducedMotion?.1:Math.max(0,ms-900)/1000*.42;
      for(let i=0;i<breathCount;i++){
        const seed=breathSeeds[i];
        const age=(drift+seed*2.8)%2.8;
        positions[i*3]=-.35+Math.sin(seed*31+age*1.7)*age*.28+age*.22;
        positions[i*3+1]=.1+age*.32+Math.sin(seed*17)*.08;
        positions[i*3+2]=ms<3200?-.45+age*.42:3.9+age*.72;
      }
      breathGeometry.attributes.position.needsUpdate=true;
      breath.material.opacity=ms<1600?.13:state.phase==='MOUNTAIN'||state.phase==='REPLAY'?.13:.3;
    }

    const fold=state.phase==='MOUNTAIN'||state.phase==='REPLAY'?1:0;
    mountains.children.forEach((mountain,index)=>{
      const wave=reducedMotion?0:Math.sin(time*.32+index*.7)*.22;
      mountain.position.x=mountain.userData.baseX+wave+fold*Math.sin(index*1.4)*.42;
      mountain.rotation.y=fold*motionValue(reducedMotion,Math.sin(time*.18+index)*.045);
      mountain.scale.y=mix(mountain.scale.y,mountain.userData.baseScaleY*(fold?.55:1),.08);
      mountain.position.y=mix(mountain.position.y,-2.1+fold*index*.025,.08);
      mountain.children[0].material.opacity=mix(
        mountain.children[0].material.opacity,
        mountain.userData.baseOpacity*(fold?.72:1),
        .08
      );
      mountain.children[1].material.opacity=mix(mountain.children[1].material.opacity,fold?.055:.2,.08);
    });
  }

  function render(state,time){
    const seconds=time/1000;
    const phaseChanged=state.phase!==previousPhase;
    if(state.phase==='REBOUND'&&phaseChanged)reboundStarted=time;
    previousPhase=state.phase;

    if(!storyPhases.has(state.phase)){
      const idleSway=reducedMotion?0:Math.sin(seconds*.65)*.055;
      carabiner.rotation.y=idleSway;
      carabiner.rotation.z=reducedMotion?0:Math.sin(seconds*.85)*.018;
      if(state.phase==='PRESSED'){
        carabiner.scale.set(1.13,.82,1.08);
        carabiner.userData.gate.rotation.z=.14;
      }else if(state.phase==='REBOUND'){
        const elapsed=time-reboundStarted;
        const spring=reducedMotion?1:1+Math.sin(elapsed*.035)*Math.exp(-elapsed*.009)*.18;
        carabiner.scale.set(2-spring,spring,1+(spring-1)*.4);
        carabiner.userData.gate.rotation.z=mix(.14,0,clamp(elapsed/450,0,1));
      }else{
        carabiner.scale.lerp(new THREE.Vector3(1,1,1),.14);
        carabiner.userData.gate.rotation.z*=.86;
      }
    }

    updateStory(state,seconds,phaseChanged);
    dust.rotation.y=motionValue(reducedMotion,seconds*.012);
    dust.position.y=motionValue(reducedMotion,Math.sin(seconds*.2)*.12);
    rim.intensity=state.phase==='PRESSED'?28:20;
    renderer.render(scene,camera);
    canvas.dataset.ready='true';
  }

  resize();
  window.addEventListener('resize',resize,{passive:true});
  return {render,renderer,scene,camera,carabiner,mountains,particles:dust,tent,hands,resize};
}
