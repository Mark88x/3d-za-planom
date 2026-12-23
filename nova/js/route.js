// Дорога пішки: граф стежок, тротуарів і вулиць із плиток карти, один прохід Дейкстри від квартири, далі кожен заклад лише читає свою відстань.
// Плитки спрощують геометрію: перехрестя часто не має спільної вершини, стежка закінчується посеред чужої лінії. Тому стики шукаємо самі: кінець на лінії, перетин на одному рівні, обірвана стежка біля дороги.
// Під'їзд невідомий, тож з будинку виходимо з обох боків навпроти квартири й далі вздовж стін. Граф будується порціями по кілька мілісекунд, вид за цей час не завмирає.
import {Slice} from './geo.js';
const FAR=2600,CS=20,BAD=new Set(['motorway','rail','transit']),V=80;
const cost=r=>r.sub=='steps'?1.25:({path:1,track:1.02,service:1.02,minor:1.03,tertiary:1.1,secondary:1.22,primary:1.35,trunk:1.9})[r.c]||1.05;
const walkable=r=>!BAD.has(r.c)&&r.sub!='corridor'&&!(r.ac=='no'&&!/yes|designated|permissive/.test(r.ft||''))&&r.ft!='no'&&r.ft!='private'&&!(r.sub=='cycleway'&&r.ft=='no');
const key=(i,j)=>(i+4e4)*1e5+j;

