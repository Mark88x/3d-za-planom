// Небо: кольори за висотою сонця, хмари, що пливуть, зорі
import * as T from 'three';
export const C=h=>new T.Color(h),ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export function ramp(L,x){let i=0;while(i<L.length-2&&x>L[i+1][0])i++;const a=L[i],b=L[i+1],t=ss(a[0],b[0],x);return C(a[1]).lerp(C(b[1]),t)}
export const TOP=[[-18,'#0a1226'],[-10,'#182a52'],[-4,'#3a5688'],[2,'#5b82b0'],[12,'#5a93c8'],[40,'#4a8fd0']],HOR=[[-18,'#141d36'],[-10,'#34406a'],[-5,'#8a6d86'],[-1,'#e09a7c'],[3,'#f4c08e'],[9,'#ecdcc6'],[20,'#dbe8f0'],[45,'#d3e6f4']],
 SUN=[[-1,'#ff7a35'],[4,'#ffab66'],[12,'#ffdcae'],[30,'#fff1dc']],CLO=[[-18,'#1b2543'],[-9,'#3f4870'],[-4,'#a9738a'],[0,'#f0a07e'],[5,'#ffd9b4'],[14,'#fff4e8'],[40,'#ffffff']],CLS=[[-18,'#10182e'],[-9,'#2a3358'],[-4,'#5b4d74'],[1,'#a37b8c'],[7,'#b3aeb9'],[25,'#b9c8d6']];
export const FBM=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*vn(p);p=m*p;a*=.5;}return s;}
vec4 clouds(vec2 p,float t,float cov){vec2 q=p+vec2(t*.016,0.);vec2 w=vec2(fbm(q*.9+3.1),fbm(q*.9+7.7+t*.006));float d=fbm(q*1.5+w*.9);float a=smoothstep(1.-cov,1.-cov+.26,d);float l=fbm(q*1.5+w*.9+vec2(-.12,.16));return vec4(a,clamp(.5+(d-l)*3.2,0.,1.),0.,0.);}`;
export const skyU=()=>({t:{value:C('#fff')},h:{value:C('#fff')},sc:{value:C('#fff')},cl:{value:C('#fff')},cs:{value:C('#fff')},g:{value:0},n:{value:0},T:{value:0},d:{value:new T.Vector3()},cov:{value:.50}});
export function setSky(U,alt){U.t.value.copy(ramp(TOP,alt));U.h.value.copy(ramp(HOR,alt));U.sc.value.copy(ramp(SUN,alt));U.cl.value.copy(ramp(CLO,alt));U.cs.value.copy(ramp(CLS,alt));U.g.value=ss(-6,1,alt);U.n.value=1-ss(-14,-7,alt)}
export const skyMat=U=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:U,vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 t,h,d,sc,cl,cs;uniform float g,n,T,cov;${FBM}
void main(){vec3 q=normalize(v);float y=max(q.y,0.);vec3 c=mix(h,t,pow(smoothstep(0.,.60,y),.60));float a=max(dot(q,d),0.);c+=sc*(pow(a,40.)*.20+pow(a,6.)*.14)*g;
vec4 k=clouds(q.xz/(y+.14)*.62,T,cov);float ka=k.x*smoothstep(.015,.16,q.y)*.92;c+=sc*(pow(a,1400.)*9.+pow(a,300.)*.8)*g*(1.-ka*.9)*smoothstep(-.05,.02,q.y);
vec3 f=floor(q*190.);float z=h1(f.xy+f.z*1.7);c+=n*step(.9972,z)*smoothstep(.03,.25,q.y)*.6*(1.-smoothstep(.1,.45,length(fract(q*190.)-.5)))*(1.-ka);
c=mix(c,mix(cs,cl,k.y)+sc*pow(a,10.)*.35*g,ka);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
// смуга неба для шкали часу: сонце стоїть там, де його тримають
export const stripMat=(U,X)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...U,...X},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 u;uniform vec3 t,h,sc,cl,cs;uniform float g,n,T,asp,hz;uniform vec2 sp;${FBM}
void main(){float y=max(u.y-hz,0.)/(1.-hz);vec3 c=mix(h,t,pow(smoothstep(0.,1.,y),.7));vec2 e=(u-sp)*vec2(asp,1.);float r=length(e);c+=sc*(exp(-r*r*60.)*.45+exp(-r*2.6)*.30)*g;
vec2 p=vec2((u.x-.5)*asp*1.5,1.7/(y+.42));vec4 k=clouds(vec2(p.x*(.55+p.y*.22),p.y*1.5),T*2.6,.50);float ka=k.x*smoothstep(.0,.25,y)*.85;
vec2 f=floor(u*vec2(asp,1.)*150.);c+=n*step(.9965,h1(f))*.55*(1.-ka)*smoothstep(.1,.4,y);
c+=sc*smoothstep(.050,.044,r)*2.2*g*step(hz-.06,sp.y);c=mix(c,mix(cs,cl,k.y)+sc*exp(-r*3.)*.25*g,ka*(1.-.55*exp(-r*r*90.)*g));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
