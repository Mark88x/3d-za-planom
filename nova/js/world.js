// Двигун району: збирає землю, будинки, дерева й вулицю клітинками навколо місця, куди дивляться, і світить на них одним сонцем (уночі місяцем).
// Клітинки діляться на чотири: що ближче до камери, то дрібніші й докладніші. Стара зникає лише тоді, коли готові всі, що її замінюють, тому дірок і блимання нема.
// Тіні — чотири вкладені карти в одному атласі. Кожна прив'язана до своїх текселів і перемальовується, лише коли камера вийшла з її запасу або рушило сонце.
// Димка, м'яке світло й колір тіней беруться з того самого неба, тому край міста розчиняється в обрії, а не обривається.
import * as T from 'three';
import * as RL from './relief.js';
import * as Sky from './sky.js';
import {Houses} from './houses.js';
import {Ground} from './ground.js';
import {Trees,seasonAt} from './trees.js';
import {Street} from './street.js';
const {ss,ramp,C,skyU,setSky,skyMat}=Sky,{min,max,abs,sin,cos,tan,hypot,floor,ceil,round,sqrt,PI}=Math,R=PI/180,now=()=>performance.now(),cl=(x,a,b)=>max(a,min(b,x)),V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

/* ---------- тіні й димка: одні числа на всі матеріали району ---------- */
// three копіює uniforms кожного матеріалу, але типізовані масиви лишає спільними: досить записати в них раз на кадр
const CN=4,csM=new Float32Array(16*CN),csT=new Float32Array(4*CN),csL=new Float32Array(4),hzA=new Float32Array(12);
{const K=T.ShaderChunk;for(const k in T.ShaderLib){const u=T.ShaderLib[k].uniforms;if(!u)continue;if(u.fogColor)u.hzA={value:hzA};if(u.directionalShadowMap)Object.assign(u,{csM:{value:csM},csT:{value:csT},csL:{value:csL}})}
K.shadowmap_pars_fragment=`#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
uniform highp sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];varying vec4 vDirectionalShadowCoord[NUM_DIR_LIGHT_SHADOWS];
struct DirectionalLightShadow{float shadowIntensity;float shadowBias;float shadowNormalBias;float shadowRadius;vec2 shadowMapSize;};uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];
uniform mat4 csM[${CN}];uniform vec4 csT[${CN}];uniform vec4 csL;
/* шатро 5×5 текселів за 9 порівнянь: край тіні рівний, без зерна й сходинок */
float csPcf(highp sampler2DShadow m,vec2 uv,float z,float S){vec2 p=uv*S,b=floor(p+.5),s=p+.5-b;b=(b-.5)/S;vec2 w0=4.-3.*s,w2=1.+3.*s,u0=((3.-2.*s)/w0-2.)/S,u1=((3.+s)/7.)/S,u2=(s/w2+2.)/S;
 return(w0.x*w0.y*texture(m,vec3(b+u0,z))+7.*w0.y*texture(m,vec3(b+vec2(u1.x,u0.y),z))+w2.x*w0.y*texture(m,vec3(b+vec2(u2.x,u0.y),z))+w0.x*7.*texture(m,vec3(b+vec2(u0.x,u1.y),z))+49.*texture(m,vec3(b+u1,z))+w2.x*7.*texture(m,vec3(b+vec2(u2.x,u1.y),z))+w0.x*w2.y*texture(m,vec3(b+vec2(u0.x,u2.y),z))+7.*w2.y*texture(m,vec3(b+vec2(u1.x,u2.y),z))+w2.x*w2.y*texture(m,vec3(b+u2,z)))/144.;}
float csOne(int i,highp sampler2DShadow m,vec3 P,vec3 N,float k,float S){vec4 t=csT[i];vec3 q=(csM[i]*vec4(P+N*t.w*k,1.)).xyz;return csPcf(m,t.xy+q.xy*t.z,q.z,S);}
/* сюди замість координат тіні приходить сама точка у світі: матриця світла одинична */
float getShadow(highp sampler2DShadow m,vec2 sz,float I,float bias,float rad,vec4 co){if(csL.w<.5)return 1.;
 vec3 P=co.xyz,N=cross(dFdx(P),dFdy(P));N/=max(length(N),1e-12);float d=dot(N,csL.xyz);if(d<0.)N=-N;float k=.6+1.9*sqrt(max(0.,1.-d*d)),S=sz.x*2.;
 for(int i=0;i<${CN};i++){vec3 q=abs((csM[i]*vec4(P,1.)).xyz);float e=max(q.x,q.y);if(e<.98){float s=csOne(i,m,P,N,k,S),f=smoothstep(.90,.975,e);if(f>0.)s=mix(s,i<${CN-1}&&csT[min(i+1,${CN-1})].w>0.?csOne(min(i+1,${CN-1}),m,P,N,k,S):1.,f);return mix(1.,s,I);}}
 return 1.;}
#endif`;
K.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vHz;\n#endif';K.fog_vertex='#ifdef USE_FOG\nvHz=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
// hzA[0]: напрям на світило, густина; [1]: колір сяйва навколо нього, висота шару; [2]: звідки й докуди місто тане зовсім
K.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying vec3 vHz;uniform vec4 hzA[3];
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear,fogFar;
#endif
vec3 haze(vec3 c){float d=length(vHz),H=hzA[1].w;vec3 v=vHz/max(d,1e-4);float a=max(cameraPosition.y+vHz.y,0.)/H,b=max(cameraPosition.y,0.)/H,q=b-a,k=abs(q)<.02?exp(-a):(exp(-a)-exp(-b))/q,f=1.-exp(-max(0.,d-160.)*hzA[0].w*k);
 float hd=length(vHz.xz);f=max(f,smoothstep(hzA[2].x,hzA[2].y,hd));f=min(f,mix(hzA[2].z,1.,smoothstep(7000.,13500.,hd)));float s=max(dot(v,hzA[0].xyz),0.);return mix(c,fogColor+hzA[1].rgb*(pow(s,40.)*.20+pow(s,6.)*.14),f);}
#endif`;
K.fog_fragment='#ifdef USE_FOG\ngl_FragColor.rgb=haze(gl_FragColor.rgb);\n#endif'}