export class Walk{
  constructor(G){this.G=G;this.src=null;this.D=new WeakMap();this.ready=this.grow()}
  grow(){                                                               // перебудувати граф (після load або more); старий працює, доки новий не готовий
    const run=async()=>{const g=await build(this.G,!!this.g);this.g=g;this.D=new WeakMap();if(this.src)this.from(...this.src);return this};
    return this.job=(this.job||Promise.resolve()).then(run,run)}
  /* ---------- вихід із будинку або вхід до закладу ---------- */
  near(x,y,max){                                                        // найближча лінія, до якої звідси можна дійти, не проходячи крізь будинки
    const g=this.g,L=[];if(!g)return null;for(let r=CS;;r=Math.min(max,r*2.2)){L.length=0;const seen=new Set();for(let i=Math.floor((x-r)/CS);i<=Math.floor((x+r)/CS);i++)for(let j=Math.floor((y-r)/CS);j<=Math.floor((y+r)/CS);j++){const l=g.H.get(key(i,j));if(l)for(const s of l){if(seen.has(s))continue;seen.add(s);if(g.isle[g.comp[g.A[s]]])continue;const q=proj(g,s,x,y);if(q.d<=r)L.push(q)}}
      L.sort((a,b)=>a.d-b.d);let n=0;for(const q of L){if(n++>7)break;if(!this.wall(x,y,q.X,q.Y))return q}if(r>=max)return null}}
  wall(x,y,X,Y,a=.6){const L=Math.hypot(X-x,Y-y),n=Math.ceil(L/1.7);for(let i=0;i<=n;i++){const t=i/(n||1);if(t*L<a&&i)continue;if((1-t)*L<.4)break;const b=this.G.inside(x+(X-x)*t,y+(Y-y)*t);if(b&&b.m<2.4)return b}return null}
  yard(x,y,b,n){                                                        // точка в замкненому дворі (школа, крамниця за аркою): вхід крізь той будинок, що стоїть між нею й дорогою
    const q=proj1(this.g,x,y,250);if(!q)return[];const w=n<2&&this.wall(x,y,q.X,q.Y);if(w&&w!=b){const o=this.doors(x,y,w,false,n+1);if(o.length)return o}
    return[{q,m:q.d*1.25,p:[[x,y],[q.X,q.Y]],blind:q.d>70}]}
  doors(x,y,b,home,n=0){
    const G=this.G,o=[];if(!b){for(const max of[60,220]){const q=this.near(x,y,max);if(q){o.push({q,m:q.d,p:[[x,y],[q.X,q.Y]]});break}}return o.length?o:this.yard(x,y,null,n)}
    const R=ring(b);let N=R.length;if(!N)return o;const D=new Float64Array(N).fill(1e9),Pv=new Int32Array(N).fill(-1),free=R.map(p=>{const q=G.inside(p[0],p[1]);return!q||q.m>=2.4});
    // двері: точка стіни навпроти й точка по той бік будинку (глибокий будинок наскрізь не проходять); для закладу дальній бік коштує своєї глибини
    let k=-1,d=1e9;for(let i=0;i<N;i++)if(free[i]){const e=Math.hypot(R[i][0]-x,R[i][1]-y);if(e<d){d=e;k=i}}if(k<0)return home||n?o:this.yard(x,y,b,n);D[k]=0;const nx=R[k][2],ny=R[k][3];let k2=-1,d2=1e9;
    for(let i=0;i<N;i++)if(free[i]&&R[i][2]*nx+R[i][3]*ny<-.5){const vx=R[i][0]-R[k][0],vy=R[i][1]-R[k][1],e=Math.abs(vx*ny-vy*nx)*2+Math.hypot(vx,vy);if(e<d2){d2=e;k2=i}}
    if(k2>=0)D[k2]=home?Math.max(0,Math.hypot(R[k2][0]-R[k][0],R[k2][1]-R[k][1])-18):Math.max(0,Math.hypot(R[k2][0]-x,R[k2][1]-y)-d);
    for(let it=0;it<2;it++){for(let i=0;i<2*N;i++){const a=i%N,c=(a+1)%N,L=Math.hypot(R[c][0]-R[a][0],R[c][1]-R[a][1]);if(free[a]&&free[c]&&D[a]+L<D[c]){D[c]=D[a]+L;Pv[c]=a}}for(let i=2*N;i>0;i--){const a=i%N,c=(a+N-1)%N,L=Math.hypot(R[c][0]-R[a][0],R[c][1]-R[a][1]);if(free[a]&&free[c]&&D[a]+L<D[c]){D[c]=D[a]+L;Pv[c]=a}}}
    const lim=home?1e9:45,Q=this.g.nq,mem=Q.get(b)||Q.set(b,[{},{},{}]).get(b);for(let mi=0;mi<3;mi++){const max=[35,90,220][mi],m=mem[mi];for(let i=0;i<N;i++){if(!free[i]||D[i]>lim)continue;const q=m[i]===undefined?m[i]=this.near(R[i][0],R[i][1],max):m[i];if(!q)continue;const p=[[q.X,q.Y]];for(let j=i;j>=0;j=Pv[j])p.push([R[j][0],R[j][1]]);o.push({q,m:D[i]+q.d,p:p.reverse()})}if(o.length)break}
    if(!o.length)o.push(...this.yard(R[k][0],R[k][1],b,n))
    // один вхід на одну ділянку лінії вистачить
    const M=new Map();for(const e of o){const u=e.q.s+':'+Math.round(e.q.t*e.q.L/6),w=M.get(u);if(!w||w.m>e.m)M.set(u,e)}
    const l=[...M.values()].sort((a,b)=>a.m-b.m).slice(0,home?40:8);l.R=R;l.D=D;l.Pv=Pv;l.free=free;return l}
  /* ---------- один прохід від квартири ---------- */
  from(x,y,b){
    this.src=[x,y,b];const g=this.g;if(!g)return;const n=g.X.length,C=this.C&&this.C.length>=n?this.C.fill(1e9):(this.C=new Float64Array(n).fill(1e9)),M=this.M&&this.M.length>=n?this.M:(this.M=new Float64Array(n)),T=this.T&&this.T.length>=n?this.T:(this.T=new Float64Array(n)),P=new Int32Array(n);    // попередники щоразу нові: старі рядки списку й далі вміють показати свою лінію
    const h=heap();this.S=this.doors(x,y,b,true);this.snap={g,P,S:this.S};this.S.forEach((e,i)=>{for(const[v,l]of ends(g,e.q)){const c=e.m*1.06+l*g.W[e.q.s];if(c<C[v]){C[v]=c;M[v]=e.m+l;T[v]=e.m+l*g.K[e.q.s];P[v]=-2-i;h.push(c,v)}}});
    while(h.n){const c=h.top(),v=h.pop();if(c>C[v])continue;if(M[v]>FAR+300)continue;for(let k=g.off[v];k<g.off[v+1];k++){const u=g.to[k],e=c+g.len[k]*g.wt[k];if(e<C[u]){C[u]=e;M[u]=M[v]+g.len[k];T[u]=T[v]+g.len[k]*g.tm[k];P[u]=v;h.push(e,u)}}}
  }
  prep(list){                                                           // заздалегідь знайти входи всіх закладів, порціями
    return this.ready.then(async()=>{const sl=new Slice(6);for(const p of list){this.enter(p.x,p.y,p.b,p);if(sl.due)await sl.go()}})}
  enter(x,y,b,o){if(!o)return this.doors(x,y,b);let d=this.D.get(o);if(!d)this.D.set(o,d=this.doors(x,y,b));return d}
  to(x,y,b,o){                                                          // відстань, хвилини й сама лінія; o — об'єкт, за яким запам'ятати вхід
    const g=this.g,s=this.src;if(!s)return{m:0,min:1,ok:false,path:[]};const air=Math.hypot(x-s[0],y-s[1]);
    const none=()=>({m:air*1.35,min:mins(air*1.35),ok:false,path:[[s[0],s[1]],[x,y]]});if(!g||!this.S||!this.S.length)return none();
    if(b&&b==s[2]&&this.S.R){const R=this.S.R,D=this.S.D;let k=-1,c=1e9;for(let i=0;i<R.length;i++){const e=D[i]+Math.hypot(R[i][0]-x,R[i][1]-y);if(D[i]<1e8&&e<c){c=e;k=i}}if(k>=0){const p=[];for(let j=k;j>=0;j=this.S.Pv[j])p.push([R[j][0],R[j][1]]);const m=Math.max(5,c);return{m,min:mins(m),ok:true,path:[...p.reverse(),[x,y]],same:true}}}
    let B=null;for(const e of this.enter(x,y,b,o)){
      for(const[v,l]of ends(g,e.q)){const c=this.C[v]+l*g.W[e.q.s]+e.m*1.06;if(this.C[v]<1e8&&(!B||c<B.c))B={c,m:this.M[v]+l+e.m,t:this.T[v]+l*g.K[e.q.s]+e.m,v,e}}
      if(air<400)for(const a of this.S)if(a.q.s==e.q.s){const l=Math.abs(a.q.t-e.q.t)*e.q.L,c=(a.m+e.m)*1.06+l*g.W[e.q.s];if(!B||c<B.c)B={c,m:a.m+l+e.m,t:a.m+l*g.K[e.q.s]+e.m,a,e}}}
    if(!B)return none();
    return new Res(this,B)}
  line(B,{g,P,S}){
    const tail=B.e.p.map(p=>[p[0],p[1]]).reverse(),L=[];let i;
    if(B.a)i=B.a;else{let v=B.v;while(v>=0){L.push([g.X[v],g.Y[v]]);v=P[v]}i=S[-2-v]}
    return tidy([...i.p,...L.reverse(),...tail],this)}
}
class Res{#w;#B;#l;#k;constructor(w,B){this.m=B.m;this.min=mins(B.t);this.ok=B.m<=FAR+400&&!B.e.blind;this.#w=w;this.#B=B;this.#k=w.snap}get path(){return this.#l??=this.#w.line(this.#B,this.#k)}}      // лінія складається, коли її вперше питають
const mins=m=>Math.max(1,Math.round(m/V));

/* ---------- дрібна геометрія ---------- */
function ring(b){                                                       // обхід будинку: точки за метр від стіни, не рідше ніж кожні 12 м; [x,y,нормаль]
  if(b._rg)return b._rg;const r=b.r[0],o=[];let A=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];A+=p[0]*q[1]-q[0]*p[1]}const s=A>0?1:-1;
  for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);if(L<.8)continue;const nx=dy/L*s,ny=-dx/L*s,n=Math.max(1,Math.ceil(L/12));for(let k=0;k<=n;k++){if(n>1||k!=1||L<4)o.push([p[0]+dx*k/n+nx,p[1]+dy*k/n+ny,nx,ny]);else o.push([p[0]+dx+nx,p[1]+dy+ny,nx,ny])}if(n<2&&L>=4)o.splice(-1,0,[p[0]+dx/2+nx,p[1]+dy/2+ny,nx,ny])}
  return b._rg=o}
