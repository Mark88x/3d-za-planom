// Постобробка виду району: сцена → HDR-ціль зі згладжуванням → затінення в кутах (GTAO) → м'яке сяйво → AgX, спокійна корекція, дизеринг → екран.
// Затінення рахується в меншій роздільності сталим візерунком 4×4, який розмиття гасить без решти: ні шуму, ні накопичення між кадрами, тож за камерою нічого не повзе.
// Темнішає лише розсіяне світло: частку прямого сонця в кожній точці видно з карти тіней, яку двигун уже намалював, тому сонячні місця лишаються чистими.
// Цілі спільні для всіх розмірів кадру: менший кадр займає кут більшої цілі, а зайву пам'ять віддаємо, коли розмір устоявся. Перевиділення буває лише всередині кадру, тож нічого не блимає.
import * as T from 'three';
const VS='void main(){gl_Position=vec4(position.xy,0.,1.);}',lum=c=>c.r*.2126+c.g*.7152+c.b*.0722;

/* ---------- глибина в менший розмір: з клітинки беремо найближче, щоб тонке не зникало й не блимало ---------- */
const DEP=`uniform sampler2D tD;uniform vec2 uZ;uniform ivec2 uL;uniform vec4 uV,uU;
float D(ivec2 p){return texelFetch(tD,min(p,uL),0).r;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy)*K;float d=1.;for(int j=0;j<K;j+=J)for(int i=0;i<K;i+=J)d=min(d,D(p+ivec2(i,j)));
float z=uZ.x/(uZ.y-d);vec3 v=vec3(gl_FragCoord.xy*uV.xy+uV.zw,-1.);float k=dot(uU.xyz,v);if(k<0.&&uU.w>0.)z=min(z,-uU.w/k);
gl_FragColor=vec4(z,0.,0.,1.);}`;

