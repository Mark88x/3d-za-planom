// Кімната з живим світлом: шари з Blender (денне світло, лампи, відбите сонце) складаються в браузері, сонце й тіні рахуються за годиною
import * as T from 'three';
import {ramp,ss,C} from './sky.js?v=4';
const R=Math.PI/180,WL={x:[.65,3.35],z:[.05,2.38],sh:[.72,1.38,2.62,3.32]},WB={x:[5,6.8],z:[.8,2.38],sh:[5,5.56,6.30,6.82]};
const INFO={living:[WL,'living'],tv:[WL,'living'],kitchen:[WL,'living'],win:[{...WL,sh:[.72,.96,3.06,3.32]},'living'],bed:[WB,'bed'],bath:[null,null]};
const OLD={r:[.66,.61,.53],b:[.335,.345,.285],g:[.80,.775,.725],l:[.56,.505,.43]};
const FS=`precision highp float;varying vec2 u;uniform sampler2D tA,tC,tN,tD,tL,tB,tM,tX;uniform highp sampler2D tS;uniform vec3 cam,fw,D,cA,cL,cB,cS,k1,k2,k3;uniform vec4 W,sh;uniform vec2 xf;uniform float ar,sy,iv,has,ka,kl,kb,xg,lod,gl;uniform mat4 SM;uniform vec2 ext;
vec3 dg(sampler2D t,float k){return pow(texture2D(t,u).rgb,vec3(2.2))*k;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float sr(float x){float e=.05;return smoothstep(sh.x-e,sh.x+e,x)*(1.-smoothstep(sh.y-e,sh.y+e,x))+smoothstep(sh.z-e,sh.z+e,x)*(1.-smoothstep(sh.w-e,sh.w+e,x));}
void main(){vec3 mk=texture2D(tM,u).rgb;vec3 tint=mix(vec3(1.),k1,mk.r)*mix(vec3(1.),k2,mk.g)*mix(vec3(1.),k3,mk.b);vec3 c=dg(tL,kl)*cL*tint;
if(has>.5){vec4 q=texture2D(tD,u);float d=(floor(q.r*255.+.5)*16.+floor(q.g*255.+.5)/16.)/4095.*10.;vec3 rt=vec3(fw.y,-fw.x,0.),dir=fw+rt*((u.x-.5)*iv)+vec3(0,0,1)*(((u.y-.5)*ar+sy)*iv),P=cam+dir*d,N=normalize(texture2D(tN,u).rgb*2.-1.);float shr=0.;if(dir.y>.02){vec3 Q=cam+dir*((-.09-cam.y)/dir.y);if(P.y>-.24&&sr(Q.x)>.5&&Q.z>.02&&Q.z<2.6)shr=1.;}if(shr>.5&&dir.y>.02)P=cam+dir*((-.09-cam.y)/dir.y);
c+=dg(tA,ka)*cA*tint+dg(tB,kb)*cB*tint;
if(dot(cS,vec3(1.))>.001&&D.y>.01&&(q.b<.98||shr>.5)){float cu=step(-.26,P.y)*(1.-step(-.022,P.y))*step(W.x-.45,P.x)*(1.-step(W.y+.45,P.x));if(shr>.5)cu=1.;float nl=cu>.5?(.42*D.y+.10)*(shr>.5?1.:.18+.80*abs(dot(N,D))):max(dot(N,D),0.);
 vec3 O=P+N*mix(.028,0.,cu);float t=max(-O.y/D.y,0.);vec2 H=O.xz+D.xz*t;float pn=shr>.5?.045:cu>.5?.03:.004+t*.010;float v=smoothstep(W.x-pn,W.x+pn,H.x)*(1.-smoothstep(W.y-pn,W.y+pn,H.x))*smoothstep(W.z-pn,W.z+pn,H.y)*(1.-smoothstep(W.w-pn,W.w+pn,H.y));
 if(v*nl>.001){vec4 s=SM*vec4(O,1.);vec3 z=s.xyz*.5+.5;float bi=mix(.0018,.016,cu),a=ign(gl_FragCoord.xy)*6.283,bs=0.,bn=0.;
  for(int i=0;i<10;i++){float r=sqrt((float(i)+.5)/10.),w=float(i)*2.4+a;float e=texture2D(tS,z.xy+vec2(cos(w),sin(w))*r*.045/ext).r;if(e<z.z-bi){bs+=z.z-e;bn+=1.;}}
  if(shr<.5){float rad=bn>0.?clamp(bs/bn*16.*.011,.007,.05):.007,o=0.;for(int i=0;i<20;i++){float r=sqrt((float(i)+.5)/20.),w=float(i)*2.4+a;o+=step(z.z-bi,texture2D(tS,z.xy+vec2(cos(w),sin(w))*r*rad/ext).r);}v*=o/20.;}
  float ts=max((-.09-O.y)/D.y,0.);v*=O.y<-.09?mix(1.,.42,sr(O.x+D.x*ts)):1.;c+=(shr>.5?vec3(.70,.69,.66)*(1.-q.b):dg(tC,1.)*tint)*cS*nl*v;}}
if(q.b>.004){vec2 e=vec2(dir.x,dir.z)/max(dir.y,.05)/xf*.5+.5;vec3 x=vec3(0.);float g=ign(gl_FragCoord.xy)*6.283,rr=lod*.0016;for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.),w=float(i)*2.4+g;x+=min(textureLod(tX,clamp(e+vec2(cos(w),sin(w))*r*rr,.002,.998),lod*.55).rgb,vec3(14.));}x/=8.;vec3 hz=textureLod(tX,clamp(e,.03,.97),6.).rgb;c+=mix(x,hz,smoothstep(.46,.5,max(abs(e.x-.5),abs(e.y-.5))))*q.b*xg;c+=hz*gl*(1.-q.b)*.0;}}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
gl_FragColor.rgb=max(mix(vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))),gl_FragColor.rgb,1.16),0.);
#include <colorspace_fragment>
vec3 z=gl_FragColor.rgb;gl_FragColor.rgb=mix(z,z*z*(3.-2.*z),.30)+(ign(gl_FragCoord.xy+7.)-.5)/255.;}`;
export class Room{
  constructor(r,world,small,base='i/'){this.r=r;this.w=world;this.base=base;this.set={};this.geo={};const n=small?1024:2048;const dt=new T.DepthTexture(n,n,T.UnsignedIntType);this.rt=new T.WebGLRenderTarget(n,n,{depthTexture:dt,minFilter:T.NearestFilter,magFilter:T.NearestFilter});this.sc=new T.Scene();this.lc=new T.OrthographicCamera(-1,1,1,-1,.1,16.1);this.lc.up.set(0,0,1);this.sm=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false}));this.sm.frustumCulled=false;this.sc.add(this.sm);
    const v=x=>({value:x}),V=()=>v(new T.Vector3(1,1,1)),K=()=>v(C('#fff'));this.U={tA:v(null),tC:v(null),tN:v(null),tD:v(null),tL:v(null),tB:v(null),tM:v(null),tX:v(world.rt.texture),tS:v(dt),cam:V(),fw:V(),D:V(),cA:K(),cL:K(),cB:K(),cS:K(),k1:V(),k2:V(),k3:V(),W:v(new T.Vector4()),sh:v(new T.Vector4()),xf:v(new T.Vector2()),ar:v(.7),sy:v(0),iv:v(1),has:v(1),ka:v(1),kl:v(1),kb:v(1),xg:v(1),lod:v(1),gl:v(0),SM:v(new T.Matrix4()),ext:v(new T.Vector2(3,3))};
    this.q=new T.Scene();const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:this.U,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false,depthWrite:false}));m.frustumCulled=false;this.q.add(m);this.qc=new T.Camera();this.meta=fetch(base+'rooms.json',{cache:'no-cache'}).then(r=>r.json())}
  tex(n,near){return new Promise((ok,no)=>new T.TextureLoader().load(this.base+n+'.webp',t=>{t.colorSpace=T.NoColorSpace;t.generateMipmaps=!near;t.minFilter=near?T.NearestFilter:T.LinearMipmapLinearFilter;t.magFilter=near?T.NearestFilter:T.LinearFilter;ok(t)},undefined,no))}
  async mesh(n){return this.geo[n]??=(async()=>{const b=await(await fetch(this.base+n+'.bin')).arrayBuffer(),h=new Uint32Array(b,0,2),q=new Uint16Array(b,8,h[0]*3),P=new Float32Array(h[0]*3),o=8+q.byteLength+(4-q.byteLength%4)%4;const lo=[-1,-8,-.5],sz=[10,10,4];for(let i=0;i<q.length;i++)P[i]=lo[i%3]+q[i]/65535*sz[i%3];const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(new Uint32Array(b,o,h[1]),1));return g})()}
  load(n){return this.set[n]??=(async()=>{const M=(await this.meta)[n],[w,g]=INFO[n],L=n=='bath'?['l','m']:['a','c','n','d','l','b','m'];const t=await Promise.all(L.map(k=>this.tex(n+'_'+k,k=='d')));return this.set[n].v={M,w,g:g&&await this.mesh(g),t:Object.fromEntries(L.map((k,i)=>[k,t[i]]))}})().catch(e=>{delete this.set[n];throw e})}
  ready(n){return this.set[n]&&this.set[n].v}
  // стан: rel — азимут сонця від фасаду, alt — висота, hv — чи не закривають будинки (0..1), col — кольори, month
  draw(n,s,w,h){const S=this.ready(n);if(!S)return false;const{M,t}=S,U=this.U,r=this.r;for(const[k,v]of Object.entries({tA:t.a,tC:t.c,tN:t.n,tD:t.d,tL:t.l,tB:t.b,tM:t.m}))U[k].value=v||t.l;U.has.value=t.a?1:0;U.ar.value=M.ar;U.sy.value=M.sh;U.iv.value=36/M.lens;U.ka.value=M.ka||0;U.kl.value=M.kl;U.kb.value=M.kb||0;U.cam.value.set(...M.cam);U.fw.value.set(M.to[0]-M.cam[0],M.to[1]-M.cam[1],0).normalize();
    const a=s.alt,D=U.D.value.set(Math.sin(s.rel*R)*Math.cos(a*R),Math.cos(s.rel*R)*Math.cos(a*R),Math.sin(a*R)),day=ss(-7,16,a),lamp=t.a?1-ss(-6,-.3,a):1,front=ss(-.5,1,D.y);
    const eA=.004+.02*ss(-12,-3,a)+(.16*ss(-7,2,a)+.82*ss(-1,26,a))*(.72+.28*front),es=S.w?s.hv*ss(-.2,6,a)*(2.1+6.4*ss(3,24,a)):0,eL=lamp*.16/M.ml;
    U.cA.value.copy(ramp([[-14,'#5f7fd0'],[-5,'#a9b0e6'],[-1,'#e8d2cc'],[5,'#f9ece0'],[14,'#ffffff']],a)).multiplyScalar(eA);U.cL.value.setScalar(eL);const sc=ramp([[0,'#ff8a45'],[4,'#ffac66'],[12,'#ffd2a0'],[30,'#fff0dc']],a);
    const win=S.w?(S.w.x[1]-S.w.x[0])*(S.w.z[1]-S.w.z[0])/6.3:0,bo=es*Math.max(D.y,0)*win;U.cS.value.copy(sc).multiplyScalar(es*.80);U.cB.value.copy(sc).multiplyScalar(bo*(M.kb?.095/M.kb:0));
    const I=(M.ma||0)*eA+M.ml*eL+(M.kb?bo*.095/M.kb*M.mb*.8:0);const ex=(.37-.10*lamp*(t.a?1:.4))*Math.pow(I/.3,.12)/(I+.0015);for(const k of['cA','cL','cS','cB'])U[k].value.multiplyScalar(ex);U.xg.value=(n=='win'?1:.92)*(1-.12*lamp);U.lod.value=n=='win'?.7:1.5;
    const tn=(K,o,c)=>{const v=c?C(c):null;v?K.value.set(v.r/o[0],v.g/o[1],v.b/o[2]):K.value.set(1,1,1)};tn(U.k1,n=='bed'?OLD.b:OLD.r,s.col[n=='bed'?'b':'r']);tn(U.k2,OLD.g,s.col.g);tn(U.k3,OLD.l,s.col.l);
    if(t.a){const e=this.w.ext,v=Math.tan(e.fov*R/2);U.xf.value.set(v*e.aspect,v)}
    if(S.w){const q=S.w;U.W.value.set(...q.x,...q.z);U.sh.value.set(...q.sh);if(es>.001&&D.y>.01){const key=[S.g.id,s.rel.toFixed(2),a.toFixed(2),q.x[0]].join();if(this.key!=key){this.key=key;this.sm.geometry=S.g;const c=this.lc,m=new T.Vector3((q.x[0]+q.x[1])/2,0,(q.z[0]+q.z[1])/2);c.position.copy(m).addScaledVector(D,4);c.lookAt(m);c.updateMatrixWorld();const I=c.matrixWorldInverse;let X=0,Y=0;for(const x of q.x)for(const z of q.z){const p=new T.Vector3(x,0,z).applyMatrix4(I);X=Math.max(X,Math.abs(p.x));Y=Math.max(Y,Math.abs(p.y))}X+=.1;Y+=.1;c.left=-X;c.right=X;c.top=Y;c.bottom=-Y;c.updateProjectionMatrix();U.SM.value.multiplyMatrices(c.projectionMatrix,I);U.ext.value.set(2*X,2*Y);r.setRenderTarget(this.rt);r.clear();r.render(this.sc,c);r.setRenderTarget(null)}}}
    r.toneMappingExposure=1;r.setViewport(0,0,w,h);r.setScissor(0,0,w,h);r.render(this.q,this.qc);return true}
}
