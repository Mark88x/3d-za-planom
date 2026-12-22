// Район у 3D: вид із вікна й вигляд збоку. Контури й висоти — OpenStreetMap, тіні — від сонця за датою й часом.
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {pin} from './geo.js';
const R=Math.PI/180,C=h=>new T.Color(h),ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function ramp(L,x){let i=0;while(i<L.length-2&&x>L[i+1][0])i++;const a=L[i],b=L[i+1],t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));return C(a[1]).lerp(C(b[1]),t)}
const TOP=[[-14,'#050a18'],[-7,'#152349'],[-1,'#35568c'],[6,'#4a86c4'],[25,'#3f86d0']],HOR=[[-14,'#0c142b'],[-7,'#3a3f68'],[-2,'#c9766a'],[2,'#f2a878'],[9,'#e6d6c2'],[25,'#cfe3f0']];
const rnd=s=>{let a=s*4294967296>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export class View{
  constructor(cv){
    this.cv=cv;this.mode='win';this.yaw=0;this.pit=-4;const small=this.small=innerWidth<760;
    const r=this.r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,small?1.5:1.75));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.toneMapping=T.AgXToneMapping;
    const s=this.s=new T.Scene();s.fog=new T.Fog('#cfe3f0',350,1900);this.cam=new T.PerspectiveCamera(58,2,.15,6000);
    this.hemi=new T.HemisphereLight('#cfe3f5','#8b8f78',1.2);s.add(this.hemi);const L=this.L=new T.DirectionalLight('#fff',3);L.castShadow=true;L.shadow.mapSize.setScalar(small?2048:4096);const c=L.shadow.camera;c.left=c.bottom=-330;c.right=c.top=330;c.near=10;c.far=1700;c.updateProjectionMatrix();L.shadow.normalBias=.9;L.shadow.bias=-.0004;s.add(L,L.target);
    this.sky=new T.Mesh(new T.SphereGeometry(4500,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{t:{value:C('#fff')},h:{value:C('#fff')},d:{value:new T.Vector3()},g:{value:0},n:{value:0},sc:{value:C('#fff')}},
      vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);}',
      fragmentShader:`varying vec3 v;uniform vec3 t,h,d,sc;uniform float g,n;float H(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      void main(){vec3 q=normalize(v);float y=max(q.y,0.);vec3 c=mix(h,t,pow(smoothstep(0.,.62,y),.62));float a=max(dot(q,d),0.);c+=sc*(pow(a,900.)*3.+pow(a,60.)*.32+pow(a,7.)*.16)*g*smoothstep(-.05,.02,q.y);
      vec3 f=floor(q*170.);float z=H(f);c+=n*step(.9975,z)*smoothstep(.02,.25,q.y)*.75*(1.-smoothstep(.1,.5,length(fract(q*170.)-.5)));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`}));this.sky.renderOrder=-30;this.sky.frustumCulled=false;s.add(this.sky);
    this.U={nt:{value:0},sk:{value:C('#9fc0dc')}};this.world=new T.Group();s.add(this.world);this.room();
    this.tag=new T.Mesh(new T.BoxGeometry(7.4,2.8,.5),new T.MeshBasicMaterial({color:'#ffb703',toneMapped:false}));s.add(this.tag);
    this.o=new OrbitControls(this.cam,cv);Object.assign(this.o,{enabled:false,enablePan:false,minDistance:40,maxDistance:420,maxPolarAngle:1.5,enableDamping:false,enableZoom:false});this.o.addEventListener('change',()=>this.ask());
    let g=null;cv.addEventListener('pointerdown',e=>{if(this.mode!='win')return;g=[e.clientX,e.clientY,this.yaw,this.pit];cv.setPointerCapture(e.pointerId)});
    cv.addEventListener('pointermove',e=>{if(!g)return;const k=58/cv.clientHeight;this.look(g[2]-(e.clientX-g[0])*k,g[3]+(e.clientY-g[1])*k)});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>g=null);
    cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,4],ArrowDown:[0,-4]}[e.key];if(k&&this.mode=='win'){e.preventDefault();this.look(this.yaw+k[0],this.pit+k[1])}});
    new ResizeObserver(()=>this.size()).observe(cv.parentNode);this.size();
  }
  size(){const p=this.cv.parentNode,w=p.clientWidth,h=p.clientHeight;if(!w||!h)return;this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.fov=w<h*1.2?66:56;this.cam.updateProjectionMatrix();this.ask()}
  look(y,p){this.yaw=Math.max(-62,Math.min(62,y));this.pit=Math.max(-38,Math.min(34,p));this.aim();this.ask()}
  room(){                                                               // віконна рама зсередини, розміри з плану: 2,70 × 2,33 м
    const g=this.in=new T.Group(),B=c=>new T.MeshBasicMaterial({color:c,toneMapped:false,fog:false}),w=this.mw=B('#ddd'),rv=this.mr=B('#fff'),fr=this.mf=B('#333'),fl=this.mp=B('#a98');
    const sh=new T.Shape([[-7,0],[7,0],[7,2.7],[-7,2.7]].map(p=>new T.Vector2(...p)));sh.holes.push(new T.Path([[-1.35,.05],[-1.35,2.38],[1.35,2.38],[1.35,.05]].map(p=>new T.Vector2(...p))));
    const W=new T.Mesh(new T.ShapeGeometry(sh),w);W.position.z=.3;g.add(W);const bx=(x,y,z,a,b,c,m)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);g.add(o)};
    bx(-1.36,1.2,.15,.02,2.36,.31,rv);bx(1.36,1.2,.15,.02,2.36,.31,rv);bx(0,2.39,.15,2.74,.02,.31,rv);bx(0,.03,.15,2.74,.04,.34,rv);
    for(const x of[-1.32,.42,1.32])bx(x,1.21,0,x==.42?.09:.06,2.33,.07,fr);bx(0,2.35,0,2.7,.06,.07,fr);bx(0,.08,0,2.7,.07,.07,fr);
    bx(0,-.01,3,14,.02,5.6,fl);bx(0,2.71,3,14,.02,5.6,rv);
    const cm=this.mc=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,fog:false});for(const d of[-1,1]){const q=new T.PlaneGeometry(.78,2.62,64,1),v=q.attributes.position,c=[];for(let i=0;i<v.count;i++){const x=v.getX(i),k=Math.sin(x*62+d)*.6+Math.sin(x*29)*.4;v.setZ(i,.42+k*.045);const l=.52+.48*(k*.5+.5);c.push(l,l,l)}q.setAttribute('color',new T.Float32BufferAttribute(c,3));const o=new T.Mesh(q,cm);o.position.set(d*1.62,1.33,0);g.add(o)}
    bx(0,2.655,.42,4.3,.05,.05,fr);this.s.add(g);
  }
  build(G){                                                             // геометрія району навколо квартири
    for(const o of[...this.world.children]){o.geometry.dispose();o.dispose&&o.dispose();this.world.remove(o)}
    const flat=(k,col,y,ord)=>{const P=[],I=[];let n=0;return{add(rings){const c=rings[0].map(p=>new T.Vector2(...p)),h=rings.slice(1).map(r=>r.map(p=>new T.Vector2(...p)));let f;try{f=T.ShapeUtils.triangulateShape(c,h)}catch(e){return}for(const p of[c,...h].flat()){P.push(p.x,y,-p.y)}for(const t of f)I.push(n+t[0],n+t[2],n+t[1]);n+=c.length+h.reduce((s,r)=>s+r.length,0)},
      strip(l,w){const m=l.length;if(m<2)return;for(let i=0;i<m;i++){const a=l[Math.max(0,i-1)],b=l[Math.min(m-1,i+1)];let x=b[0]-a[0],z=b[1]-a[1];const L=Math.hypot(x,z)||1;x/=L;z/=L;P.push(l[i][0]-z*w/2,y,-(l[i][1]+x*w/2),l[i][0]+z*w/2,y,-(l[i][1]-x*w/2));if(i<m-1){const q=n+i*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}}n+=m*2},
      end:()=>{if(!I.length)return;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;if((P[b+2]-P[a+2])*(P[c]-P[a])-(P[b]-P[a])*(P[c+2]-P[a+2])<0){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.setAttribute('normal',new T.Float32BufferAttribute(P.map((_,i)=>i%3==1?1:0),3));const m=new T.Mesh(g,new T.MeshLambertMaterial({color:col,depthWrite:false,depthTest:false,side:T.DoubleSide}));m.receiveShadow=true;m.renderOrder=ord;m.frustumCulled=false;this.world.add(m)}}};
    const gd=flat('g','#93948b',0,-20);gd.add([[[-4000,-4000],[4000,-4000],[4000,4000],[-4000,4000]]]);gd.end();
    const LY={field:flat('','#a3a274',0,-19),grass:flat('','#7f8b60',0,-18),wood:flat('','#5f6b48',0,-17),pitch:flat('','#7a9670',0,-16),water:flat('','#5d86a3',0,-15)};for(const a of G.areas)LY[a.k].add(a.r);Object.values(LY).forEach(l=>l.end());
    const side=flat('','#b1afa8',0,-12),road=flat('','#5d5f63',0,-11),path=flat('','#b9ae98',0,-13);for(const q of G.roads){if(q.c=='path'||q.c=='track')path.strip(q.l,q.w);else{if(q.w>5&&q.w<14)side.strip(q.l,q.w+4.4);road.strip(q.l,q.w)}}path.end();side.end();road.end();
    // м'яке затемнення землі біля стін
    {const P=[],I=[];let n=0;for(const w of[9,4])for(const b of G.B){if(Math.hypot(b.bb[0],b.bb[1])>900)continue;const r=b.r[0];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<2)continue;const x=(q[0]-p[0])/L*w/2,z=(q[1]-p[1])/L*w/2;P.push(p[0]-z,0,-(p[1]+x),p[0]+z,0,-(p[1]-x),q[0]-z,0,-(q[1]+x),q[0]+z,0,-(q[1]-x));I.push(n,n+1,n+2,n+1,n+3,n+2);n+=4}}
      if(n){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#d2d3d8',toneMapped:false,fog:false,side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.MultiplyBlending,premultipliedAlpha:true}));m.renderOrder=-10.5;m.frustumCulled=false;this.world.add(m)}}
    // будинки
    const P=[],Nn=[],U=[],K=[],I=[];let n=0;const PAL=['#d8cdb8','#cbbfa9','#e2ddd2','#c9b7a0','#b98a6c','#bfc3c4','#d6c39a','#c7ccc6','#a9785c','#e6e0d0'].map(C),RF=['#6b6660','#8a4f3a','#7d7f82','#5d5f60'].map(C);
    for(const b of G.B){const near=Math.hypot(b.bb[0],b.bb[1])<2200;if(!near)continue;const c=PAL[Math.floor(b.s*PAL.length)],rf=RF[b.h<12?Math.floor(b.s*37%4):Math.floor(b.s*37%2)*2];
      b.r.forEach((r,ri)=>{let ar=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];ar+=p[0]*q[1]-q[0]*p[1]}const l=(ar>0)==(ri==0)?r:[...r].reverse();
        for(let i=0;i<l.length;i++){const p=l[i],q=l[(i+1)%l.length],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);if(L<.05)continue;const nx=dy/L,ny=-dx/L,k=L<3?0:Math.max(1,Math.round(L/3.1));
          for(const[e,u,h]of[[p,0,b.m],[q,k,b.m],[q,k,b.h],[p,0,b.h]]){P.push(e[0],h,-e[1]);Nn.push(nx,0,-ny);U.push(u,h,b.h,b.s);K.push(c.r,c.g,c.b)}I.push(n,n+1,n+2,n,n+2,n+3);n+=4}});
      const v=b.r.map(r=>r.map(p=>new T.Vector2(...p)));let f;try{f=T.ShapeUtils.triangulateShape(v[0],v.slice(1))}catch(e){continue}const all=v.flat();for(const p of all){P.push(p.x,b.h,-p.y);Nn.push(0,1,0);U.push(0,0,-1,b.s);K.push(rf.r,rf.g,rf.b)}
      for(const t of f){const[a,q,e]=t.map(i=>all[i]);const cw=(q.x-a.x)*(e.y-a.y)-(q.y-a.y)*(e.x-a.x)>0;I.push(n+t[0],n+t[cw?1:2],n+t[cw?2:1])}n+=all.length}
    if(n){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setAttribute('aw',new T.Float32BufferAttribute(U,4));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);
      const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.92}),u=this.U;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uNt:u.nt,uSk:u.sk});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aw;varying vec4 vw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvw=aw;');
        s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vw;uniform float uNt;uniform vec3 uSk;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}float bx(float x,float a,float b){float w=fwidth(x)*.75+.004;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}float wW=0.;vec2 wI;`)
        .replace('#include <color_fragment>',`#include <color_fragment>