/* ---------- карти тіней ---------- */
class Shade{
  constructor(r,L,small){this.r=r;this.L=L;const N=this.N=small?1024:2048;this.n=small?3:4;const d=new T.DepthTexture(N*2,N*2,T.UnsignedIntType);d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter;
    this.map=new T.WebGLRenderTarget(N*2,N*2,{depthTexture:d,format:T.RedFormat,type:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false});r.initRenderTarget(this.map);
    this.t=[[0,0],[1,0],[0,1],[1,1]].map(([x,y])=>new T.Vector4(x,y,1,1));this.c=Array.from({length:CN},()=>({ok:false,dirty:true,r:0,p:V3(),D:V3()}));this.all=new T.PerspectiveCamera();this.all.layers.enableAll();this.j=[];this.f=new T.Frustum();this.m=new T.Matrix4();this.B=new T.Matrix4().set(1,0,0,0, 0,1,0,0, 0,0,.5,.5, 0,0,0,1);this.X=V3();this.Y=V3();this.D=V3(0,1,0);
    const S=L.shadow,two=new T.Vector2(2,2);S.mapSize.set(N,N);S.map={texture:d};S.bias=S.normalBias=0;S.getFrameExtents=()=>two;S.getViewportCount=()=>this.j.length;S.getViewport=i=>this.t[this.j[i]];S.getFrustum=()=>this.f;S.updateMatrices=(l,i)=>this.aim(this.j[i]);S.camera=this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new T.Vector4()}
  // чого потребує погляд cam: для кожної карти коло навколо того, що видно до певної глибини
  need(cam,far){cam.updateMatrixWorld();const e=cam.matrixWorld.elements,gz=this.gz||0,H=max(1.5,e[13]-gz),tn=tan(cam.fov*R/2)/cam.zoom,tx=tn*cam.aspect,fh=hypot(e[8],e[10]),hx=-e[8]+e[4],hz=-e[10]+e[6],hl=hypot(hx,hz)||1,Fh=-(e[8]*hx+e[10]*hz)/hl,Uh=(e[4]*hx+e[6]*hz)/hl,Fy=-e[9],Uy=e[5],top=min(34,H*.55),ry=[];let t0=1e9,t1=0;
    for(const v of[-1,-.6,-.2,.2,.6,1]){const f=Fh+Uh*v*tn,y=Fy+Uy*v*tn;let a,b;if(y<-1e-4){a=max(0,(H-top)/-y);b=H/-y}else{a=0;b=y>1e-4?max(0,(60-H)/y):far}b=min(b,far);if(b<=a)continue;ry.push([f,y,a,b]);t0=min(t0,max(a,2));t1=max(t1,b)}
    if(!ry.length)return[];const o=[],n=this.n,q=max(1.02,t1/t0);for(let i=0;i<n;i++){const k=(i+1)/n,z=t0*q**k*.82+(t0+(t1-t0)*k)*.18;let a0=1e9,a1=-1e9;const P=[];for(const[f,y,a,b]of ry){if(a>z)continue;for(const t of[a,min(b,z)]){P.push([f*t,tx*t,H+y*t]);a0=min(a0,f*t);a1=max(a1,f*t)}}if(!P.length)continue;const c=(a0+a1)/2;let r=0;for(const p of P)r=max(r,hypot(p[0]-c,p[1],p[2]-8));o[i]={x:e[12]+hx/hl*c,y:8+gz,z:e[14]+hz/hl*c,r:RL.on?r*1.04+7:r+4}}
    return o}
  // що треба перемалювати зараз; all — усе одразу
  plan(cam,D,far,all,lim=1){const c=this.c,j=[];if(all||this.vw!=cam)for(const q of c)q.dirty=true;this.vw=cam;this.D.copy(D);this.X.set(0,1,0).cross(D);if(this.X.lengthSq()<1e-6)this.X.set(1,0,0);this.X.normalize();this.Y.crossVectors(D,this.X);csL[0]=D.x;csL[1]=D.y;csL[2]=D.z;csL[3]=1;
    const N=this.need(cam,far);let pr=0;for(let i=0;i<CN;i++){const q=c[i],n=N[i];if(!n||i&&n.r<pr*1.12){q.ok=false;q.off=true;csT[i*4+3]=0;csM.fill(0,i*16,i*16+16);csM[i*16+12]=9;csM[i*16+15]=1;continue}q.off=false;pr=n.r;const dx=n.x-q.p.x,dy=n.y-q.p.y,dz=n.z-q.p.z,k=dx*D.x+dy*D.y+dz*D.z,d=sqrt(max(0,dx*dx+dy*dy+dz*dz-k*k)),turn=q.D.distanceToSquared(D)>1e-8;q.n=n;
      const bad=!q.ok||all||q.dirty&&(i<2||this.k%3==0),out=d+n.r>q.r,big=q.r>n.r*2.4;q.w=!q.ok||all?4:out?3:turn?2.5-(i&&(this.k+i)%3?1:0):bad?2:big?1:0;if(q.w)j.push(i)}
    this.k=(this.k||0)+1;const turn=!all&&j.some(i=>c[i].D.distanceToSquared(D)>1e-8&&c[i].ok);if(!all&&j.length>lim&&j.some(i=>c[i].ok)){j.sort((a,b)=>c[b].w-c[a].w||a-b);j.length=max(lim,turn?2:0,j.filter(i=>c[i].w>=4).length)}
    for(const i of j){const q=c[i],n=q.n,r=2**(ceil(Math.log2(n.r*1.2)*4)/4),tx=2*r/this.N,p=q.p.set(n.x,n.y,n.z),u=round(p.dot(this.X)/tx)*tx,v=round(p.dot(this.Y)/tx)*tx,w=p.dot(D);q.r=r;q.tx=tx;q.o=V3().addScaledVector(this.X,u).addScaledVector(this.Y,v).addScaledVector(D,w);q.D.copy(D);q.ok=true;q.dirty=false}
    this.j=j.sort((a,b)=>a-b);return j.length}
  aim(i){const q=this.c[i],c=this.cam,s=this.r.state,up=min(2600,(RL.on?190:130)/max(.03,q.D.y)),zn=q.r+up,N=this.N,t=this.t[i];c.left=c.bottom=-q.r;c.right=c.top=q.r;c.near=0;c.far=zn+q.r+(RL.on?130:60);c.updateProjectionMatrix();c.position.copy(q.o).addScaledVector(q.D,zn);c.matrixAutoUpdate=false;c.matrix.makeBasis(this.X,this.Y,q.D).setPosition(c.position);c.updateMatrixWorld(true);
    this.m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);this.f.setFromProjectionMatrix(this.m);this.m.premultiply(this.B).toArray(csM,i*16);csT[i*4]=t.x*.5+.25;csT[i*4+1]=t.y*.5+.25;csT[i*4+2]=.25;csT[i*4+3]=q.tx;
    s.setScissorTest(true);s.scissor(this.sc.set(t.x*N,t.y*N,N,N));this.cr.call(this.r,true,true,false);s.setScissorTest(false)}
  // кличеться зсередини малювання (перед небом): three у цю мить знає світло й сцену
  draw(s){if(!this.j.length)return;const r=this.r,S=this.L.shadow,w=S.map;this.cr=r.clear;S.map=this.map;r.clear=()=>{};r.shadowMap.needsUpdate=true;try{r.shadowMap.render([this.L],s,this.all)}finally{r.clear=this.cr;S.map=w;r.shadowMap.needsUpdate=false;this.j=[]}}
  soil(x0,y0,x1,y1){for(const q of this.c)if(q.ok&&!q.dirty){const X=(x0+x1)/2-q.p.x,Z=-(y0+y1)/2-q.p.z,l=max(0,hypot(X,Z)-(x1-x0)*.75-q.r);if(l*max(.05,q.D.y)<70)q.dirty=true}}
}

