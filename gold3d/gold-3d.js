import * as THREE from './three.module.min.js';

// One WebGL context serves all the small decorative scenes. Original SVGs
// remain available if WebGL is unavailable; the controls never depend on 3D.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const views = [];
let renderer;
try {
  renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true, powerPreference:'low-power'});
} catch (_) { /* Keep the original SVG artwork on unsupported devices. */ }

if (renderer) {
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  // Studio environment: soft boxes and strip lights give long, believable reflections.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x4a4036);
  const panels = [
    [-4,3,4,3,8,0xffffff,1.0], [4,2,2,2,7,0xfff3d6,1.0],
    [0,5,-2,7,3,0xffe7a0,1.0], [0,0,-5,2,8,0x2a2a2a,1.0],
    [0,-4,3,8,2,0x7a5a22,1.0], [-5,0,-1,1,9,0xffffff,1.0], [5,-1,-2,1,9,0xffd98a,1.0]
  ];
  for (const [x,y,z,w,h,color] of panels) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
    panel.position.set(x,y,z); panel.lookAt(0,0,0); studio.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio,0.04).texture;
  pmrem.dispose();
  studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});

  // Fine brushed-metal grain, generated once and shared by every material.
  function grain() {
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d');
    if(!g)return null;
    g.fillStyle='#808080';g.fillRect(0,0,128,128);
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let i=0;i<900;i++){
      const v=Math.round(110+rnd()*70);
      g.fillStyle='rgba('+v+','+v+','+v+',.35)';
      g.fillRect(rnd()*128,rnd()*128,6+rnd()*40,1);
    }
    const t=new THREE.CanvasTexture(c);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);
    return t;
  }
  const bump = grain();
  const phys = (color,metalness,roughness,extra={}) => new THREE.MeshPhysicalMaterial(Object.assign({
    color,metalness,roughness,envMap:environment,envMapIntensity:1.5,
    bumpMap:bump,bumpScale:bump?0.6:0,clearcoat:0.3,clearcoatRoughness:0.25
  },extra));
  const gold = phys(0xffcf1f,0.12,0.5,{clearcoat:0.12,envMapIntensity:0.55});
  const edge = phys(0xffe14d,0.12,0.42,{envMapIntensity:0.6});
  const darkGold = phys(0xe3a800,0.15,0.55,{clearcoat:0,envMapIntensity:0.5});
  const gearBody = phys(0x3b4756,0.7,0.38,{envMapIntensity:1.2});
  const gearEdge = phys(0x1c69d4,0.55,0.3,{envMapIntensity:1.2});
  const gearDark = phys(0x1b222b,0.8,0.4,{clearcoat:0,envMapIntensity:1});
  const steel = phys(0x4a525c,0.85,0.3,{clearcoat:0.1,envMapIntensity:1.3});
  const black = phys(0x16130e,0.6,0.5,{clearcoat:0,bumpMap:null});

  const cylinder = new THREE.CylinderGeometry(0.35,0.35,0.5,48);
  const skirt = new THREE.CylinderGeometry(0.34,0.34,0.3,48,1,true);
  const ringGroove = new THREE.CylinderGeometry(0.343,0.343,0.022,48);
  const ringLand = new THREE.TorusGeometry(0.351,0.012,8,48);
  const crownGeometry = new THREE.CylinderGeometry(0.31,0.35,0.05,48);
  const crownDish = new THREE.CylinderGeometry(0.2,0.24,0.03,32);
  const rodWeb = new THREE.BoxGeometry(0.05,0.72,0.1);
  const rodFlange = new THREE.BoxGeometry(0.11,0.72,0.025);
  const bigEnd = new THREE.TorusGeometry(0.15,0.065,14,36);
  const smallEnd = new THREE.TorusGeometry(0.075,0.04,10,24);
  const bolt = new THREE.CylinderGeometry(0.022,0.022,0.22,10);
  const wristPin = new THREE.CylinderGeometry(0.07,0.07,0.68,24);
  const shafts = new Map();

  function mesh(geometry,material,parent,x=0,y=0,z=0) {
    const m = new THREE.Mesh(geometry,material); m.position.set(x,y,z); parent.add(m); return m;
  }
  function piston() {
    const p = new THREE.Group();
    mesh(cylinder,gold,p,0,0.5);
    mesh(skirt,darkGold,p,0,0.2);
    for (const y of [0.64,0.58,0.52]) {
      mesh(ringGroove,black,p,0,y);
      const r=mesh(ringLand,edge,p,0,y+0.012); r.rotation.x=Math.PI/2;
    }
    const crown=mesh(crownGeometry,edge,p,0,0.77);
    mesh(crownDish,darkGold,p,0,0.795);
    mesh(wristPin,steel,p,0,0.36).rotation.z=Math.PI/2;
    mesh(rodWeb,gold,p,0,-0.12);
    mesh(rodFlange,edge,p,0,-0.12,0.037);
    mesh(rodFlange,edge,p,0,-0.12,-0.037);
    mesh(smallEnd,gold,p,0,0.3).rotation.y=Math.PI/2;
    const big=mesh(bigEnd,gold,p,0,-0.58);
    for (const x of [-0.17,0.17]) { const b=mesh(bolt,steel,p,x,-0.58); b.rotation.x=Math.PI/2; }
    p.userData.crown=crown;
    return p;
  }
  function gear(radius,teeth) {
    const shape=new THREE.Shape();
    // Four points per tooth form a trapezoid with chamfered root and tip.
    const profile=[0.82,0.97,0.97,0.82];
    for(let i=0;i<teeth*4;i++) {
      const angle=(i/(teeth*4))*Math.PI*2;
      const r=radius*profile[i%4];
      const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
      if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
    }
    shape.closePath();
    const hole=new THREE.Path();hole.absarc(0,0,radius*0.2,0,Math.PI*2,true);shape.holes.push(hole);
    for(let i=0;i<5;i++) {
      const a=i/5*Math.PI*2;
      const h=new THREE.Path();h.absarc(Math.cos(a)*radius*.54,Math.sin(a)*radius*.54,radius*.12,0,Math.PI*2,true);shape.holes.push(h);
    }
    const g=new THREE.Group();
    const depth=radius*.34;
    const body=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:radius*.03,bevelThickness:radius*.03,curveSegments:28});
    mesh(body,gearBody,g,0,0,-depth/2);
    const z=depth/2+radius*.03;
    // Raised rim and hub on both faces, plus a bolt head, for readable depth.
    for (const s of [1,-1]) {
      const rim=mesh(new THREE.TorusGeometry(radius*.76,radius*.022,10,64),gearEdge,g,0,0,s*z);
      const hub=mesh(new THREE.CylinderGeometry(radius*.3,radius*.33,radius*.06,40),gearEdge,g,0,0,s*(z+radius*.01));
      hub.rotation.x=Math.PI/2;
    }
    const axle=mesh(new THREE.CylinderGeometry(radius*.12,radius*.12,depth+radius*.5,24),steel,g);
    axle.rotation.x=Math.PI/2;
    const nut=mesh(new THREE.CylinderGeometry(radius*.16,radius*.16,radius*.06,6),gearDark,g,0,0,z+radius*.1);
    nut.rotation.x=Math.PI/2;
    return g;
  }
  function setup(svg,kind) {
    const host=document.createElement('span');host.className=kind==='engine'?'engine-sculpture':'gold-sculpture '+(svg.classList.contains('mechanism')?'mechanism':'detail-icon');
    host.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');canvas.className='gold-canvas';host.append(canvas);
    svg.before(host);
    const ctx=canvas.getContext('2d');
    if(!ctx){host.remove();return;}
    const scene=new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff1d2,0x4a3512,1.1));
    const key=new THREE.DirectionalLight(0xfff0cf,3.4);key.position.set(-3,5,6);scene.add(key);
    const fill=new THREE.DirectionalLight(0xdfe8ff,1.2);fill.position.set(4,1,-2);scene.add(fill);
    const rim=new THREE.DirectionalLight(0xffd27a,2.2);rim.position.set(2,-3,-5);scene.add(rim);
    const camera=new THREE.PerspectiveCamera(32,1,0.1,100);
    const root=new THREE.Group();scene.add(root);
    const view={svg,host,canvas,ctx,scene,camera,root,key,kind,parts:[],code:'',visible:true,dirty:true};
    if(kind==='gears') {
      const big=gear(1,14),small=gear(2/3,9);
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
    if(!shafts.has(n))shafts.set(n,new THREE.CylinderGeometry(.065,.065,width+.25,28));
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
      const height=v.kind==='engine'?Math.max(2.65,(v.modelWidth+1.6)/v.camera.aspect):v.kind==='piston'?2.3:2.9;
      const distance=height/(2*Math.tan(THREE.MathUtils.degToRad(16)));
      v.camera.position.set(0,0,distance);v.camera.lookAt(0,0,0);v.camera.updateProjectionMatrix();
      // A slow light sweep makes highlights glide across the metal.
      v.key.position.set(-3+Math.sin(t*.6)*2.2,5,6);
      if(v.kind==='gears'){v.parts[0].rotation.z=t*.42;v.parts[1].rotation.z=-t*.63+.2;}
      else v.parts.forEach((p,i)=>{
        // Crank-like motion: faster through mid-stroke, brief dwell at the ends.
        const a=t*4.5+(p.userData.phase||i);
        p.position.y=(p.userData.baseY||0)+(Math.sin(a)+0.12*Math.sin(2*a))*0.16;
      });
      renderer.setSize(w,h,false);renderer.render(v.scene,v.camera);
      v.ctx.clearRect(0,0,w,h);v.ctx.drawImage(renderer.domElement,0,0);
      v.svg.style.display='none';v.host.classList.add('rendered');v.dirty=false;
    }
  }
  requestAnimationFrame(frame);
}