if(vw.z>0.){float fl=max(1.,floor(vw.z/3.+.35)),y=vw.y/vw.z*fl,fy=fract(y);wI=vec2(floor(vw.x),floor(y));float t=fract(vw.w*7.);float far=1.-smoothstep(.25,.7,max(fwidth(vw.x),fwidth(y)));
float bal=step(.55,t)*step(mod(wI.x+floor(vw.w*9.),4.),.5);float a=mix(.24,.10,bal),b=1.-a;wW=bx(fract(vw.x),a,b)*bx(fy,mix(.30,.12,bal),.84);wW=mix(.30,wW,far);
float band=bx(fy,.0,.05)*far;diffuseColor.rgb*=1.-.16*band;diffuseColor.rgb*=.93+.12*h2(vec2(vw.w,1.));diffuseColor.rgb*=mix(.80,1.,smoothstep(0.,3.,vw.y));
vec3 gl=mix(vec3(.07,.09,.11),uSk*.42,.35+.4*h2(wI+vw.w));float fr=(1.-bx(fract(vw.x),a+.03,b-.03)*bx(fy,mix(.34,.15,bal),.80))*wW*far;diffuseColor.rgb=mix(diffuseColor.rgb,gl,wW);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82),fr*.8);}`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(vw.z>0.){float q=h2(wI+floor(vw.w*917.));totalEmissiveRadiance+=wW*step(.60,q)*uNt*mix(vec3(1.,.62,.28),vec3(1.,.86,.62),fract(q*9.))*(.45+.75*fract(q*31.));}`)};
      const M=new T.Mesh(g,m);M.castShadow=M.receiveShadow=true;m.shadowSide=T.DoubleSide;this.world.add(M)}
    this.plants(G);this.lamps(G);this.dirty=true;
  }
  plants(G){                                                            // дерева вздовж вулиць і в парках, припарковані машини
    const q=rnd(.37),tr=[],ca=[],lim=this.small?1300:2600;const ok=(x,y)=>!G.inside(x,y)&&!G.inside(x+2.4,y)&&!G.inside(x-2.4,y)&&!G.inside(x,y+2.4)&&!G.inside(x,y-2.4);
    for(const r of G.roads){if(!['minor','tertiary','secondary','service','primary'].includes(r.c))continue;for(let i=1;i<r.l.length;i++){const a=r.l[i-1],b=r.l[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;if(Math.min(Math.hypot(...a),Math.hypot(...b))>650)continue;
      for(let t=q()*9;t<L;t+=7+q()*6){const s=q()<.5?-1:1,z=s*(r.w/2+3.6+q()*2),x=a[0]+ux*t-uy*z,y=a[1]+uy*t+ux*z;if(q()<.34&&Math.hypot(x,y)>7&&ok(x,y))tr.push([x,y,5+q()*6]);
        const c=s*(r.w/2-1);if(r.c!='primary'&&r.c!='secondary'&&q()<.3&&ca.length<900){const X=a[0]+ux*t+uy*c,Y=a[1]+uy*t-ux*c;if(Math.hypot(X,Y)>6&&ok(X,Y))ca.push([X,Y,Math.atan2(uy,ux)])}}}}
    for(const a of G.areas){if(a.k!='wood'&&a.k!='grass')continue;const r=a.r[0],X=r.map(p=>p[0]),Y=r.map(p=>p[1]),x0=Math.max(-800,Math.min(...X)),x1=Math.min(800,Math.max(...X)),y0=Math.max(-800,Math.min(...Y)),y1=Math.min(800,Math.max(...Y));if(x1<=x0||y1<=y0)continue;
      const n=Math.min(900,(x1-x0)*(y1-y0)/(a.k=='wood'?55:260));for(let i=0;i<n;i++){const x=x0+q()*(x1-x0),y=y0+q()*(y1-y0);if(Math.hypot(x,y)>9&&pin(r,x,y)&&ok(x,y))tr.push([x,y,(a.k=='wood'?8:5)+q()*8])}}
    tr.sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1]));tr.length=Math.min(tr.length,lim);
    const cr=this.crownGeo??=(()=>{const P=[],Nn=[],V=[],K=[],I=[],e=rnd(.13);for(let i=0;i<34;i++){const t=e()*6.283,z=e()*2-1,r=.45+.42*Math.cbrt(e()),k=Math.sqrt(1-z*z),c=new T.Vector3(k*Math.cos(t)*r,z*r,k*Math.sin(t)*r),n=c.clone().normalize(),u=new T.Vector3(e()-.5,e()-.5,e()-.5).cross(n).normalize(),v=n.clone().cross(u).normalize(),h=.36+e()*.2,l=.50+.42*(c.y*.5+.5)+.14*e(),o=P.length/3;
      for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(c.x+(u.x*x+v.x*y)*h,c.y+(u.y*x+v.y*y)*h,c.z+(u.z*x+v.z*y)*h);const m=new T.Vector3(c.x+u.x*x*h,c.y+.35,c.z+u.z*x*h).normalize();Nn.push(m.x,m.y,m.z);V.push((x+1)/2,(y+1)/2);K.push(l,l,l)}I.push(o,o+1,o+2,o,o+2,o+3)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);return g})().clone();
    this.leafTex??=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const k=c.getContext('2d'),e=rnd(.57);for(let i=0;i<620;i++){const r=Math.pow(e(),.62)*112,t=e()*6.283,l=175+e()*80|0;k.fillStyle=`rgb(${l},${l},${l*.94|0})`;k.beginPath();k.ellipse(128+r*Math.cos(t),128+r*Math.sin(t),3.5+e()*6,2.4+e()*3.4,e()*3.14,0,6.3);k.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t})();
    const mk=(g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;this.world.add(o);return o},O=new T.Object3D();
    if(tr.length){this.leaf=new T.MeshLambertMaterial({color:'#fff',vertexColors:true,map:this.leafTex,alphaTest:.42,side:T.DoubleSide});this.leaf.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};const A=mk(cr,this.leaf,tr.length),B=mk(new T.CylinderGeometry(.1,.17,1,6),new T.MeshLambertMaterial({color:'#5b4a3a'}),tr.length);this.crown=A;this.ct=[];
      tr.forEach(([x,y,h],i)=>{const w=h*(.27+q()*.12);O.position.set(x,h*.62,-y);O.rotation.set(0,q()*6.3,0);O.scale.set(w,h*.40,w);O.updateMatrix();A.setMatrixAt(i,O.matrix);this.ct.push(q());O.position.set(x,h*.2,-y);O.scale.set(1,h*.42,1);O.updateMatrix();B.setMatrixAt(i,O.matrix)});this.season(this.month||6)}
    if(ca.length){const b=new T.BoxGeometry(4.3,.75,1.75);b.translate(0,.62,0);const t=new T.BoxGeometry(2.3,.6,1.5);t.translate(-.2,1.25,0);const A=mk(b,new T.MeshStandardMaterial({roughness:.35,metalness:.2}),ca.length),B=mk(t,new T.MeshStandardMaterial({color:'#20262b',roughness:.2}),ca.length),cc=['#e8e8e6','#2b2d30','#8b9096','#9c2b25','#2c4a73','#c9ccce','#54585c'];
      ca.forEach(([x,y,a],i)=>{O.position.set(x,0,-y);O.rotation.set(0,a,0);O.scale.setScalar(1);O.updateMatrix();A.setMatrixAt(i,O.matrix);B.setMatrixAt(i,O.matrix);A.setColorAt(i,C(cc[Math.floor(q()*cc.length)]))})}
  }
  lamps(G){const pt=[],q=rnd(.71);for(const r of G.roads){if(r.w<5||r.c=='motorway')continue;let left=10+q()*20;for(let i=1;i<r.l.length;i++){const a=r.l[i-1],b=r.l[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let t=left;for(;t<L;t+=34){const x=a[0]+(b[0]-a[0])*t/L-(b[1]-a[1])/L*r.w*.5,y=a[1]+(b[1]-a[1])*t/L+(b[0]-a[0])/L*r.w*.5;if(Math.hypot(x,y)<1500)pt.push(x,8,-y)}left=t-L}}
    if(!this.glow){const c=document.createElement('canvas');c.width=c.height=64;const k=c.getContext('2d'),d=k.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,'#fff');d.addColorStop(.18,'#ffffffb0');d.addColorStop(.5,'#ffffff28');d.addColorStop(1,'#fff0');k.fillStyle=d;k.fillRect(0,0,64,64);this.glow=new T.CanvasTexture(c)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pt,3));const o=this.lp=new T.Points(g,new T.PointsMaterial({map:this.glow,color:'#ffc98a',size:5.5,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false}));o.frustumCulled=false;this.world.add(o);
    const n=pt.length/3,m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:this.glow,color:'#8f6030',transparent:false,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,fog:false}),Math.max(n,1)),O=new T.Object3D();for(let i=0;i<n;i++){O.position.set(pt[i*3],0,pt[i*3+2]);O.scale.setScalar(46);O.updateMatrix();m.setMatrixAt(i,O.matrix)}m.renderOrder=-10;m.frustumCulled=false;this.pool=m;this.world.add(m);if(this.sd)this.lit()}
  lit(){const v=this.U.nt.value;if(this.lp){this.lp.visible=this.pool.visible=v>.05;this.lp.material.opacity=v;this.pool.material.opacity=v*.85}}
  season(m){this.month=m;if(!this.crown)return;const P={w:['#6f665a','#7d7364'],s:['#83915a','#9aa36c'],u:['#56683f','#74804f'],a:['#a97c42','#8b8350']}[m<3||m>11||m==11?'w':m<5?'s':m<9?'u':'a'];this.ct.forEach((t,i)=>this.crown.setColorAt(i,C(P[0]).lerp(C(P[1]),t)));this.crown.instanceColor.needsUpdate=true}
  place(x,y,az,floor){this.pos=[x,y];this.az=az;this.fl=floor;const h=(floor-1)*3+.25,a=-az*R;this.in.position.set(x,h,-y);this.in.rotation.y=a;this.tag.position.set(x+Math.sin(az*R)*.1,h+1.35,-y-Math.cos(az*R)*.1);this.tag.rotation.y=a;this.aim(true);this.dirty=true;this.ask()}
  setMode(m){this.mode=m;this.cv.style.touchAction=m=='win'?'pan-y':'none';this.aim(true);this.dirty=true;this.ask()}
  aim(full){if(!this.pos)return;const[x,y]=this.pos,h=(this.fl-1)*3+.25,win=this.mode=='win';this.in.visible=win;this.tag.visible=!win;this.o.enabled=!win;
    if(win){const a=this.az*R,s=(this.yaw/62)*.5;this.cam.near=.1;this.cam.position.set(x-Math.sin(a)*2.25-Math.cos(a)*s,h+1.5,-y+Math.cos(a)*2.25-Math.sin(a)*s);this.cam.rotation.set(this.pit*R,-(this.az+this.yaw)*R,0,'YXZ')}
    else if(full){const a=(this.az+28)*R,d=105;this.cam.near=2;this.o.target.set(x,h,-y);this.cam.position.set(x+Math.sin(a)*d,h+62,-y-Math.cos(a)*d);this.o.update()}this.cam.updateProjectionMatrix()}
  sun(az,alt){const d=new T.Vector3(Math.sin(az*R)*Math.cos(alt*R),Math.sin(alt*R),-Math.cos(az*R)*Math.cos(alt*R)),day=ss(-7,12,alt),up=ss(-.6,5,alt),k=this.sky.material.uniforms,win=this.mode=='win';this.sd=d;
    k.t.value.copy(ramp(TOP,alt));k.h.value.copy(ramp(HOR,alt));k.d.value.copy(d);k.g.value=ss(-5,1,alt);k.n.value=1-ss(-12,-6,alt);const col=ramp([[-1,'#ff7a3a'],[4,'#ffb070'],[14,'#ffe2bd'],[35,'#fff4e6']],alt);k.sc.value.copy(col);
    this.s.fog.color.copy(k.h.value);this.L.color.copy(col);this.L.intensity=up*7.5;this.L.castShadow=alt>.3;this.hemi.color.copy(ramp([[-12,'#3a4c7c'],[-2,'#8a84a0'],[8,'#c9d6e6'],[30,'#d6e6f5']],alt));this.hemi.groundColor.copy(ramp([[-12,'#2a2c38'],[0,'#4b443f'],[20,'#8b8f78']],alt));this.hemi.intensity=1.7-day*.55;
    this.U.nt.value=1-ss(-5,3,alt);this.U.sk.value.copy(k.h.value);this.lit();this.r.toneMappingExposure=1.18+(1-day)*.5;
    const f=.20+.55*ss(-6,14,alt),q=(o,h,w)=>o.color.copy(C(h).lerp(C(w),1-ss(-4,8,alt))).multiplyScalar(f);q(this.mw,'#cfcac0','#d9a066');q(this.mr,'#f1efea','#e0ac75');q(this.mf,'#35373a','#2a2420');q(this.mp,'#a88c6c','#8a5f3a');q(this.mc,'#c9c0b2','#b98a5c');this.dirty=true;this.ask()}
  ask(){if(this.q||this.hold)return;this.q=requestAnimationFrame(()=>{this.q=0;this.draw()})}
  draw(){if(this.dirty&&this.pos&&this.sd){const[x,y]=this.pos,a=this.az*R,t=this.L.target.position.set(x+Math.sin(a)*150,0,-y-Math.cos(a)*150);this.L.position.copy(t).addScaledVector(this.sd,800);this.L.target.updateMatrixWorld();this.r.shadowMap.needsUpdate=true;this.dirty=false}this.sky.position.set(0,0,0);this.r.render(this.s,this.cam)}
}