/* ---------- клітинки ---------- */
// вузол: x,y,s — місце; g — намальоване; ok — готове (може бути й порожнім); tag — з яких даних зроблене; sp — треба ділити; ch — четверо дітей
const gap=(x,y,n)=>hypot(max(n.x-x,0,x-n.x-n.s),max(n.y-y,0,y-n.y-n.s)),can=n=>n.ok||!!n.ch&&n.ch.every(can);
class Quad{
  constructor(o){Object.assign(this,o);this.m=new Map()}                 // S — найбільша клітинка, l — скільки разів її можна ділити, far — ближче за це ділимо; make, drop, tag, flip дає двигун
  plan(V,Q){const S=this.S,on=new Set();for(const v of V){const c=v.cov*this.cov;for(let i=floor((v.fx-c)/S);i*S<=v.fx+c;i++)for(let j=floor((v.fy-c)/S);j*S<=v.fy+c;j++){const k=i+','+j;if(on.has(k))continue;let n=this.m.get(k);const t=n||{x:i*S,y:j*S,s:S};if(gap(v.fx,v.fy,t)>c*(n?1.06:1))continue;on.add(k);if(!n)this.m.set(k,n=this.node(this.l,i*S,j*S,S));this.walk(n,V,Q)}}
    for(const[k,n]of this.m)if(!on.has(k)){this.kill(n);this.m.delete(k)}else this.put(n,true)}
  node(l,x,y,s,rt){const n={q:this,l,x,y,s,g:null,ok:false,tag:null,sp:false,ch:null,on:false};n.rt=rt||n;return n}
  walk(n,V,Q){let d=1e9;for(const v of V)d=min(d,hypot(gap(v.x,v.y,n),max(0,v.z-12))/v.k);n.d=d;n.sp=n.l>0&&d<this.far[n.l-1]*(n.sp?1.12:1);if(n.sp){const h=n.s/2;n.ch??=[0,1,2,3].map(i=>this.node(n.l-1,n.x+(i&1)*h,n.y+(i>>1)*h,h,n.rt));for(const c of n.ch)this.walk(c,V,Q)}else{const t=this.tag(n);if(!n.ok||n.tag!==t){n.want=t;Q.push(n)}}}
  put(n,on){if(n.sp&&n.ch.every(can)){this.empty(n);for(const c of n.ch)this.put(c,on)}else if(n.ok){this.vis(n,on);if(n.ch){if(n.sp)for(const c of n.ch)this.put(c,false);else{for(const c of n.ch)this.kill(c);n.ch=null}}}else if(n.ch)for(const c of n.ch)this.put(c,on)}
  vis(n,on){if(n.on==on)return;n.on=on;if(n.g){n.g.visible=on;this.flip?.(n,on)}}
  empty(n){if(!n.ok)return;this.vis(n,false);if(n.g)this.drop(n.g,n);n.g=null;n.ok=false;n.tag=null}
  kill(n){n.dead=true;this.empty(n);if(n.ch)for(const c of n.ch)this.kill(c);n.ch=null}
  done(n,g){const o=n.g,on=n.on;if(o&&on)this.flip?.(n,false);n.g=g;n.ok=true;n.tag=n.mk;if(g){g.visible=on;if(on)this.flip?.(n,true)}if(o)this.drop(o,n);this.put(n.rt,true)}
  wipe(){for(const n of this.m.values())this.kill(n);this.m.clear()}
}