/* ---------- затінення: GTAO у просторі камери, нормаль відновлено з глибини з того боку, де поверхня продовжується ---------- */
// УВАГА: world.js (join) підміняє тут шматок від cmp() до sun() своїми каскадами тіней і доповнює lights(): назви cmp, sun(vec3 P), m.ao, u.uE, lights не міняти
const GTAO=`#include <packing>
uniform sampler2D tZ,tS0,tS1,tS2;uniform ivec2 uM;uniform vec4 uV,uU,uR,uE;uniform vec3 uSd;uniform mat4 uS[3];uniform int uN;uniform float uFar;
const float PI=3.14159265;
float Z(ivec2 p){return texelFetch(tZ,clamp(p,ivec2(0),uM),0).r;}
vec3 P3(ivec2 p,float z){return vec3((vec2(p)+.5)*uV.xy+uV.zw,-1.)*z;}
float un;                                                               // найгірше відхилення глибини від площини, м: у листі велике з усіх боків, на стінах і дахах майже нуль
vec3 side(ivec2 p,ivec2 e,float z,vec3 P){float l=Z(p-e),r=Z(p+e),L=Z(p-2*e),R=Z(p+2*e);ivec2 a=p-e,b=p+e;
float x=any(lessThan(a,ivec2(0)))?1e9:abs(2./l-1./L-1./z),y=any(greaterThan(b,uM))?1e9:abs(2./r-1./R-1./z);un=max(un,min(x,y)*z*z);return x<y?P-P3(a,l):P3(b,r)-P;}
float cmp(sampler2D t,ivec2 i,float z){return step(z,unpackRGBAToDepth(texelFetch(t,i,0)));}
float pcf(sampler2D t,vec3 c){vec2 q=c.xy*vec2(textureSize(t,0))-.5,f=fract(q);ivec2 i=ivec2(floor(q)),o=ivec2(1,0);return mix(mix(cmp(t,i,c.z),cmp(t,i+o.xy,c.z),f.x),mix(cmp(t,i+o.yx,c.z),cmp(t,i+o.xx,c.z),f.x),f.y);}
bool ins(vec3 c){vec2 e=abs(c.xy-.5);return max(e.x,e.y)<.495&&c.z<1.;}
float sun(vec3 P){vec4 w=vec4(P,1.);if(uN>0){vec3 c=(uS[0]*w).xyz;if(ins(c))return pcf(tS0,c);}if(uN>1){vec3 c=(uS[1]*w).xyz;if(ins(c))return pcf(tS1,c);}if(uN>2){vec3 c=(uS[2]*w).xyz;if(ins(c))return pcf(tS2,c);}return 1.;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float z=Z(p);if(z>uFar){gl_FragColor=vec4(1.,0.,0.,1.);return;}
un=0.;vec3 P=P3(p,z),V=normalize(-P),N=normalize(cross(side(p,ivec2(1,0),z,P),side(p,ivec2(0,1),z,P)));if(dot(N,V)<0.)N=-N;
float rp=uR.x*uR.y/z,rm=min(rp,uR.z),R=uR.x*rm/rp,a=0.;
float nA=(float(((p.x+p.y)&3)*4+(p.x&3))+.5)/16.,nS=(float((p.y-p.x)&3)+.5)/4.;
for(int s=0;s<SL;s++){float f=(float(s)+nA)*PI/float(SL);vec2 o=vec2(cos(f),sin(f));vec3 d=vec3(o,0.),od=d-dot(d,V)*V,ax=normalize(cross(od,V)),pn=N-ax*dot(N,ax);
 float pl=length(pn),cn=clamp(dot(pn,V)/pl,0.,1.),n=sign(dot(od,pn))*acos(cn),l0=cos(n+PI*.5),l1=cos(n-PI*.5),h0=l0,h1=l1;
 for(int j=0;j<ST;j++){float t=(float(j)+nS)/float(ST);vec2 e=o*(t*sqrt(t)*rm+1.);ivec2 q=ivec2(floor(gl_FragCoord.xy+e));vec3 v;float g;
  if(all(greaterThanEqual(q,ivec2(0)))&&all(lessThanEqual(q,uM))){v=P3(q,Z(q))-P;g=length(v);h0=max(h0,mix(l0,dot(v,V)/g,clamp((1.-g/R)*1.7,0.,1.)));}
  q=ivec2(floor(gl_FragCoord.xy-e));if(all(greaterThanEqual(q,ivec2(0)))&&all(lessThanEqual(q,uM))){v=P3(q,Z(q))-P;g=length(v);h1=max(h1,mix(l1,dot(v,V)/g,clamp((1.-g/R)*1.7,0.,1.)));}}
 float b0=-acos(clamp(h1,-1.,1.)),b1=acos(clamp(h0,-1.,1.));a+=pl*(2.*cn+2.*(b0+b1)*sin(n)-cos(2.*b0-n)-cos(2.*b1-n))*.25;}
a=clamp(a/float(SL),0.,1.);a=mix(1.,a,smoothstep(1.2,4.,rp));
float nl=max(dot(N,uSd),0.),es=nl>0.?uE.x*nl*sun(P+N*uE.w):0.,ea=mix(uE.z,uE.y,.5+.5*dot(N,uU.xyz));
gl_FragColor=vec4(a,es/max(es+ea,1e-4),0.,1.-smoothstep(.7,2.5,un/(z*uV.x+.02)));}`;

