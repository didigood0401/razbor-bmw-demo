import * as THREE from './three.module.min.js';

// One WebGL context serves all the small decorative scenes. Original SVGs
// remain available if WebGL is unavailable; the controls never depend on 3D.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const views = [];
let renderer;
try {
  renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true});
} catch (_) { /* Keep the original SVG artwork on unsupported devices. */ }

if (renderer) {
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // A small photographic studio environment creates long metallic reflections.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x777777);
  for (const [x,y,z,w,h,color] of [
    [-4,3,4,3,8,0xffffff], [4,2,2,2,7,0xffffff],
    [0,5,-2,7,3,0xffefb5], [0,0,-5,2,8,0x353535]
  ]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
    panel.position.set(x,y,z); panel.lookAt(0,0,0); studio.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio,0.06).texture;
  pmrem.dispose();
  studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});

  const gold = new THREE.MeshStandardMaterial({color:0xffcb16, metalness:0.88, roughness:0.23, envMap:environment, envMapIntensity:1.55});
  const edge = new THREE.MeshStandardMaterial({color:0xffe184, metalness:0.9, roughness:0.18, envMap:environment, envMapIntensity:1.2});
  const darkGold = new THREE.MeshStandardMaterial({color:0x9b6507, metalness:0.82, roughness:0.31, envMap:environment});
  const steel = new THREE.MeshStandardMaterial({color:0x333941, metalness:0.7, roughness:0.35, envMap:environment});
  const cylinder = new THREE.CylinderGeometry(0.35,0.35,0.45,32);
  const ring = new THREE.TorusGeometry(0.351,0.018,8,32);
  const rod = new THREE.BoxGeometry(0.105,0.78,0.12);
  const endRing = new THREE.TorusGeometry(0.14,0.057,10,24);
  const crownGeometry = new THREE.CylinderGeometry(0.328,0.35,0.035,32);
  const rodHighlight = new THREE.BoxGeometry(0.035,0.58,0.018);
  const wristPin = new THREE.CylinderGeometry(0.065,0.065,0.72,16);
  const shafts = new Map();

  function mesh(geometry,material,parent,x=0,y=0,z=0) {
    const m = new THREE.Mesh(geometry,material); m.position.set(x,y,z); parent.add(m); return m;
  }
  function piston() {
    const p = new THREE.Group();
    mesh(cylinder,gold,p,0,0.5);
    for (const y of [0.61,0.53,0.45]) {
      const r=mesh(ring,darkGold,p,0,y); r.rotation.x=Math.PI/2;
    }
    const crown=mesh(crownGeometry,edge,p,0,0.742);
    mesh(rod,gold,p,0,-0.1);
    mesh(rodHighlight,edge,p,-0.026,-0.1,0.067);
    mesh(endRing,gold,p,0,-0.57);
    mesh(wristPin,darkGold,p,0,0.36).rotation.z=Math.PI/2;
    p.userData.crown=crown;
    return p;
  }
  function gear(radius,teeth) {
    const shape=new THREE.Shape();
    for(let i=0;i<teeth*4;i++) {
      const angle=i/(teeth*4)*Math.PI*2;
      const r=radius*([0.84,1,1,0.84][i%4]);
      const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
      if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
    }
    shape.closePath();
    const hole=new THREE.Path();hole.absarc(0,0,radius*0.24,0,Math.PI*2,true);shape.holes.push(hole);
    for(let i=0;i<5;i++) {
      const a=i/5*Math.PI*2;
      const h=new THREE.Path();h.absarc(Math.cos(a)*radius*.53,Math.sin(a)*radius*.53,radius*.115,0,Math.PI*2,true);shape.holes.push(h);
    }
    const g=new THREE.Group();
    const body=new THREE.ExtrudeGeometry(shape,{depth:radius*.38,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:radius*.035,bevelThickness:radius*.035,curveSegments:20});
    mesh(body,gold,g,0,0,-radius*.19);
    mesh(new THREE.TorusGeometry(radius*.27,radius*.035,8,40),edge,g,0,0,radius*.23);
    return g;
  }
  function setup(svg,kind) {
    const host=document.createElement('span');host.className=kind==='engine'?'engine-sculpture':'gold-sculpture '+(svg.classList.contains('mechanism')?'mechanism':'detail-icon');
    host.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');canvas.className='gold-canvas';host.append(canvas);
    if(kind==='engine') {const stripe=document.createElement('span');stripe.className='gold-bmw-stripe';host.append(stripe);}
    svg.before(host);
    const ctx=canvas.getContext('2d');
    if(!ctx){host.remove();return;}
    const scene=new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff6df,0x59421b,1.3));
    const key=new THREE.DirectionalLight(0xfff5dc,3.8);key.position.set(-3,5,6);scene.add(key);
    const fill=new THREE.DirectionalLight(0xffffff,1.7);fill.position.set(4,1,-2);scene.add(fill);
    const camera=new THREE.PerspectiveCamera(32,1,0.1,100);
    const root=new THREE.Group();scene.add(root);
    const view={svg,host,canvas,ctx,scene,camera,root,kind,parts:[],code:'',visible:true,dirty:true};
    if(kind==='gears') {
      const big=gear(1,12),small=gear(2/3,8);
      big.position.set(-0.54,0.3,0);small.position.set(0.85,-0.43,0);
      root.add(big,small);root.rotation.set(.34,-.55,0);view.parts=[big,small];
    } else if(kind==='piston') {const p=piston();root.add(p);root.rotation.set(.12,-.42,-.22);view.parts=[p];}
    views.push(view);
    return view;
  }
  const svg=document.querySelector('#esvg');
  if(svg)setup(svg,'engine');
  document.querySelectorAll('svg.mechanism').forEach(svg=>setup(svg,'gears'));
  document.querySelectorAll('.service-mechanic svg').forEach(svg=>setup(svg,svg.classList.contains('icon-piston')?'piston':'gears'));

  function engine(view) {
    const codes=document.querySelector('#codes');
    const code=codes?.dataset.selected||'N20';
    if(code===view.code)return;
    view.code=code; view.dirty=true;
    const n=document.querySelectorAll('#esvg .pist').length||4;
    view.root.clear();view.parts=[];
    for(let i=0;i<n;i++) {
      const p=piston();
      if(n<=6)p.position.set((i-(n-1)/2)*.94,0,0);
      else {const bank=i<n/2?-1:1,idx=i%(n/2);p.position.set((idx-(n/2-1)/2)*.78+bank*(n/2*.78/2+.14),.04,0);p.rotation.z=bank*-.14;}
      p.userData.baseY=p.position.y;p.userData.phase=(i*2.399963);
      view.root.add(p);view.parts.push(p);
    }
    const width=n<=6?n*.94:n*.78+.28;
    if(!shafts.has(n))shafts.set(n,new THREE.CylinderGeometry(.065,.065,width+.25,20));
    mesh(shafts.get(n),steel,view.root,0,-.8).rotation.z=Math.PI/2;
    view.modelWidth=width;
    view.root.rotation.set(.18,-.09,0);
    view.host.dataset.engine=code;view.host.dataset.pistons=n;
  }
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{const v=views.find(v=>v.host===e.target);if(v){v.visible=e.isIntersecting;v.dirty=true;}}),{rootMargin:'60px'});
  views.forEach(v=>observer.observe(v.host));
  const resize=new ResizeObserver(entries=>entries.forEach(e=>{const v=views.find(v=>v.host===e.target);if(v)v.dirty=true;}));
  views.forEach(v=>resize.observe(v.host));
  motion.addEventListener('change',()=>views.forEach(v=>v.dirty=true));
  document.addEventListener('visibilitychange',()=>views.forEach(v=>v.dirty=true));
  let contextLost=false;
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();contextLost=true;views.forEach(v=>{v.host.hidden=true;v.svg.style.display='';});});
  let last=0;
  function frame(now) {
    requestAnimationFrame(frame);
    if(document.hidden||contextLost||now-last<33)return;
    last=now;const t=motion.matches?0.65:now/1000;
    for(const v of views) {
      if(v.kind==='engine')engine(v);
      if(!v.visible||(motion.matches&&!v.dirty))continue;
      const rect=v.host.getBoundingClientRect();if(rect.width<1||rect.height<1)continue;
      const pixelRatio=Math.min(devicePixelRatio||1,2);
      const w=Math.round(rect.width*pixelRatio),h=Math.round(rect.height*pixelRatio);
      if(v.canvas.width!==w||v.canvas.height!==h){v.canvas.width=w;v.canvas.height=h;}
      v.camera.aspect=w/h;
      const height=v.kind==='engine'?Math.max(2.65,(v.modelWidth+1.6)/v.camera.aspect):v.kind==='piston'?2.15:2.9;
      const distance=height/(2*Math.tan(THREE.MathUtils.degToRad(16)));
      v.camera.position.set(0,0,distance);v.camera.lookAt(0,0,0);v.camera.updateProjectionMatrix();
      if(v.kind==='gears'){v.parts[0].rotation.z=t*.42;v.parts[1].rotation.z=-t*.63+.2;}
      else v.parts.forEach((p,i)=>{p.position.y=(p.userData.baseY||0)+Math.sin(t*4.5+(p.userData.phase||i))*0.17;});
      renderer.setSize(w,h,false);renderer.render(v.scene,v.camera);
      v.ctx.clearRect(0,0,w,h);v.ctx.drawImage(renderer.domElement,0,0);
      v.svg.style.display='none';v.host.classList.add('rendered');v.dirty=false;
    }
  }
  requestAnimationFrame(frame);
}