/* ---------- двигун ---------- */
const AMB=[[-18,'#343a48'],[-9,'#434a5c'],[-4,'#6b7089'],[0,'#9396b0'],[8,'#c3d0e2'],[30,'#d3e2f2']],GRD=[[-18,'#17181d'],[-6,'#24242b'],[0,'#4a433f'],[12,'#7d7666'],[40,'#8f8872']],KM=C('#c0cfee');
const FIB=Array.from({length:96},(_,i)=>{const y=1-(i+.5)/48,r=sqrt(1-y*y),a=i*2.399963;return V3(cos(a)*r,y,sin(a)*r)});
export class World{
  constructor(r,small){this.r=r;this.small=small=!!small;const v=x=>({value:x}),s=this.s=new T.Scene();s.fog=new T.Fog('#cfe3f0',300,2400);
    const U=this.U={T:v(0),nt:v(0),lit:v(1),sk:v(C('#9fc0dc')),own:v(0),sn:v(0),lf:v(1),lc:v(C('#4a6532')),hov:v(-1),sel:v(-1),sd:v(V3(0,1,0)),sh:v(0)};this.eg=v(.87);this.px=v(.001);
    const L=this.L=new T.DirectionalLight('#fff',0);L.castShadow=true;this.pb=new T.LightProbe();s.add(L,L.target,this.pb);r.shadowMap.enabled=true;r.shadowMap.autoUpdate=false;this.sh=new Shade(r,L,small);
    this.su=skyU();const k=this.sky=new T.Mesh(new T.SphereGeometry(4500,40,24),skyMat(this.su,small));k.renderOrder=-30;k.frustumCulled=false;k.onBeforeRender=()=>this.sh.draw(s);s.add(k);
    this.ext=new T.PerspectiveCamera(86,1.4,1.6,7000);this.orb=new T.PerspectiveCamera(40,1.6,3,7000);this.orb.position.set(0,122,195);this.orb.lookAt(0,0,0);this.orb.layers.enable(2);
    this.rt=new T.WebGLRenderTarget(small?900:1500,small?640:1070,{type:T.HalfFloatType,samples:small?2:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    const o={renderer:r,small,U};this.H=new Houses(o);this.E=new Ground(o);this.F=new Trees(o);this.V=new Street(o);
    this.g=new T.Group();this.g.matrixAutoUpdate=false;s.add(this.g);this.fo=[0,0,230];this.so={az:180,alt:35};this.tk=this.rev=this.lt=0;this.dt=.016;this.Q=[];this.j=null;this.hc=[.12,.05,.03];this.nd=false;this.tl=new Set();this.vw=this.orb;
    const q=this.q=this.quads();[this.qe,this.qh,this.qf]=q;this.plane();this.tagMesh();this.wayMesh();this.sun(180,35);
    const po=import('./post.js').then(m=>{this.post=this.join(new m.Post(r,{small}));return this.post.warm?.()}).catch(e=>console.warn('post.js',e));this.ready=Promise.all([this.load(),po]).then(()=>this)}
  async load(){const{H,E,F,V,s,r}=this;await Promise.all([H.load(),E.load(),F.load(),V.load()]);for(const m of V.mm||[])m.castShadow=false;   // тінь людей уже малює сама вулиця, пласкою плямою
    s.add(E.base(),F.root,V.root);const b={r:[[[0,0],[14,0],[14,9],[0,9]]],h:9,m:0,s:.3,k:'panel',a:126,id:-9,bb:[0,0,14,9],c:[7,4.5]},g=H.chunk([b],{lod:0});s.add(g);for(const k of['uGr','uNo','uMk'])if(E.u?.[k]?.value)r.initTexture(E.u[k].value);
    const t=r.getRenderTarget();r.setRenderTarget(this.rt);const p=r.compileAsync(s,this.orb);r.setRenderTarget(t);await p;s.remove(g);H.dispose(g);this.up=true;if(this.G)this.setGeo(this.G);return this}

  // постобробка питає, де сонце, а де тінь: даємо їй наші карти й справжню силу неба замість стандартних ліхтарів three
  join(p){const m=p.m?.ao,re=/float cmp\(sampler2D[\s\S]*?float sun\(vec3 P\)\{[\s\S]*?return 1\.;\}/,lg=p.lights,L=this.L;if(!m||!lg||!p.u?.uE)return p;const cw={value:new T.Matrix4()};
    if(re.test(m.fragmentShader)){m.fragmentShader=m.fragmentShader.replace(re,`uniform highp sampler2DShadow tCs;uniform mat4 csM[${CN}],uCw;uniform vec4 csT[${CN}],csL;
float sun(vec3 P){if(csL.w<.5)return 1.;vec3 w=(uCw*vec4(P,1.)).xyz;for(int i=0;i<${CN};i++){vec4 t=csT[i];vec3 q=(csM[i]*vec4(w+csL.xyz*t.w,1.)).xyz;if(max(abs(q.x),abs(q.y))<.98)return texture(tCs,vec3(t.xy+q.xy*t.z,q.z));}return 1.;}`);Object.assign(m.uniforms,{tCs:{value:this.sh.map.depthTexture},csM:{value:csM},csT:{value:csT},csL:{value:csL},uCw:cw});m.needsUpdate=true}
    p.lights=(s,cam)=>{L.castShadow=false;try{lg.call(p,s,cam)}finally{L.castShadow=true}const e=p.u.uE.value;e.y=this.eu;e.z=this.ed;cw.value.copy(cam.matrixWorld)};return p}

  /* ---------- місце й клітинки ---------- */
  quads(){const sm=this.small,rc=n=>[n.x,n.y,n.x+n.s,n.y+n.s],me=this,tiles=n=>this.tiles(n);
    return[new Quad({S:400,l:1,far:[sm?270:560],cov:sm?.8:.86,w:.8,tag:tiles,make:n=>n.want?this.E.steps(rc(n),this.G,{lod:n.l}):none(),drop:g=>{this.E.dispose(g);g.removeFromParent()},flip:(n,on)=>this.V.bays(n.x+','+n.y+','+n.l,on?n.g.userData.bays:null),add:1}),
      new Quad({S:400,l:2,far:sm?[170,470]:[290,900],cov:1,w:1,tag:n=>{let c=0;const m=n.s/100,i0=round(n.x/100),j0=round(n.y/100);for(let i=0;i<m;i++)for(let j=0;j<m;j++)c+=(this.hx.get((i0+i)+','+(j0+j))||[]).length;const b=this.ob;return c+(b&&this.in(b,n)?'o'+b.id:'')},make:n=>this.houses(n),drop:g=>{for(const h of[...g.children])this.H.dispose(h);g.removeFromParent()},add:1}),
      new Quad({S:200,l:0,far:[],cov:sm?.7:.76,w:1.1,tag(n){const f=sm?300:520;n.lo=n.d>f*(n.lo?.88:1)?1:0;const t=tiles(n);return t&&t+'/'+n.lo},make:n=>n.want?this.F.steps(rc(n),this.G,{lod:n.lo}):none(),drop:g=>this.F.dispose(g)})]}
  in(b,n){const x=b.c[0],y=b.c[1];return x>=n.x&&x<n.x+n.s&&y>=n.y&&y<n.y+n.s}
  tiles(n){const G=this.G,N=16384,m=45,a=floor((G.wx+(n.x-m)/G.C)*N),b=floor((G.wx+(n.x+n.s+m)/G.C)*N),c=floor((G.wy-(n.y+n.s+m)/G.C)*N),d=floor((G.wy-(n.y-m)/G.C)*N);let o='';for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)if(this.tl.has(i+'/'+j))o+=i%10+''+j%10+',';return o}
  *houses(n){const G=this.G,L=[],m=n.s/100,i0=round(n.x/100),j0=round(n.y/100);for(let i=0;i<m;i++)for(let j=0;j<m;j++)for(const b of this.hx.get((i0+i)+','+(j0+j))||[])if(b!=this.ob)L.push(b);const g=new T.Group();g.matrixAutoUpdate=false;let ok=false,i=0;
    try{while(i<L.length){let c=0,k=i;const lim=3/this.hc[n.l];while(k<L.length&&(k==i||c<lim)){c+=L[k].r[0].length*(n.l?1:1+(L[k].fl||1)*.12)+3;k++}const a=now();g.add(this.H.chunk(L.slice(i,k),{lod:n.l,G}));this.hc[n.l]=cl(this.hc[n.l]*.8+(now()-a)/c*.2,.004,.6);i=k;yield}ok=true;return g.children.length?g:null}finally{if(!ok)for(const h of[...g.children])this.H.dispose(h)}}
  setGeo(G){this.G=G;if(!this.up)return;this.stop();for(const q of this.q)q.wipe();this.land(0,0,1);this.hx=new Map();this.bn=0;this.gr=-1;this.tl=new Set();this.free();this.ob=null;this.fo=[0,0,this.fo[2]];this.hm=null;this.V.setGeo(G);this.sync();this.first=true;this.sh.vw=null;this.rev++}
  grew(){if(this.up&&this.G){this.gr=-1;this.sync()}}
  sync(){const G=this.G;if(!G||G.rev===this.gr)return;this.gr=G.rev;this.tl=new Set();for(const[k,v]of G.tiles)if(v===1)this.tl.add(k);for(;this.bn<G.B.length&&G.B[this.bn].k;this.bn++){const b=G.B[this.bn],k=floor(b.c[0]/100)+','+floor(b.c[1]/100);(this.hx.get(k)||this.hx.set(k,[]).get(k)).push(b)}this.V.grew();this.nd=true}
  stop(){if(this.j){this.j.it.return();this.j=null}this.Q=[]}
  views(){const c=this.small?1250:2350,f=this.fo,p=this.orb.position,h=this.hm,L=[{x:p.x,y:-p.z,z:p.y-RL.h(f[0],f[1]),fx:f[0],fy:f[1],cov:c,k:1}];if(h){const o=hypot(f[0]-h.x,f[1]-h.y)>900,e=o?.7:1;L.push({x:h.x,y:h.y,z:h.up,fx:h.x+sin(h.az*R)*900*e,fy:h.y+cos(h.az*R)*900*e,cov:min(c,1180*e),k:o?.75:.95})}return L}
  plan(){this.nd=false;const Q=[],V=this.views(),f=this.vw==this.ext&&this.hm?[this.hm.x,this.hm.y]:this.fo,p=this.vw.position,hx=f[0]-p.x,hy=f[1]+p.z,hl=hypot(hx,hy)||1;for(const q of this.q)q.plan(V,Q);
    for(const n of Q){const x=n.x+n.s/2-f[0],y=n.y+n.s/2-f[1],ex=n.x+n.s/2-p.x,ey=n.y+n.s/2+p.z;n.pr=hypot(x,y)*n.q.w+(ex*hx+ey*hy<-hl*n.s*.7?500:0)+(can(n)||n.ch&&can(n)||n.rt!=n&&can(n.rt)?260:0)}
    Q.sort((a,b)=>b.pr-a.pr);this.Q=Q;this.pf=[...this.fo,p.x,p.y,p.z];if(this.j&&this.j.n.dead)this.stopJob();this.pump()}
  stopJob(){this.j.it.return();this.j=null}
  work(ms){const t=now();do{if(!this.j){let n;while((n=this.Q.pop())&&(n.dead||n.sp));if(!n)break;n.mk=n.want;this.j={n,it:n.q.make(n)}}const{n,it}=this.j,z=it.next();if(z.done){this.j=null;const g=z.value||null;if(n.dead||n.sp&&n.l&&n.ch?.every(can)){if(g)n.q.drop(g,n);continue}if(g&&n.q.add){g.matrixAutoUpdate=false;this.g.add(g)}n.q.done(n,g);this.sh.soil(n.x,n.y,n.x+n.s,n.y+n.s);this.rev++}}while(now()-t<ms);
    if(this.first&&!this.Q.some(n=>n.pr<430)&&!this.j)this.first=false}
  get busy(){return!!(this.G&&(!this.up||this.nd||this.Q.length||this.j||this.V.it))}
  // сторінка може довго не кликати tick (рух вимкнено в системі): тоді район добудовується сам
  pump(){if(this.pt)return;const f=()=>{this.pt=0;if(!this.busy)return;const z=now()-this.lt>150;if(z&&this.up){if(this.nd)this.plan();this.work(10);this.V.work(3)}this.pt=setTimeout(f,z?6:160)};this.pt=setTimeout(f,160)}
  focus(x,y,d){this.fo[0]=x;this.fo[1]=y;this.fo[2]=d;this.mt=now()}
  tick(t,dt){this.lt=now();this.U.T.value=t;this.su.T.value=t;this.dt=dt;this.tk++;const G=this.G;if(!G||!this.up)return;if(G.rev!==this.gr)this.sync();const h=this.hm,home=this.vw==this.ext&&h,f=this.fo;home?this.V.focus(h.x,h.y,150):this.V.focus(f[0],f[1],f[2]);this.V.tick(t,dt,this.vw);
    const p=this.pf,o=this.orb.position;if(this.nd||!p||hypot(f[0]-p[0],f[1]-p[1])>28||hypot(o.x-p[3],o.z-p[5])>40||abs(o.y-p[4])>o.y*.15+4)this.plan();
    const mv=now()-(this.mt||0)<260,ms=mv?cl(12-(this.rc||6),2.2,4.6):this.first?26:12;let l=ms-(now()-this.lt);if(l>.4&&!this.first){this.V.work(min(3,l*.4));l=ms-(now()-this.lt)}if(l>.4)this.work(l-(mv?1:0))}

  /* ---------- свій будинок і квартира ---------- */
  free(){if(this.og){this.H.dispose(this.og);this.og=null}}
  own(b){if(!this.up){this.ob=b;return}const o=this.ob;this.ob=b||null;if(o!=b)this.nd=true;this.mine()}
  mine(){const b=this.ob;if(!b||!this.G||!this.up){this.free();return}const h=this.hm,g=this.H.chunk([b],{lod:0,own:b,G:this.G,at:h&&{x:h.x,y:h.y,floor:h.floor}});this.free();this.og=g;this.g.add(g);this.sh.soil(...b.bb);this.rev++}
  place(x,y,az,floor){const o=this.hm,up=(floor-1)*3+1.45,bz=RL.base(this.ob||this.G?.inside(x-sin(az*R),y-cos(az*R))),eye=up+bz,mv=!o||hypot(o.x-x,o.y-y)>.05||o.floor!=floor;this.hm={x,y,az,floor,eye,up,bz};this.land(x,y);const e=this.ext,a=-az*R;e.position.set(x+sin(az*R)*.5,eye,-y-cos(az*R)*.5);e.rotation.set(0,a,0,'YXZ');this.tag.position.set(x+sin(az*R)*.09,(floor-1)*3+.12+bz,-y-cos(az*R)*.09);this.tag.rotation.y=a;this.tag.updateMatrixWorld(true);this.tag.visible=true;this.V.home(x,y,az,eye);this.F.home(x,y,az,eye);if(mv){this.mine();if(!o||hypot(o.x-x,o.y-y)>60)this.nd=true}this.rev++}
  top(x,y){const b=this.G?.inside(x,y);return b?RL.base(b)+(this.up?this.H.top(b):b.H||b.h):RL.h(x,y)}   // разом із висотою місця

  /* ---------- світло ---------- */
  when(ms,lat,lng){const k=[ms,lat,lng].join();if(k==this.wk)return;this.wk=k;this.mo=Sky.moon?Sky.moon(ms,lat,lng):null;this.light()}
  sun(az,alt){const o=this.so;if(this.lk&&abs(o.az-az)<1e-4&&abs(o.alt-alt)<1e-4)return;this.so={az,alt};this.light()}
  light(){this.lk=1;const{az,alt}=this.so,k=this.su,U=this.U,L=this.L,dir=(a,h,v)=>v.set(sin(a*R)*cos(h*R),sin(h*R),-cos(a*R)*cos(h*R));setSky(k,alt);dir(az,alt,k.d.value);
    /* місяць: справжній, якщо сторінка сказала коли й де; інакше повня навпроти сонця */
    const m=this.mo||{az:az+180,alt:-alt,ph:1},mp=m.ph===undefined?1:this.mo&&k.mp?1-abs(2*m.ph-1):m.ph,mi=ss(-5,-10,alt)*ss(0,11,m.alt)*(.2+.8*mp);if(k.md&&this.mo){dir(m.az,m.alt,k.md.value);if(k.mp)k.mp.value=m.ph}
    const up=ss(-.8,7,alt),D=this.D??=V3();if(up>0)dir(az,max(alt,.6),D);else dir(m.az,max(m.alt,3),D);this.li=up>0?up*8.8:mi*.62;L.intensity=this.li;L.color.copy(up>0?k.sc.value:KM);L.position.copy(D).multiplyScalar(1000);L.updateMatrixWorld();U.sd.value.copy(D);
    const h=k.h.value,t=k.t.value,g=k.g.value,sc=k.sc.value,B=[],A=this.pb.sh;A.zero();const am=ramp(AMB,alt),gr=ramp(GRD,alt),nb=ss(2,-9,alt),cc=C(0),b9=new Array(9);
    const lo=ss(1,6,alt)*(1-ss(16,36,alt)),sn=U.sn.value,sl=up>0||alt>-20?Sky.skyLight?.(alt):null,   /* lo: при низькому зимовому сонці око (і фотограф) відкриває тіні */
      FL=[],W=4*PI/FIB.length;if(sl){if(up>0){this.li=sl.k*(.93+.34*lo);L.color.copy(sl.sun);L.intensity=this.li}/* око звикає до синяви неба, а вечірнє місто ніколи не темне зовсім: його відсвіт лишає видними стіни й дерева */
      const S=sl.hemiSky,y=S.r*.21+S.g*.72+S.b*.07,du=ss(1,-3,alt)*ss(-13,-6,alt),fl=.030+.215*ss(1,-7,alt);S.lerp(new T.Color(y*1.03,y,y*.95),.52+.20*du);S.multiplyScalar((1-.10*ss(4,20,alt))*(1+1.5*du+(.38+.17*sn)*lo));sl.hemiGround.multiplyScalar(1+1.6*sn*ss(-2,6,alt));const z=S.r*.21+S.g*.72+S.b*.07;if(z<fl){S.r+=(fl-z)*.86;S.g+=(fl-z)*.98;S.b+=(fl-z)*1.30}sl.hemiGround.r+=fl*.20;sl.hemiGround.g+=fl*.175;sl.hemiGround.b+=fl*.15;if(up>0){const l=L.color;l.b*=.93;l.g*=.985}}
    let sr=0,sg=0,sb=0;for(const q of FIB){if(q.y>=0){const a=max(0,q.dot(k.d.value)),e=ss(0,.6,q.y)**.6;cc.copy(h).lerp(t,e).lerp(k.cl.value,.22*ss(.02,.3,q.y));const w=(a**40*.2+a**6*.22)*g;cc.r+=sc.r*w;cc.g+=sc.g*w;cc.b+=sc.b*w;if(!sl)cc.lerp(am,.35+.5*nb).multiplyScalar(.80+.2*nb);sr+=cc.r*q.y*W;sg+=cc.g*q.y*W;sb+=cc.b*q.y*W}else if(sl)cc.copy(sl.hemiGround).multiplyScalar(1/PI);else{cc.copy(gr).multiplyScalar(.36);const s=this.li*max(0,D.y)*.045*up;cc.r+=L.color.r*s;cc.g+=L.color.g*s*.95;cc.b+=L.color.b*s*.8}FL.push(cc.r,cc.g,cc.b)}
    FIB.forEach((q,j)=>{const c=V3(FL[j*3],FL[j*3+1],FL[j*3+2]);if(sl&&q.y>=0){c.x*=sl.hemiSky.r/sr;c.y*=sl.hemiSky.g/sg;c.z*=sl.hemiSky.b/sb}T.SphericalHarmonics3.getBasisAt(q,b9);for(let i=0;i<9;i++)A.coefficients[i].addScaledVector(c,b9[i]*W)});
    this.pb.intensity=1.05;const ir=y=>{const E=A.getIrradianceAt(V3(0,y,0),V3());return max(.002,(E.x*.21+E.y*.72+E.z*.07)*this.pb.intensity)},ea=this.eu=ir(1),ed=this.li*max(0,D.y)*(L.color.r*.21+L.color.g*.72+L.color.b*.07);this.ed=ir(-1);U.sh.value=ed/(ea+ed+1e-4);
    this.s.fog.color.copy(h);hzA[0]=k.d.value.x;hzA[1]=k.d.value.y;hzA[2]=k.d.value.z;hzA[4]=sc.r*g;hzA[5]=sc.g*g;hzA[6]=sc.b*g;U.nt.value=ss(.6,-4.6,alt);{const q=round(U.nt.value*4);if(q!=this.nq){this.nq=q;this.F.sk=null}}   /* двійники далеких дерев зняті при певному світлі ока: увечері й уранці перезнімаємо */U.sk.value.copy(h).lerp(t,.4);this.rev++}
  lights(v){if(this.U.lit.value!==v){this.U.lit.value=v;this.rev++}}
  season(D){const s=seasonAt(D.m,D.d),U=this.U;if(abs(U.sn.value-s.sn)+abs(U.lf.value-s.lf)+abs(U.lc.value.r-s.lc.r)+abs(U.lc.value.g-s.lc.g)<1e-3)return;U.sn.value=s.sn;U.lf.value=s.lf;U.lc.value.copy(s.lc);for(const q of this.sh.c)q.dirty=true;this.light()}
  // удень трохи стриманіше, щоб світлі стіни не вигоряли; у сутінках око відкривається ширше, ніж розрахунок неба
  exposure(alt){return(Sky.skyExp?Sky.skyExp(alt):1.15+.35*(1-ss(8,38,alt))+.55*(1-ss(-9,1,alt)))*(1-.11*ss(14,34,alt))*(1-.09*this.U.sn.value*ss(2,12,alt))*(1+.55*ss(3,-2,alt)*(1-ss(-6,-14,alt)))}

  /* ---------- кадр ---------- */
  haze(d){const f=this.small?1150+d*.9:2250+d*.9,F=this.s.fog;hzA[3]=1/(11500+max(0,d-300)*9);hzA[7]=420;hzA[8]=f*.64;hzA[9]=f;hzA[10]=RL.on?this.small?.93:.87:1;F.near=f*.3;F.far=f}
  shade(cam,all){const i=this.li;if(i<=.002){csL[3]=0;this.sh.j=[];return}this.sh.gz=cam==this.ext?this.hm?.bz||0:RL.h(this.fo[0],this.fo[1]);const sv=this.F.shadowRev;if(sv!==this.sv){this.sv=sv;for(let k=1;k<CN;k++)this.sh.c[k].dirty=true}const vs=this.V.s;if(vs!==this.vs){this.vs=vs;this.sh.c[0].dirty=this.sh.c[1].dirty=true}this.sh.plan(cam,this.D,min(this.small?700:1700,hzA[9]*.75),all,this.first?2:1)}
  window(f=86,a=1.4){const e=this.ext,k=[f,a,this.tk,this.rev].join();if(k==this.wn)return;this.wn=k;if(e.fov!=f||e.aspect!=a){e.fov=f;e.aspect=a;e.updateProjectionMatrix()}const r=this.r,j=this.lr!==this.rev&&now()-(this.wt||0)>400;this.lr=this.rev;this.wt=now();
    this.vw=e;this.U.own.value=0;this.eg.value=1;if(this.up){this.F.lamps(this.V.LM);this.F.update(e)}this.haze(230);this.shade(e,j||this.sh.vw!=e);const t=r.getRenderTarget();r.setRenderTarget(this.rt);r.render(this.s,e);r.setRenderTarget(t)}
  outside(w,h){const a=now();this.see(w,h);this.rc=(this.rc||6)*.8+(now()-a)*.2}
  see(w,h){const o=this.orb,r=this.r,e=r.toneMappingExposure;if(abs(o.aspect-w/h)>.001){o.aspect=w/h;o.updateProjectionMatrix()}this.vw=o;this.U.own.value=1;this.eg.value=1/e;this.px.value=2*tan(o.fov*R/2)/h;if(this.up){this.F.lamps(this.V.LM);this.F.update(o)}this.haze(this.fo[2]);this.shade(o,false);
    if(this.post&&!this.pe)try{this.post.gz=this.sh.gz;this.post.render(this.s,o,w,h,{exposure:e,nt:this.U.nt.value,dt:this.dt});return}catch(x){this.pe=1;console.error('post.js',x)}this.plain(w,h)}
  // запасне малювання без постобробки: лінійна ціль, тоді плівка AgX на екран
  plain(w,h){const r=this.r;if(!this.hd){this.hd=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:this.small?2:4});this.fq=new T.Scene();const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:this.hd.texture}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);\n#include <tonemapping_fragment>\nvec3 c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.22),0.);gl_FragColor.rgb=mix(c,c*c*(3.-2.*c),.28);\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;this.fq.add(m);this.fc=new T.Camera()}
    if(this.hd.width!=w||this.hd.height!=h)this.hd.setSize(w,h);r.setRenderTarget(this.hd);r.render(this.s,this.orb);r.setRenderTarget(null);r.render(this.fq,this.fc)}

  /* ---------- пласкі доповнення: глибина землі, рамка квартири, маршрут ---------- */
  plane(){const M=new T.MeshBasicMaterial({colorWrite:false,fog:false});M.defines={NO_RL:''};const m=this.pz=new T.Mesh(new T.BufferGeometry(),M);m.renderOrder=-29;m.frustumCulled=false;m.position.y=this.small?-.25:-.1;this.s.add(m);this.land(0,0,1)}   // глибина землі пишеться першою: пласкі шари звіряються з нею, тому дорогу за пагорбом не видно крізь пагорб
  land(x,y,all){const o=this.ld;if(!all&&o&&hypot(o.cx-x,o.cy-y)<300)return;const m=RL.mesh(x,y,this.small);if(m===o)return;this.ld=m;const g=new T.BufferGeometry();g.setAttribute('position',m.pos);g.setIndex(new T.BufferAttribute(m.I,1));this.pz.geometry.dispose();this.pz.geometry=g;this.E.land(m);this.rev++}
  tagMesh(){const u={uE:this.eg,uPx:this.px,uNt:this.U.nt,uLt:this.U.lit,uSk:this.U.sk},G=this.tag=new T.Group();G.visible=false;G.matrixAutoUpdate=true;
    /* шматок фасаду з двома вікнами квартири: розміри й місця з плану, тому рамка й вид із кімнати не сперечаються */
    const g=new T.PlaneGeometry(7.4,2.72).rotateY(PI).translate(0,1.42,0),m=new T.MeshLambertMaterial({color:'#fff'});m.defines={NO_RL:''};m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvp=vec2(position.x+3.7,position.y-.06);');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vp;uniform float uNt,uLt,uE;uniform vec3 uSk;float bx(vec2 p,vec4 b,float w){vec2 a=smoothstep(b.xy-w,b.xy+w,p)*(1.-smoothstep(b.zw-w,b.zw+w,p));return a.x*a.y;}`).replace('#include <color_fragment>',`#include <color_fragment>
float w=max(length(fwidth(vp))*.5,.004);vec4 A=vec4(.65,.05,3.35,2.38),B=vec4(5.,.80,6.8,2.38);float o=max(bx(vp,A,w),bx(vp,B,w)),g=0.;for(int i=0;i<3;i++){float x=.65+float(i)*.9;g=max(g,bx(vp,vec4(x+.07,.13,x+.83,2.30),w));}for(int i=0;i<2;i++){float x=5.+float(i)*.9;g=max(g,bx(vp,vec4(x+.07,.88,x+.83,2.30),w));}
vec2 q=vp.x<4.?(vp-A.xy)/(A.zw-A.xy):(vp-B.xy)/(B.zw-B.xy);diffuseColor.rgb=mix(vec3(.60,.545,.455)*(.94+.06*step(.02,fract(vp.y*1.4))),vec3(.62,.61,.585),o);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05),g);float cu=smoothstep(.30,.18,min(q.x,1.-q.x));vec3 wm=mix(vec3(1.,.66,.33),vec3(1.,.80,.56),cu)*(.55+.55*q.y+.35*cu);`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=g*(wm*uE*mix(.05,mix(.012,1.05,uLt),uNt)+uSk*.03*(1.-uNt));')};
    const p=new T.Mesh(g,m);p.receiveShadow=true;p.layers.set(2);G.add(p);
    /* рамка: у світі 14 см, але ніколи не тонша за два пікселі */
    const P=[],D=[],I=[],x=3.82,y0=-.08,y1=2.9,c=[[-x,y0],[x,y0],[x,y1],[-x,y1]];for(let i=0;i<4;i++)for(const s of[-1,1]){P.push(c[i][0],c[i][1],-.05);D.push(sgn(c[i][0])*s,(i>1?1:-1)*s,s)}for(let i=0;i<4;i++){const a=i*2,b=(i+1)%4*2;I.push(a,a+1,b,b,a+1,b+1)}
    const f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(P,3));f.setAttribute('dr',new T.Float32BufferAttribute(D,3));f.setIndex(I);const fm=new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:'attribute vec3 dr;uniform float uPx;varying float vs;void main(){vs=dr.z;vec4 p=modelViewMatrix*vec4(position,1.);float w=max(.13,-p.z*uPx*2.5);p=modelViewMatrix*vec4(position+vec3(dr.xy*w,0.),1.);p.xyz*=1.-1.5/max(length(p.xyz),6.);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float uE,uNt;varying float vs;void main(){float k=smoothstep(.84,.66,abs(vs));gl_FragColor=vec4(mix(vec3(.030,.018,.008),vec3(1.,.36,.004)*mix(1.25,1.2,uNt),max(k,uNt*.35))*uE,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}),fr=new T.Mesh(f,fm);fr.layers.set(2);fr.renderOrder=1;fr.frustumCulled=false;G.add(fr);this.s.add(G)}
  wayMesh(){const u={uE:this.eg,uPx:this.px,uT:this.U.T,uN:{value:1},uO:{value:0},uL:{value:1},uNt:this.U.nt,...RL.U},vs=RL.GL+RL.GB+`attribute vec4 a;attribute vec2 b;uniform float uPx,uN;varying vec2 q;varying float vw,vp;void main(){vec3 p=vec3(a.x,.04+rl(a.xy),a.y);float d=distance(cameraPosition,p),w=max(1.15,d*uPx*3.6);vp=d*uPx;vw=w;q=vec2(b.x*w,b.y);p.xz+=a.zw*b.x*w;p.y=.04+rl(p.xz);gl_Position=rlB(viewMatrix*vec4(p,1.));}`,
      fs=k=>`uniform float uE,uT,uO,uL,uNt;varying vec2 q;varying float vw,vp;void main(){float x=abs(q.x),e=max(vp,fwidth(x))*.75,L=max(7.,vp*46.),f=fract(q.y/L-uT*.42),in_=1.-smoothstep(vw*.62-e,vw*.62+e,x);vec3 c=mix(vec3(2.35,2.25,2.08)*mix(1.,.30,uNt),vec3(.055,.047,.038),in_);float h=smoothstep(.0,.05,f)*(1.-smoothstep(.20,.42,f))*in_*(1.-smoothstep(vw*.20,vw*.40,x));c=mix(c,vec3(2.5,1.15,.12),h);float a=(1.-smoothstep(vw-e*1.6,vw,x))*uO;${k?'float g=fract(q.y/max(3.2,vp*15.));a*=.42*smoothstep(.0,.08,g)*(1.-smoothstep(.50,.58,g))*in_;c=mix(vec3(.10,.085,.07),vec3(2.2,1.2,.3),h);':''}if(a<.004)discard;gl_FragColor=vec4(c*uE,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
    const B={side:T.DoubleSide,uniforms:u,vertexShader:vs,depthWrite:false,fog:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor},g=new T.BufferGeometry(),a=new T.Mesh(g,new T.ShaderMaterial({...B,depthTest:false,fragmentShader:fs(0)})),b=new T.Mesh(g,new T.ShaderMaterial({...B,transparent:true,depthTest:true,depthFunc:T.GreaterDepth,fragmentShader:fs(1)}));
    a.renderOrder=-4;b.renderOrder=2;const d=new T.BufferGeometry();d.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));d.setIndex([0,1,2,0,2,3]);const du=this.du={uNt:this.U.nt,uE:this.eg,uPx:this.px,uT:this.U.T,uC:{value:V3()},uO:u.uO,...RL.U},dm=k=>new T.ShaderMaterial({...B,uniforms:du,transparent:!!k,depthTest:!!k,depthFunc:k?T.GreaterDepth:T.LessEqualDepth,vertexShader:RL.GL+RL.GB+'uniform vec3 uC;uniform float uPx;varying vec2 q;varying float r,vp;void main(){float d=distance(cameraPosition,uC);vp=d*uPx;r=max(2.1,vp*8.5);q=position.xy*r*2.1;vec3 w=uC+vec3(q.x,.05,q.y);w.y=.05+rl(w.xz);gl_Position=rlB(viewMatrix*vec4(w,1.));}',
      fragmentShader:`uniform float uE,uT,uO,uNt;varying vec2 q;varying float r,vp;void main(){float d=length(q),e=vp*.8,t=fract(uT*.42);float a=1.-smoothstep(r-e,r+e,d),k=1.-smoothstep(r*.70-e,r*.70+e,d),i=1.-smoothstep(r*.30-e,r*.30+e,d);vec3 c=mix(mix(vec3(2.4,2.3,2.1),vec3(.055,.047,.038),k),vec3(2.4,2.3,2.1),i);float w=r*(1.+t),o=(1.-smoothstep(vp*.8,vp*2.2,abs(d-w)))*(1.-t)*.5;c=mix(vec3(.055,.047,.038),c,a)*mix(1.,.5,uNt);a=max(a,o)*uO${k?'*.4':''};if(a<.004)discard;gl_FragColor=vec4(c*uE,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
    const e=new T.Mesh(d,dm(0)),f=new T.Mesh(d,dm(1));e.renderOrder=-3.9;f.renderOrder=2;this.wy=[a,b,e,f];for(const m of this.wy){m.frustumCulled=false;m.layers.set(2);m.visible=false;this.s.add(m)}this.wu=u}
  route(L){if(L===this.wl)return;this.wl=L;for(const m of this.wy)m.visible=!!(L&&L.length>1);if(!L||L.length<2)return;const p=[];for(const q of L){const o=p[p.length-1];if(!o||hypot(q[0]-o[0],q[1]-o[1])>.4)p.push(q)}
    /* роги трохи заокруглюємо, інакше широка стрічка ламається */
    let P=[p[0]];for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],l=hypot(b[0]-a[0],b[1]-a[1]),m=hypot(c[0]-b[0],c[1]-b[1]),k=min(3.5,l*.45,m*.45),A=[b[0]+(a[0]-b[0])/l*k,b[1]+(a[1]-b[1])/l*k],B=[b[0]+(c[0]-b[0])/m*k,b[1]+(c[1]-b[1])/m*k];for(let j=0;j<=4;j++){const t=j/4,u=1-t;P.push([A[0]*u*u+2*b[0]*t*u+B[0]*t*t,A[1]*u*u+2*b[1]*t*u+B[1]*t*t])}}P.push(p[p.length-1]);
    const n=P.length,a=new Float32Array(n*8),b=new Float32Array(n*4),I=[];let s=0;for(let i=0;i<n;i++){const q=P[max(0,i-1)],c=P[i],d=P[min(n-1,i+1)];let x=d[0]-q[0],y=d[1]-q[1];const l=hypot(x,y)||1;x/=l;y/=l;if(i)s+=hypot(c[0]-q[0],c[1]-q[1]);for(const k of[0,1]){a.set([c[0],-c[1],-y,-x],(i*2+k)*4);b.set([k?1:-1,s],(i*2+k)*2)}if(i)I.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3));g.setAttribute('a',new T.BufferAttribute(a,4));g.setAttribute('b',new T.BufferAttribute(b,2));g.setIndex(I);this.wy[0].geometry.dispose();this.wy[0].geometry=this.wy[1].geometry=g;const z=P[n-1];this.du.uC.value.set(z[0],RL.h(z[0],z[1]),-z[1]);this.wu.uO.value=1}

  /* ---------- що під курсором ---------- */
  hover(b){this.U.hov.value=b?b.id:-1;if(b||!this.hp)this.V.hover(null);this.hp=0}
  select(b){this.U.sel.value=b?b.id:-1}
  // найближчий будинок на промені: по клітинках 50 м, перетин із самим контуром і дахом
  cast(ox,oy,oz,dx,dy,dz,lim){const G=this.G,S=50;let hm=20;for(const v of[this.tallest()])hm=v;let t=oz>hm?dz<0?(oz-hm)/-dz:1e9:0,end=lim;if(t>=end)return null;let i=floor((ox+dx*t)/S),j=floor((oy+dy*t)/S);const si=dx>0?1:-1,sj=dy>0?1:-1,ti=abs(dx)<1e-9?1e9:S/abs(dx),tj=abs(dy)<1e-9?1e9:S/abs(dy);let ni=abs(dx)<1e-9?1e9:((i+(dx>0?1:0))*S-ox)/dx,nj=abs(dy)<1e-9?1e9:((j+(dy>0?1:0))*S-oy)/dy,B=null,bt=end;const seen=new Set();
    for(let k=0;k<400&&t<bt;k++){for(const b of G.grid.get(i+','+j)||[]){if(seen.has(b))continue;seen.add(b);const bz=RL.base(b),H=this.H.top(b)+bz,lw=b.m?b.m+bz:-1e9,X=[];for(const r of b.r)for(let a=0,c=r.length-1;a<r.length;c=a++){const x1=r[c][0]-ox,y1=r[c][1]-oy,ex=r[a][0]-r[c][0],ey=r[a][1]-r[c][1],d=dx*ey-dy*ex;if(abs(d)<1e-12)continue;const u=(x1*dy-y1*dx)/d;if(u<0||u>=1)continue;X.push((x1*ey-y1*ex)/d)}
        X.sort((p,q)=>p-q);for(let a=0;a+1<X.length;a+=2){const t0=max(X[a],0),t1=X[a+1];if(t1<=0||t0>=bt)continue;const z0=oz+dz*t0,z1=oz+dz*t1;if(z0<=H&&z0>=lw){bt=t0;B=b;break}if(z0>H&&z1<H){const q=(oz-H)/-dz;if(q<bt){bt=q;B=b}break}}}
      if(ni<nj){t=ni;ni+=ti;i+=si}else{t=nj;nj+=tj;j+=sj}}
    return B&&{b:B,t:bt}}
  tallest(){const G=this.G;if(this.hn!=G.B.length){this.hn=G.B.length;this.ht=12;for(const b of G.B)this.ht=max(this.ht,(b.H||b.h)+8+RL.base(b))}return this.ht}
  pick(nx,ny){const G=this.G,o=this.orb;if(!G||!this.up)return null;const p=o.position,v=V3(nx,ny,.5).unproject(o).sub(p).normalize(),ray=new T.Ray(p,v),st=this.V.pick(ray),g=RL.ray(p.x,p.y,p.z,v.x,v.y,v.z),h=this.cast(p.x,-p.z,p.y,v.x,-v.z,v.y,min(6000,g)),t=h?h.t:g;this.hp=0;
    const H=this.hm;let home=1e9;if(H&&this.tag.visible){const a=H.az*R,n=V3(sin(a),0,-cos(a)),c=this.tag.position,k=v.dot(n);if(k<-.02){const q=V3().subVectors(c,p).dot(n)/k,w=p.clone().addScaledVector(v,q),e=max(.15,q*this.px.value*5),X=(w.x-c.x)*cos(a)+(w.z-c.z)*sin(a),Y=w.y-c.y;if(abs(X)<3.9+e&&Y>-.1-e&&Y<2.95+e)home=q}}
    if(st&&st.dist<t+2&&st.dist<home){this.V.hover(st.stop);this.hp=1;return{stop:st.stop}}if(home<=t+2.2)return{home:true};if(t>6000)return null;const x=p.x+v.x*t,y=-(p.z+v.z*t);return h?{b:h.b,x,y}:{x,y}}
}
const sgn=x=>x<0?-1:1;
function*none(){return null}