/* ---------- розмиття 5+5: ваги ½ 1 1 1 ½ точно гасять візерунок із кроком 4; нахил поверхні враховано, тож ореолів нема; крони усереднюємо ширше ---------- */
const BLUR=`uniform sampler2D tA,tZ;uniform ivec2 uX,uM;
float Z(ivec2 p){return texelFetch(tZ,clamp(p,ivec2(0),uM),0).r;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float z=Z(p),l=Z(p-uX),r=Z(p+uX),g=abs(l-z)<abs(r-z)?z-l:r-z,s,w=1.,o=0.;vec4 A=texelFetch(tA,p,0);s=A.r;for(int i=-2;i<3;i++)o+=texelFetch(tA,clamp(p+uX*i,ivec2(0),uM),0).a*.2;float k=1./(.3+.0035*z+.6*abs(g)+5.*(1.-smoothstep(.35,.9,o)));
for(int i=-2;i<3;i++){if(i==0)continue;ivec2 q=clamp(p+uX*i,ivec2(0),uM);float e=(i*i>1?.5:1.)*clamp(1.6-abs(Z(q)-z-g*float(i))*k,0.,1.);s+=e*texelFetch(tA,q,0).r;w+=e;}s/=w;float b=s;
#ifdef LAST
s=mix(1.,s,mix(.24,1.,smoothstep(.35,.9,o)));s=clamp(s,0.,1.);b=s=pow(s,1.35);s=A.g+(1.-A.g)*s;
#endif
gl_FragColor=vec4(s,A.g,b,o);}`;

/* ---------- сяйво: лише те, що яскравіше за поріг на екрані ---------- */
const PRE=`uniform sampler2D tC;uniform vec2 uI,uK;uniform vec4 uG;
vec3 S(vec2 p){return min(texture2D(tC,min(p,uK)*uI).rgb*uG.x,vec3(40.));}
void main(){vec2 p=gl_FragCoord.xy*4.;vec4 s=vec4(0.);for(int i=0;i<4;i++){vec3 c=S(p+vec2(i&1,i>>1)*2.-1.);float w=1./(1.+max(c.r,max(c.g,c.b))*.25);s+=vec4(c,1.)*w;}
vec3 c=s.rgb/s.w;float l=max(c.r,max(c.g,c.b)),k=clamp(l-uG.y+uG.z,0.,2.*uG.z);k=max(k*k/(4.*uG.z+1e-4),l-uG.y);gl_FragColor=vec4(c*k/max(l,1e-4),1.);}`;
const DOWN=`uniform sampler2D tB;uniform vec2 uI,uK;vec3 S(vec2 p){return texture2D(tB,min(p,uK)*uI).rgb;}
void main(){vec2 p=gl_FragCoord.xy*2.;gl_FragColor=vec4((S(p)*4.+S(p+vec2(1.5,.5))*2.+S(p+vec2(-.5,1.5))*2.+S(p+vec2(-1.5,-.5))*2.+S(p+vec2(.5,-1.5))*2.)/12.,1.);}`;
const UP=`uniform sampler2D tB;uniform vec2 uI,uK;uniform float uW;vec3 S(vec2 p){return texture2D(tB,clamp(p,vec2(.5),uK)*uI).rgb;}
void main(){vec2 p=gl_FragCoord.xy*.5;vec3 c=S(p)*4.;c+=(S(p+vec2(1.,0.))+S(p-vec2(1.,0.))+S(p+vec2(0.,1.))+S(p-vec2(0.,1.)))*2.;c+=S(p+1.)+S(p-1.)+S(p+vec2(1.,-1.))+S(p+vec2(-1.,1.));gl_FragColor=vec4(c/16.*uW,uW);}`;