function proj(g,s,x,y){const a=g.A[s],b=g.Bn[s],ax=g.X[a],ay=g.Y[a],dx=g.X[b]-ax,dy=g.Y[b]-ay,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/q)):0,X=ax+dx*t,Y=ay+dy*t;return{s,t,X,Y,d:Math.hypot(X-x,Y-y),L:Math.sqrt(q)}}
function proj1(g,x,y,r){let b=null;for(let i=Math.floor((x-r)/CS);i<=Math.floor((x+r)/CS);i++)for(let j=Math.floor((y-r)/CS);j<=Math.floor((y+r)/CS);j++)for(const s of g.H.get(key(i,j))||[]){if(g.isle[g.comp[g.A[s]]])continue;const q=proj(g,s,x,y);if(!b||q.d<b.d)b=q}return b&&b.d<r?b:null}
const ends=(g,q)=>[[g.A[q.s],q.t*q.L],[g.Bn[q.s],(1-q.t)*q.L]];
function tidy(p,w){                                                     // прибрати повтори, «шпичаки» і дрібні зубці, не заходячи в будинки
  let o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(l[0]-q[0],l[1]-q[1])>.35)o.push(q)}
  for(let k=0;k<4;k++){let ch=false;for(let i=1;i<o.length-1;i++){const a=o[i-1],b=o[i],c=o[i+1],ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-b[0],vy=c[1]-b[1],U=Math.hypot(ux,uy),W=Math.hypot(vx,vy),cs=(ux*vx+uy*vy)/(U*W||1),h=Math.abs(ux*vy-uy*vx)/(Math.hypot(ux+vx,uy+vy)||1);
      if(h<.45&&cs>0||(cs<-.6&&Math.min(U,W)<14||cs<.45&&Math.min(U,W)<2.6)&&!w.wall(a[0],a[1],c[0],c[1],.3)){o.splice(i,1);ch=true;i--}}if(!ch)break}
  return o}