/* ---------- останній прохід ---------- */
const AGX=T.ShaderChunk.tonemapping_pars_fragment.replace('uniform float toneMappingExposure;','#define toneMappingExposure 1.');   // та сама крива, що в three: кімнати й район в одній гамі
const OUT=AGX+`
uniform sampler2D tC,tD,tA,tZ,tB;uniform vec2 uZ,uO,uI,uK,uF;uniform ivec2 uL,uM;uniform vec4 uG,uQ,uV,uU;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 oetf(vec3 c){return mix(1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
vec3 glow(vec2 p){vec2 q=p-.5,i=floor(q),f=q-i,f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,a=i+w1/g0-.5,b=i+w3/g1+1.5;
#define B(x,y) texture2D(tB,clamp(vec2(x,y),vec2(.5),uK)*uI).rgb
return(B(a.x,a.y)*g0.x+B(b.x,a.y)*g1.x)*g0.y+(B(a.x,b.y)*g0.x+B(b.x,b.y)*g1.x)*g1.y;}
void main(){vec2 fc=gl_FragCoord.xy-uO;ivec2 p=ivec2(fc);vec3 c=texelFetch(tC,p,0).rgb;c=max(c,vec3(0.));float a=1.;
#ifdef AO
float z=uZ.x/(uZ.y-texelFetch(tD,p,0).r);vec3 v=vec3(fc*uV.xy+uV.zw,-1.);float t=dot(uU.xyz,v);if(t<0.&&uU.w>0.)z=min(z,-uU.w/t);
if(uQ.x>0.&&z<uF.y){vec2 h=fc/float(K)-.5,f=fract(h);ivec2 i=ivec2(floor(h));float s=0.,w=0.,k=1./(.25+5.*(1.-smoothstep(.35,.9,texelFetch(tA,clamp(p/K,ivec2(0),uM),0).a))+2.5*z*z*uV.y*float(K)/max(uU.w,8.)+.002*z),near=1e9,na=1.;
 for(int j=0;j<4;j++){ivec2 o=ivec2(j&1,j>>1),q=clamp(i+o,ivec2(0),uM);float A=texelFetch(tA,q,0).r,e=abs(texelFetch(tZ,q,0).r-z)*k,b=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)*max(0.,1.-e*e*.25);s+=A*b;w+=b;if(e<near){near=e;na=A;}}
 a=mix(na,s/max(w,1e-4),smoothstep(0.,.05,w));float y=max(c.r,max(c.g,c.b))*uG.x;a=mix(1.,a,uQ.x*(1.-smoothstep(uF.x,uF.y,z))*(1.-smoothstep(1.4,3.5,y)));}
#endif
#if DBG==1
gl_FragColor=vec4(oetf(vec3(a)),1.);return;
#elif DBG>2
gl_FragColor=texelFetch(tA,p/K,0);gl_FragColor=vec4(oetf(vec3(DBG==3?gl_FragColor.b:DBG==4?gl_FragColor.g:gl_FragColor.a)),1.);return;
#endif
c*=a*uG.x;
#ifdef GLOW
vec3 g=glow(fc*.25);c+=g*uQ.y;
#if DBG==2
gl_FragColor=vec4(oetf(g*uQ.y),1.);return;
#endif
#endif
c=AgXToneMapping(c);
#ifdef GRADE
float m1=max(c.r,max(c.g,c.b)),y=dot(c,vec3(.2126,.7152,.0722)),st=(m1-min(c.r,min(c.g,c.b)))/max(m1,1e-4),gn=clamp((c.g-max(c.r*1.02,c.b))/max(m1,1e-4)*5.,0.,1.);   // насичене вже не підсилюємо, зелень тихіша
c=max(mix(vec3(y),c,mix(1.27-.27*uQ.z,1.-.08*uQ.z,smoothstep(.30,.80,st))*(1.-.17*gn)),0.);c=oetf(c);c+=(.72-.40*uQ.z)*c*(1.-c)*(2.*c-uQ.w);   // удень S-крива сильніша, ніж у кімнатах: згори серпанок з'їдає контраст; уночі темне не чавимо
y=dot(c,vec3(.299,.587,.114));c*=mix(vec3(.982,.997,1.022),vec3(1.012,1.,.984),smoothstep(.12,.78,y));
#else
c=oetf(c);
#endif
gl_FragColor=vec4(c+(h1(fc+.5)+h1(fc+91.7)-1.)/255.,1.);
#ifdef EDGE
gl_FragColor.a=dot(c,vec3(.299,.587,.114));
#endif
}`;

/* ---------- краї: злиття семплів у HDR лишає сходинки між яскравим і темним, а контраст їх підкреслює. FXAA бачить уже готову картинку й торкається лише справжніх країв ---------- */
const EDGE=`uniform sampler2D tL;uniform vec2 uI,uK,uO;uniform vec3 uT;
vec4 S(vec2 p){return texture2D(tL,clamp(p,vec2(.5),uK)*uI);}
void main(){vec2 p=gl_FragCoord.xy-uO,X=vec2(1.,0.),Y=vec2(0.,1.);vec4 M=S(p);float m=M.a,n=S(p+Y).a,s=S(p-Y).a,e=S(p+X).a,w=S(p-X).a,hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),r=hi-lo;gl_FragColor=vec4(M.rgb,1.);
if(r<max(uT.x,hi*uT.y))return;float nw=S(p+Y-X).a,ne=S(p+Y+X).a,sw=S(p-Y-X).a,se=S(p-Y+X).a,b=clamp(abs((2.*(n+s+e+w)+nw+ne+sw+se)/12.-m)/r,0.,1.);b=b*b*(3.-2.*b);b*=b*uT.z;
bool H=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e)>=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);float la=H?s:w,lb=H?n:e,ga=abs(la-m),gb=abs(lb-m),g=max(ga,gb)*.25,av=.5*(m+(ga>=gb?la:lb));
vec2 o=(H?Y:X)*(ga>=gb?-1.:1.),d=H?X:Y,c=p+o*.5;float t0=1.,t1=1.,l0=S(c-d).a-av,l1=S(c+d).a-av;bool f0=abs(l0)>=g,f1=abs(l1)>=g;
for(int i=0;i<N;i++){float q=i<2?1.:i<4?2.:i<6?4.:8.;if(!f0){t0+=q;l0=S(c-d*t0).a-av;f0=abs(l0)>=g;}if(!f1){t1+=q;l1=S(c+d*t1).a-av;f1=abs(l1)>=g;}if(f0&&f1)break;}
bool ok=((t0<t1?l0:l1)<0.)!=(m-av<0.);gl_FragColor=vec4(S(p+o*max(ok?.5-min(t0,t1)/(t0+t1):0.,b)).rgb,1.);}`;