function heap(){const K=[],I=[];return{get n(){return K.length},top:()=>K[0],push(k,v){let i=K.length;K.push(k);I.push(v);while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];I[i]=I[p];i=p}K[i]=k;I[i]=v},pop(){const r=I[0],k=K.pop(),v=I.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];I[i]=I[c];i=c}K[i]=k;I[i]=v}return r}}}

/* ---------- побудова графа ---------- */
async function build(G,soft){
  const sl=new Slice(6,soft),X=[],Y=[],ids=new Map(),S=[],H=new Map(),t0=performance.now();                 // S: відрізки {a,b,l — лінія, k — рівень}
  const node=(x,y,lv)=>{const k=Math.round(x*4)+'_'+Math.round(y*4)+(lv||'');let i=ids.get(k);if(i===undefined){i=X.length;X.push(x);Y.push(y);ids.set(k,i)}return i};
  const lines=[];for(const r of G.roads)if(walkable(r))lines.push(r);for(const q of G.plaza||[])if(q.k=='ped'||q.k=='platform')for(const r of q.r)lines.push({c:'path',sub:'pedestrian',l:[...r,r[0]],ly:q.ly,ring:1});
  const E=[];for(let li=0;li<lines.length;li++){const r=lines[li],w=cost(r),tm=r.sub=='steps'?1.7:1,up=r.br?r.br[0]+r.ly:'',l=r.l,n=l.length;let p=-1;
    for(let i=0;i<n;i++){const end=!i||i==n-1,v=node(l[i][0],l[i][1],end?'':up);if(p>=0&&v!=p)S.push({a:p,b:v,li,w,tm,up,sp:null});if(end&&!r.ring)E.push([v,li,i?-1:1,up,true]);else E.push([v,li,0,up,false]);p=v}if(sl.due)await sl.go()}
  const cells=(s,f)=>{const x0=X[s.a],y0=Y[s.a],x1=X[s.b],y1=Y[s.b],i0=Math.floor(Math.min(x0,x1)/CS),i1=Math.floor(Math.max(x0,x1)/CS),j0=Math.floor(Math.min(y0,y1)/CS),j1=Math.floor(Math.max(y0,y1)/CS);
    if(i0==i1||j0==j1){for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)f(key(i,j));return}const L=Math.hypot(x1-x0,y1-y0),n=Math.ceil(L/6),q=new Set();for(let k=0;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n;for(const[u,v]of[[-2,-2],[2,-2],[-2,2],[2,2]])q.add(key(Math.floor((x+u)/CS),Math.floor((y+v)/CS)))}for(const k of q)f(k)};
  const h0=new Map();for(let i=0;i<S.length;i++){cells(S[i],k=>(h0.get(k)||h0.set(k,[]).get(k)).push(i));if(!(i&255)&&sl.due)await sl.go()}
  const use=new Int32Array(X.length+1);for(const s of S){use[s.a]++;use[s.b]++}const links=[],joined=new Set();
  const pr=(s,x,y)=>{const ax=X[s.a],ay=Y[s.a],dx=X[s.b]-ax,dy=Y[s.b]-ay,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/q)):0;return[t,Math.hypot(ax+dx*t-x,ay+dy*t-y),Math.sqrt(q)]};
  const attach=(s,t,L,v,d)=>{if(t*L<.3)links.push([s.a,v,d]);else if((1-t)*L<.3)links.push([s.b,v,d]);else(s.sp??=[]).push([t,v]);joined.add(v)};
  const around=(x,y,r,f)=>{const i0=Math.floor((x-r)/CS),i1=Math.floor((x+r)/CS),j0=Math.floor((y-r)/CS),j1=Math.floor((y+r)/CS);let seen=i0!=i1||j0!=j1?new Set():null;for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=h0.get(key(i,j));if(l)for(const s of l){if(seen){if(seen.has(s))continue;seen.add(s)}f(S[s])}}};
  /* вершина лежить на чужій лінії */
  let c=0;for(const[v,li,,up,end]of E){const x=X[v],y=Y[v],eps=end?.95:.5;around(x,y,eps,s=>{if(s.li==li||s.a==v||s.b==v||(s.up!=up&&(!end||s.up)))return;const[t,d,L]=pr(s,x,y);if(d<eps)attach(s,t,L,v,d);else return});if(!(++c&127)&&sl.due)await sl.go()}
  /* кінець моста впирається в кінець іншої лінії: ті самі координати, вузол уже спільний; трохи різні — зв'язати */
  for(const[v,li,,up,end]of E)if(end&&up)around(X[v],Y[v],1.2,s=>{if(s.li==li||s.a==v||s.b==v)return;for(const u of[s.a,s.b])if(Math.hypot(X[u]-X[v],Y[u]-Y[v])<1.2)links.push([u,v,.5])});
  /* перетин двох ліній на одному рівні */
  for(const l of h0.values()){for(let i=0;i<l.length;i++){const s=S[l[i]],ax=X[s.a],ay=Y[s.a],bx=X[s.b]-ax,by=Y[s.b]-ay;for(let j=i+1;j<l.length;j++){const q=S[l[j]];if(s.up!=q.up||s.a==q.a||s.a==q.b||s.b==q.a||s.b==q.b)continue;const cx=X[q.a],cy=Y[q.a],dx=X[q.b]-cx,dy=Y[q.b]-cy,z=bx*dy-by*dx;if(Math.abs(z)<1e-9)continue;const t=((cx-ax)*dy-(cy-ay)*dx)/z,u=((cx-ax)*by-(cy-ay)*bx)/z;if(t<=0||t>=1||u<=0||u>=1)continue;
        const v=node(ax+bx*t,ay+by*t,s.up);if(v!=s.a&&v!=s.b)(s.sp??=[]).push([t,v]);if(v!=q.a&&v!=q.b)(q.sp??=[]).push([u,v]);joined.add(v);joined.add(s.a);}}if(sl.due)await sl.go()}
  /* обірваний кінець за кілька метрів від дороги */
  for(const[v,li,dir,up,end]of E){if(!end||use[v]!=1||joined.has(v)||up)continue;const x=X[v],y=Y[v];let b=null;around(x,y,6.5,s=>{if(s.a==v||s.b==v||s.up)return;const[t,d,L]=pr(s,x,y);if(d<6.5&&(!b||d<b.d)&&!(s.li==li&&d<4))b={s,t,d,L}});if(!b)continue;const s=b.s,mx=X[s.a]+(X[s.b]-X[s.a])*b.t,my=Y[s.a]+(Y[s.b]-Y[s.a])*b.t;let bad=false;for(let k=1;k<5;k++)if(G.inside(x+(mx-x)*k/5,y+(my-y)*k/5))bad=true;if(bad)continue;
    const u=node(mx,my);if(u!=s.a&&u!=s.b)(s.sp??=[]).push([b.t,u]);if(u!=v)links.push([u,v,b.d]);if(sl.due)await sl.go()}
  /* готові ребра */
  const A=[],B=[],W=[],K=[];const add=(a,b,w,tm)=>{if(a!=b){A.push(a);B.push(b);W.push(w);K.push(tm)}};
  for(let i=0;i<S.length;i++){const s=S[i];if(!s.sp)add(s.a,s.b,s.w,s.tm);else{s.sp.sort((p,q)=>p[0]-q[0]);let p=s.a;for(const[,v]of s.sp){add(p,v,s.w,s.tm);p=v}add(p,s.b,s.w,s.tm)}if(!(i&511)&&sl.due)await sl.go()}
  for(const[a,b]of links)add(a,b,1,1);
  const n=X.length,m=A.length,off=new Int32Array(n+2),to=new Int32Array(2*m),len=new Float32Array(2*m),wt=new Float32Array(2*m),tm=new Float32Array(2*m),L=new Float32Array(m);
  for(let i=0;i<m;i++){L[i]=Math.hypot(X[A[i]]-X[B[i]],Y[A[i]]-Y[B[i]]);off[A[i]+2]++;off[B[i]+2]++}for(let i=2;i<n+2;i++)off[i]+=off[i-1];if(sl.due)await sl.go();
  for(let i=0;i<m;i++){for(let d=0;d<2;d++){const k=off[(d?B[i]:A[i])+1]++;to[k]=d?A[i]:B[i];len[k]=L[i];wt[k]=W[i];tm[k]=K[i]}if(!(i&2047)&&sl.due)await sl.go()}if(sl.due)await sl.go();
  /* острівці, з яких нікуди не вийти */
  const comp=new Int32Array(n).fill(-1),CL=[];for(let i=0;i<n;i++){if(comp[i]>=0)continue;let q=[i],s=0;comp[i]=CL.length;while(q.length){const v=q.pop();for(let k=off[v];k<off[v+1];k++){s+=len[k];if(comp[to[k]]<0){comp[to[k]]=CL.length;q.push(to[k])}}}CL.push(s/2);if(sl.due)await sl.go()}
  const isle=CL.map(s=>s<600),g={X:Float64Array.from(X),Y:Float64Array.from(Y),A,Bn:B,W,K,off,to,len,wt,tm,H,comp,isle,n,m,len0:CL,nq:new WeakMap()};
  for(let i=0;i<m;i++){cells({a:A[i],b:B[i]},k=>(H.get(k)||H.set(k,[]).get(k)).push(i));if(!(i&255)&&sl.due)await sl.go()}
  g.ms=performance.now()-t0;g.max=Math.max(sl.max,performance.now()-sl.t);return g}