const mx=(p,k)=>p[0]+(p[1]-p[0])*k;
export class Post{
  constructor(renderer,{small=false}={}){
    this.r=renderer;this.small=!!small;this.K=small?4:2;this.ao=1;this.glow=1;this.grade=1;this.edge=1;this.dbg=0;this.W=this.H=this.w=this.h=0;this.calm=0;this.fr=0;this.can=!!renderer.getContext().getExtension('EXT_color_buffer_float');
    this.look={thr:[1.5,.50],knee:[.45,.25],glow:[small?0:.10,1.05],wide:[.55,.64],piv:[.90,.26],rad:4.5,edge:[.05,.14,.55]};   // [день, ніч]: поріг і м'якість сяйва, його сила й ширина, опора контрасту; радіус затінення, м
    const V2=T.Vector2,V4=T.Vector4,u=this.u={tC:{value:null},tD:{value:null},tZ:{value:null},tA:{value:null},tB:{value:null},uZ:{value:new V2()},uL:{value:new V2()},uM:{value:new V2()},uVf:{value:new V4()},uVh:{value:new V4()},uU:{value:new V4()},uO:{value:new V2()},
      uF:{value:new V2()},uG:{value:new V4(1,1.2,.5,0)},uQ:{value:new V4()},uFar:{value:1e4},uR:{value:new V4()},uE:{value:new V4()},uSd:{value:new T.Vector3()},uS:{value:[0,1,2].map(()=>new T.Matrix4())},uN:{value:0},tS0:{value:null},tS1:{value:null},tS2:{value:null}};
    const m=(n,f,x={},d={},o={})=>new T.ShaderMaterial({name:'пост-'+n,vertexShader:VS,fragmentShader:f,uniforms:x,defines:d,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,...o}),K=this.K,v2=()=>({value:new V2()});
    this.m={dep:m('глибина',DEP,{tD:u.tD,uZ:u.uZ,uL:u.uL,uV:u.uVh,uU:u.uU},{K,J:K>2?1:1}),
      ao:m('затінення',GTAO,{tZ:u.tZ,tS0:u.tS0,tS1:u.tS1,tS2:u.tS2,uM:u.uM,uV:u.uVh,uU:u.uU,uR:u.uR,uE:u.uE,uSd:u.uSd,uS:u.uS,uN:u.uN,uFar:u.uFar},{SL:small?1:2,ST:small?3:4}),
      bx:m('розмиття-1',BLUR,{tA:{value:null},tZ:u.tZ,uX:{value:new V2(1,0)},uM:u.uM}),by:m('розмиття-2',BLUR,{tA:{value:null},tZ:u.tZ,uX:{value:new V2(0,1)},uM:u.uM},{LAST:1}),
      pre:m('яскраве',PRE,{tC:u.tC,uI:v2(),uK:v2(),uG:u.uG}),down:m('вниз',DOWN,{tB:{value:null},uI:v2(),uK:v2()}),up:m('вгору',UP,{tB:{value:null},uI:v2(),uK:v2(),uW:{value:1}},{},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,transparent:true}),
      out:m('екран',OUT,{tC:u.tC,tD:u.tD,tA:u.tA,tZ:u.tZ,tB:u.tB,uZ:u.uZ,uO:u.uO,uI:v2(),uK:v2(),uF:u.uF,uL:u.uL,uM:u.uM,uG:u.uG,uQ:u.uQ,uV:u.uVf,uU:u.uU},{K,DBG:0,AO:1,GLOW:1,GRADE:1}),
      edge:m('краї',EDGE,{tL:{value:null},uI:v2(),uK:v2(),uO:u.uO,uT:{value:new T.Vector3()}},{N:small?3:7})};
    const g=this.g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.q=new T.Mesh(g,this.m.out);this.q.frustumCulled=false;this.c=new T.Camera();this.v=new V4();this.d=new T.Vector3();this.lt=[];
  }
  /* ---------- цілі ---------- */
  fit(w,h){const S=this.small;let W=this.W,H=this.H;if(w<=W&&h<=H){if(w!=this.w||h!=this.h){this.w=w;this.h=h;this.calm=0}else if((w<W||h<H)&&++this.calm>90){W=w;H=h}}else{W=Math.max(w,W);H=Math.max(h,H);this.calm=0;this.w=w;this.h=h}
    if(W==this.W&&H==this.H)return;this.W=W;this.H=H;const K=this.K,a=Math.ceil(W/K),b=Math.ceil(H/K);
    if(!this.t){const h16={type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter},nr={depthBuffer:false,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter},R=(x,y,o)=>new T.WebGLRenderTarget(x,y,o),t=this.t={};
      t.c=R(W,H,{type:T.HalfFloatType,samples:S?2:4,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)});
      if(this.can){t.z=R(a,b,{...nr,format:T.RedFormat,type:T.FloatType});t.a=R(a,b,nr);t.b=R(a,b,nr)}
      t.l=R(W,H,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
      t.g=[];for(let i=0;i<(S?3:5);i++)t.g.push(R(Math.ceil(W/4/2**i),Math.ceil(H/4/2**i),h16))}
    else{const t=this.t;t.c.setSize(W,H);t.l.setSize(W,H);if(t.z){t.z.setSize(a,b);t.a.setSize(a,b);t.b.setSize(a,b)}t.g.forEach((q,i)=>q.setSize(Math.ceil(W/4/2**i),Math.ceil(H/4/2**i)))}}
  area(t,w,h){t.viewport.set(0,0,w,h);t.scissor.set(0,0,w,h);t.scissorTest=w<t.width||h<t.height;return t}
  pass(m,t,w,h){this.q.material=m;this.r.setRenderTarget(this.area(t,w,h));this.r.render(this.q,this.c)}
  /* ---------- світло сцени: сонце з картами тіней і небо ---------- */
  lights(s,cam){if(this.sc!=s||this.fr++%60==0){this.sc=s;this.lt=[];s.traverse(o=>{if(o.isLight)this.lt.push(o)})}const u=this.u,d=this.d;let e=0,sk=0,gr=0,n=0,best=null;
    for(const l of this.lt){if(!l.visible||!l.intensity)continue;const k=lum(l.color)*l.intensity;if(l.isHemisphereLight){sk+=k;gr+=lum(l.groundColor)*l.intensity}else if(l.isAmbientLight){sk+=k;gr+=k}else if(l.isDirectionalLight&&k>e){e=k;best=l}}
    if(best){u.uSd.value.setFromMatrixPosition(best.matrixWorld).sub(d.setFromMatrixPosition(best.target.matrixWorld)).normalize();
      const L=this.lt.filter(l=>l.isDirectionalLight&&l.visible&&l.castShadow&&l.shadow.map&&l.intensity&&d.setFromMatrixPosition(l.matrixWorld).sub(this.v3??=new T.Vector3().setFromMatrixPosition(l.target.matrixWorld)).normalize().dot(u.uSd.value)>.999).sort((a,b)=>a.shadow.camera.right-b.shadow.camera.right);
      u.uSd.value.transformDirection(cam.matrixWorldInverse);if(this.r.shadowMap.type!=T.VSMShadowMap)for(const l of L.slice(0,3)){u.uS.value[n].multiplyMatrices(l.shadow.matrix,cam.matrixWorld);u['tS'+n].value=l.shadow.map.texture;n++}}
    u.uN.value=n;u.uE.value.set(e,Math.max(sk,.01),Math.max(gr,.01),.45)}
  debug(v=0){if(this.dbg==v)return;this.dbg=v;this.m.out.defines.DBG=v;this.m.out.needsUpdate=true}
  flag(k,v){const d=this.m.out.defines;if(!!d[k]==!!v)return;if(v)d[k]=1;else delete d[k];this.m.out.needsUpdate=true}

  modes(){this.flag('AO',this.ao&&this.can);this.flag('GLOW',this.glow);this.flag('GRADE',this.grade);this.flag('EDGE',this.edge&&!this.dbg)}
  // скласти шейдери наперед і не зупиняючи сторінку; не покликали — складуться в першому кадрі
  async warm(){const r=this.r,M=this.m,to=r.getRenderTarget(),L=[],go=m=>{const s=new T.Scene();s.add(new T.Mesh(this.g,m));L.push(r.compileAsync(s,this.c))};if(!this.t)this.fit(64,64);this.modes();try{r.setRenderTarget(this.t.l);for(const k in M)if(k!='edge')go(M[k]);r.setRenderTarget(null);go(M.edge)}finally{r.setRenderTarget(to)}await Promise.all(L);return this}
  // що б не сталось у сцені, малювальник повертається сторінці таким, яким був
  render(scene,cam,w,h,o={}){const r=this.r,to=r.getRenderTarget(),ac=r.autoClear,ar=r.info.autoReset;try{this.draw(scene,cam,w,h,o,to)}finally{r.setRenderTarget(to);r.autoClear=ac;r.info.autoReset=ar}}
  draw(scene,cam,w,h,{exposure,nt=0},to){
    const r=this.r,u=this.u,M=this.m,k=this.look;exposure??=r.toneMappingExposure;if(r.info.autoReset)r.info.reset();r.info.autoReset=false;r.autoClear=true;this.fit(w,h);const t=this.t,K=this.K;
    r.setRenderTarget(this.area(t.c,w,h));r.render(scene,cam);
    const ao=this.ao&&this.can,P=cam.projectionMatrix.elements,f=cam.far,n=cam.near,fg=scene.fog,a=Math.ceil(w/K),b=Math.ceil(h/K);
    u.tC.value=t.c.texture;u.tD.value=t.c.depthTexture;u.uL.value.set(w-1,h-1);u.uM.value.set(a-1,b-1);u.uZ.value.set(f*n/(f-n),f/(f-n));u.uG.value.set(exposure,mx(k.thr,nt),mx(k.knee,nt),0);
    u.uVf.value.set(2/w/P[0],2/h/P[5],(P[8]-1)/P[0],(P[9]-1)/P[5]);u.uVh.value.set(2*K/w/P[0],2*K/h/P[5],(P[8]-1)/P[0],(P[9]-1)/P[5]);
    const q=cam.matrixWorldInverse.elements;u.uU.value.set(q[4],q[5],q[6],cam.matrixWorld.elements[13]);
    if(fg?.isFog)u.uF.value.set(fg.near,Math.min(fg.near+(fg.far-fg.near)*.75,f*.9));else if(fg?.isFogExp2)u.uF.value.set(.3/fg.density,1.4/fg.density);else u.uF.value.set(f*.3,f*.6);u.uFar.value=u.uF.value.y;
    if(ao){this.lights(scene,cam);u.uR.value.set(k.rad,h*P[5]*.5/K,this.small?14:46,0);this.pass(M.dep,t.z,a,b);u.tZ.value=t.z.texture;this.pass(M.ao,t.a,a,b);M.bx.uniforms.tA.value=t.a.texture;this.pass(M.bx,t.b,a,b);M.by.uniforms.tA.value=t.b.texture;this.pass(M.by,t.a,a,b);u.tA.value=t.a.texture}
    const gs=this.glow*mx(k.glow,nt);if(gs>.004){const G=t.g,N=G.length,sz=G.map((_,i)=>[Math.ceil(w/4/2**i),Math.ceil(h/4/2**i)]),src=(m,q,x,y)=>{if(m.uniforms.tB)m.uniforms.tB.value=q.texture;m.uniforms.uI.value.set(1/q.width,1/q.height);m.uniforms.uK.value.set(x-.5,y-.5)};
      src(M.pre,t.c,w,h);this.pass(M.pre,G[0],...sz[0]);for(let i=1;i<N;i++){src(M.down,G[i-1],...sz[i-1]);this.pass(M.down,G[i],...sz[i])}
      r.autoClear=false;for(let i=N-2;i>=0;i--){src(M.up,G[i+1],...sz[i+1]);M.up.uniforms.uW.value=mx(k.wide,nt);this.pass(M.up,G[i],...sz[i])}u.tB.value=G[0].texture;M.out.uniforms.uI.value.set(1/G[0].width,1/G[0].height);M.out.uniforms.uK.value.set(sz[0][0]-.5,sz[0][1]-.5)}
    u.uQ.value.set(ao?+this.ao:0,gs>.004?gs:0,nt,mx(k.piv,nt));if(!u.tB.value)u.tB.value=t.g[0].texture;this.modes();
    r.autoClear=false;if(this.edge&&!this.dbg){u.uO.value.set(0,0);this.pass(M.out,t.l,w,h);const e=M.edge.uniforms;e.tL.value=t.l.texture;e.uI.value.set(1/t.l.width,1/t.l.height);e.uK.value.set(w-.5,h-.5);e.uT.value.fromArray(k.edge);this.q.material=M.edge}else this.q.material=M.out;
    r.setRenderTarget(to);r.getCurrentViewport(this.v);u.uO.value.set(this.v.x,this.v.y);r.render(this.q,this.c);
  }
  dispose(){const t=this.t;if(t){t.c.depthTexture.dispose();for(const q of[t.c,t.l,t.z,t.a,t.b,...t.g])q?.dispose();this.t=null}for(const k in this.m)this.m[k].dispose();this.g.dispose();this.W=this.H=0}
}
