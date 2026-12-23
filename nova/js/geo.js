// Плитки OpenFreeMap (OpenStreetMap, z14): будинки, дороги з назвами, зелень, заклади, номери будинків. Один і той самий файл малює карту, рахує тіні й адреси.
// Плитки перекриваються на ~25 м, тому все ріжеться рівно по межі, а будинок, розрізаний межею, зшивається з двох половин: інакше виходять подвійні стіни й розірвані дороги.
// Довга робота йде порціями (Slice), щоб сторінка не завмирала. Масиви B, roads, areas, pois, nums, zones лише дописуються, номер id ніколи не міняється.
import {VectorTile,classifyRings} from 'https://cdn.jsdelivr.net/npm/@mapbox/vector-tile@2/+esm';
import Pbf from 'https://cdn.jsdelivr.net/npm/pbf@4/+esm';
const Z=14,N=2**Z,E=40075016.686,R=Math.PI/180,X4=4096;
// У плитках висота, порахована з поверхів, дорівнює ceil(n·3,66): 33 м означає 9 поверхів, а не 11. Тому поверхи беруться звідси, а висота будинку перераховується від них.
const flo=h=>{if(h==5)return 1;const n=Math.floor(h/3.66+1e-6);return n>0&&Math.ceil(n*3.66)==h?n:Math.max(1,Math.round(h/3))};
export const toW=(lat,lng)=>[(lng+180)/360,(1-Math.asinh(Math.tan(lat*R))/Math.PI)/2];
export const toLL=(x,y)=>[Math.atan(Math.sinh(Math.PI*(1-2*y)))/R,x*360-180];
let url;const mem=new Map();
async function tile(x,y){
  const k=x+'/'+y;if(mem.has(k))return mem.get(k);
  const p=(async()=>{url??=fetch('https://tiles.openfreemap.org/planet').then(r=>r.json()).then(j=>j.tiles[0]);
    const r=await fetch((await url).replace('{z}',Z).replace('{x}',x).replace('{y}',y));if(!r.ok)throw Error(r.status);
    let b=await r.arrayBuffer();const h=new Uint8Array(b,0,2);if(h[0]==31&&h[1]==139)b=await new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return new VectorTile(new Pbf(new Uint8Array(b)))})();
  mem.set(k,p);if(mem.size>48)mem.delete(mem.keys().next().value);p.catch(()=>{mem.delete(k);url=undefined});return p;
}

/* ---------- порції роботи ---------- */
const mc=new MessageChannel(),wq=[];mc.port1.onmessage=()=>{const f=wq.shift();if(!wq.length)mc.port1.unref?.();f()};mc.port1.unref?.();
const rest=()=>new Promise(r=>{wq.push(r);mc.port1.ref?.();mc.port2.postMessage(0)}),raf=globalThis.requestAnimationFrame;
const frame=()=>raf?new Promise(r=>{let d;const f=()=>{if(!d){d=1;r()}};raf(()=>rest().then(f));setTimeout(f,60)}):rest();
export class Slice{                                                     // soft: одна порція на кадр, коли людина рухається картою
  constructor(ms=7,soft=false){this.ms=ms;this.soft=soft;this.t=performance.now();this.max=0}
  get due(){return performance.now()-this.t>this.ms}
  async go(){this.max=Math.max(this.max,performance.now()-this.t);await(this.soft?frame():rest());this.t=performance.now()}
}

/* ---------- геометрія в одиницях плитки ---------- */
const RW={motorway:15,trunk:14,primary:12,secondary:10.5,tertiary:8.5,minor:6.5,service:3.6,path:2,track:3,rail:3,transit:3},SW={pedestrian:4.5,steps:2.2,footway:2,cycleway:2,path:1.5,platform:2.6};
const cutRing=(r,ex)=>{                                                 // многокутник рівно по межі плитки
  for(const[k,v,s]of[['x',0,1],['x',ex,-1],['y',0,1],['y',ex,-1]]){let out=false;for(const p of r)if((p[k]-v)*s<0){out=true;break}if(!out)continue;const o=[],q=k=='x'?'y':'x';
    for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],A=(a[k]-v)*s>=0,B=(b[k]-v)*s>=0;if(A)o.push(a);if(A!=B)o.push({[k]:v,[q]:a[q]+(b[q]-a[q])*(v-a[k])/(b[k]-a[k])})}
    r=o;if(r.length<3)return null}
  return r};
const cutLine=(l,a,b,out)=>{                                            // лінія по межі плитки: може розпастись на кілька
  let o=null;for(let i=1;i<l.length;i++){const p=l[i-1],q=l[i],dx=q.x-p.x,dy=q.y-p.y;let t0=0,t1=1;
    for(const[d,e,f]of[[-dx,p.x-a,0],[dx,b-p.x,0],[-dy,p.y-a,0],[dy,b-p.y,0]]){if(!d){if(e<0){t0=2;break}}else{const t=e/d;if(d<0){if(t>t0)t0=t}else if(t<t1)t1=t}}
    if(t0>t1){o=null;continue}
    const s=t0>0?{x:p.x+dx*t0,y:p.y+dy*t0}:p,e=t1<1?{x:p.x+dx*t1,y:p.y+dy*t1}:q;
    if(!o||t0>0){o=[s];out.push(o)}if(e.x!=s.x||e.y!=s.y)o.push(e);if(t1<1)o=null}
};
const open=r=>{const a=r[0],b=r[r.length-1];return r.length>3&&a.x==b.x&&a.y==b.y?r.slice(0,-1):r};
export const area=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
const box=r=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of r){if(p[0]<a)a=p[0];if(p[0]>c)c=p[0];if(p[1]<b)b=p[1];if(p[1]>d)d=p[1]}return[a,b,c,d]};
const mid=r=>{let x=0,y=0,s=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],k=p[0]*q[1]-q[0]*p[1];x+=(p[0]+q[0])*k;y+=(p[1]+q[1])*k;s+=k}return Math.abs(s)<1e-6?[r[0][0],r[0][1]]:[x/s/3,y/s/3]};

/* ---------- що вважати доказом ---------- */
const W2=s=>new Set(s.split(' ')),SHOP=W2('supermarket mall department_store marketplace convenience general alcohol wine beverages clothes shoes butcher bakery greengrocer deli confectionery chocolate frozen_food seafood dairy coffee tea chemist cosmetics perfumery florist hardware doityourself paint garden_centre furniture interior_decoration bed carpet kitchen electronics mobile_phone computer hifi appliance toys gift stationery books pet kiosk newsagent tobacco car_parts tyres second_hand jewelry watches optician bag fabric outdoor sports bicycle boutique variety_store wholesale trade building_materials houseware lighting baby_goods music musical_instrument antiques weapons fishing e-cigarette motorcycle'),
  BIG=W2('supermarket mall department_store marketplace doityourself'),EDU=W2('school kindergarten college university'),MED=W2('hospital clinic'),OFF=W2('company government lawyer notary insurance it ngo association coworking estate_agent telecommunication newspaper research architect advertising_agency accountant diplomatic political_party foundation'),
  PUB=W2('hotel motel hostel theatre museum cinema townhall courthouse police fire_station christian orthodox jewish muslim station bus_station stadium sports_centre dormitory community_centre library prison'),EDZ=W2('school kindergarten college university education'),ZT=W2('residential neighbourhood commercial retail industrial school university college kindergarten education hospital garages railway military stadium bus_station'),EAT=W2('fuel toilets restaurant cafe fast_food food_court car_wash bar pub atm'),RANK={minor:1,tertiary:2,secondary:3,primary:3,trunk:3},ROAD=W2('minor service tertiary secondary primary trunk motorway');

const lean=r=>{let A=1e9,e=1;for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<2)continue;const p=(c[0]-a[0])/L,q=(c[1]-a[1])/L;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const o of r){const u=o[0]*p+o[1]*q,v=o[1]*p-o[0]*q;if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v}u1-=u0;v1-=v0;if(u1*v1<A){A=u1*v1;e=Math.max(u1/v1,v1/u1)}}return e}; // видовженість контуру: гаражі й сараї довгі, хати майже квадратні

const ck=(i,j)=>(i+4e4)*1e5+j;                                          // ключ клітинки
export class Geo{                                                       // локальні метри: x — схід, y — північ
  constructor(lat,lng){[this.wx,this.wy]=toW(lat,lng);this.C=E*Math.cos(lat*R);this.B=[];this.roads=[];this.areas=[];this.pois=[];this.zones=[];this.nums=[];this.streets=[];this.outl=[];this.plaza=[];this.done=0;this.total=9;this.rev=0;
    this.grid=new Map();this.pg=new Map();this.ng=new Map();this.sg=new Map();this.tiles=new Map();this.brd=new Map();this.dup=new Set();this.raw=[];this.q=Promise.resolve()}
  xy(lat,lng){const w=toW(lat,lng);return[(w[0]-this.wx)*this.C,(this.wy-w[1])*this.C]}
  ll(x,y){return toLL(this.wx+x/this.C,this.wy-y/this.C)}
  around9(wx,wy){const tx=wx*N,ty=wy*N,L=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const x=Math.floor(tx)+i,y=Math.floor(ty)+j;L.push([x,y,Math.hypot(x+.5-tx,y+.5-ty)])}return L.sort((a,b)=>a[2]-b[2])}
  async get(x,y){for(let k=0;k<3;k++)try{return await tile(x,y)}catch(e){await new Promise(r=>setTimeout(r,700*(k+1)))}return null}
  async load(cb){
    const L=this.around9(this.wx,this.wy);for(const[x,y]of L)this.tiles.set(x+'/'+y,0);
    await Promise.all(L.map(async([x,y],i)=>{const t=await this.get(x,y);
      await(this.q=this.q.then(async()=>{if(t){await this.add(t,x,y,new Slice(8));if(!i)this.mid=true}else{this.fail=(this.fail||0)+1;this.tiles.set(x+'/'+y,2);this.seams(x,y)}if(++this.done==this.total)await this.finish(false,new Slice(8));this.rev++;cb&&cb(this)}))}));
    this.q=this.q.then(()=>this.solve(new Slice(8,true))).then(()=>{this.rev++});    // далекі номери — вже після показу
    return this;
  }
  async more(x,y){                                                      // довантажити околицю будь-якої точки; true, якщо щось додалось
    const L=this.around9(this.wx+x/this.C,this.wy-y/this.C).filter(t=>!this.tiles.has(t[0]+'/'+t[1]));if(!L.length)return false;
    for(const[a,b]of L)this.tiles.set(a+'/'+b,0);let n=0;
    await Promise.all(L.map(async([a,b])=>{const t=await this.get(a,b);await(this.q=this.q.then(async()=>{if(t){await this.add(t,a,b,new Slice(6,true));n++}else{this.tiles.delete(a+'/'+b);this.seams(a,b)}}))}));
    if(n){await(this.q=this.q.then(()=>this.finish(true,new Slice(6,true))));this.rev++}return n>0;
  }
  put(map,x,y,o,s=50){const k=ck(Math.floor(x/s),Math.floor(y/s));(map.get(k)||map.set(k,[]).get(k)).push(o)}
  near(map,x,y,r,f,s=50){for(let i=Math.floor((x-r)/s);i<=Math.floor((x+r)/s);i++)for(let j=Math.floor((y-r)/s);j<=Math.floor((y+r)/s);j++){const l=map.get(map==this.grid?i+','+j:ck(i,j));if(l)for(const o of l)f(o)}}
  async add(t,tx,ty,sl){
    const C=this.C,P=p=>[((tx+p.x/X4)/N-this.wx)*C,(this.wy-(ty+p.y/X4)/N)*C],key=tx+'/'+ty,ly=n=>t.layers[n],b0=this.B.length;
    const each=async(n,f)=>{const l=ly(n);if(!l)return;const k=X4/l.extent;for(let i=0;i<l.length;i++){const e=l.feature(i);f(e,e.properties,()=>{const g=e.loadGeometry();if(k!=1)for(const r of g)for(const p of r){p.x*=k;p.y*=k}return g});if(sl.due)await sl.go()}};
    const polys=g=>classifyRings(g).map(r=>r.map(q=>cutRing(open(q),X4)).filter((q,i)=>q||!i)).filter(r=>r[0]).map(r=>r.map(q=>q.map(P))).filter(r=>Math.abs(area(r[0]))>.5);
    await each('landuse',(f,p,g)=>{const c=p.class;if(f.type==3)for(const r of polys(g()))this.zones.push({c,r:r[0],bb:box(r[0]),a:Math.abs(area(r[0]))})});
    const A={wood:'wood',grass:'grass',park:'grass',cemetery:'grass',pitch:'pitch',garden:'grass',farmland:'field',playground:'pitch',sand:'field'};
    for(const n of['landcover','landuse','park'])await each(n,(f,p,g)=>{const k=n=='park'?'grass':A[p.class];if(!k||f.type!=3)return;for(const r of polys(g()))this.areas.push({k,r,sub:n=='park'?'park':p.subclass||p.class})});
    await each('water',(f,p,g)=>{if(f.type==3)for(const r of polys(g()))this.areas.push({k:'water',r,sub:p.class})});
    await each('poi',(f,p,g)=>{const q=g()[0][0];if(f.type!=1||q.x<0||q.y<0||q.x>=X4||q.y>=X4)return;const[x,y]=P(q),o={id:this.pois.length,x,y,c:p.class,s:p.subclass,n:p['name:uk']||p.name||'',uk:!!p['name:uk'],rk:p.rank,lv:p.level};this.pois.push(o);this.put(this.pg,x,y,o)});
    await each('housenumber',(f,p,g)=>{for(const l of g())for(const q of l){if(q.x<0||q.y<0||q.x>=X4||q.y>=X4)continue;const[x,y]=P(q),o={x,y,t:String(p.housenumber)};this.nums.push(o);this.put(this.ng,x,y,o)}});
    const NL=[];await each('transportation_name',(f,p,g)=>{const n=p['name:uk']||p.name;if(!n||f.type!=2)return;for(const l of g()){const o=[];cutLine(l,0,X4,o);for(const q of o)if(q.length>1){const s={n,c:p.class,sb:p.subclass,l:q.map(P),tx,ty};NL.push(s)}}});
    for(const s of NL){this.raw.push(s);for(let i=1;i<s.l.length;i++){const a=s.l[i-1],b=s.l[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),g={s,a,b},seen=new Set();for(let d=0;d<=L+24;d+=25){const k=Math.min(1,d/(L||1)),q=ck(Math.floor((a[0]+(b[0]-a[0])*k)/50),Math.floor((a[1]+(b[1]-a[1])*k)/50));if(!seen.has(q)){seen.add(q);(this.sg.get(q)||this.sg.set(q,[]).get(q)).push(g)}}}if(sl.due)await sl.go()}
    await each('transportation',(f,p,g)=>{const c=p.class;if(f.type==3){const k=c=='path'?(p.subclass=='platform'?'platform':'ped'):c;if(k=='ped'||k=='platform'||k=='pier'||k=='bridge')for(const r of polys(g()))this.plaza.push({k,r,bb:box(r[0]),ly:+p.layer||0});return}if(!RW[c]||f.type!=2)return;const w=c=='path'?SW[p.subclass]||2:(p.oneway&&RW[c]>8?RW[c]*.68:RW[c]);
      for(const l of g()){const o=[];cutLine(l,-1,X4+1,o);for(const q of o){if(q.length<2)continue;const r={c,w,l:q.map(P),sub:p.subclass,br:p.brunnel=='bridge'||p.brunnel=='tunnel'?p.brunnel:undefined,ly:+p.layer||0};
        if(p.brunnel=='ford')r.ford=1;if(p.foot)r.ft=p.foot;if(p.access)r.ac=p.access;if(p.service)r.sv=p.service;if(p.surface)r.sf=p.surface;if(p.oneway)r.ow=1;if(c!='rail'&&c!='transit'){const n=this.nameOf(r);if(n)r.n=n}r.e=[tx,ty];this.roads.push(r)}}});
    /* будинки */
    const W=[],hid=[],bd=[];
    await each('building',(f,p,g)=>{if(f.type!=3)return;const h=+p.render_height||6,m=+p.render_min_height||0;
      for(const raw of classifyRings(g())){const rs=raw.map(open).filter(r=>r.length>2);if(!rs.length)continue;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of rs[0]){if(q.x<x0)x0=q.x;if(q.x>x1)x1=q.x;if(q.y<y0)y0=q.y;if(q.y>y1)y1=q.y}
        if(x1<=1||y1<=1||x0>=X4-1||y0>=X4-1)continue;                    // лежить у сусідній плитці
        const e={rs,h,m,c:p.colour,hid:!!p.hide_3d,x0,y0,x1,y1};(x0<-1||y0<-1||x1>X4+1||y1>X4+1?bd:e.hid?hid:W).push(e)}});
    for(const e of W){this.house(e.rs.map(r=>r.map(P)),e);if(sl.due)await sl.go()}
    for(const e of hid)this.outl.push(this.outline(e.rs.map(r=>r.map(P)),e));
    for(const e of bd){e.tx=tx;e.ty=ty;e.P=P;e.full=e.x0>-64&&e.y0>-64&&e.x1<X4+64&&e.y1<X4+64;e.nb=[];for(const[i,j,o]of[[-1,0,e.x0<-1],[1,0,e.x1>X4+1],[0,-1,e.y0<-1],[0,1,e.y1>X4+1]])if(o)e.nb.push([i,j,this.section(e,i,j)])}
    this.brd.set(key,bd);this.tiles.set(key,1);this.seams(tx,ty,true);if(sl.due)await sl.go();
    await this.sort(b0,sl);
  }

  /* ---------- будинки на межі плиток ---------- */
  section(e,i,j){const k=i?'x':'y',q=i?'y':'x',v=i<0||j<0?0:X4,o=[];for(const r of e.rs)for(let n=0;n<r.length;n++){const a=r[n],b=r[(n+1)%r.length];if((a[k]>=v)!=(b[k]>=v))o.push(a[q]+(b[q]-a[q])*(v-a[k])/(b[k]-a[k]))}return o.sort((a,b)=>a-b)}
  seams(tx,ty){                                                         // нова плитка: розібратись із будинками на її межах
    const T=(x,y)=>this.tiles.get(x+'/'+y),go=[...(this.brd.get(tx+'/'+ty)||[])];for(const[i,j]of[[-1,0],[1,0],[0,-1],[0,1]])go.push(...(this.brd.get((tx+i)+'/'+(ty+j))||[]).filter(e=>e.nb.some(n=>n[0]==-i&&n[1]==-j)));
    const C=e=>{let x=0,y=0;for(const p of e.rs[0]){x+=p.x;y+=p.y}x/=e.rs[0].length;y/=e.rs[0].length;return x>=0&&y>=0&&x<X4&&y<X4},pub=(e,rings)=>{const r=rings||e.rs.map(r=>r.map(e.P));if(e.hid){const o=this.outline(r,e);this.outl.push(o);return o}return this.house(r,e)};
    for(const e of go){if(e.done)continue;const mate=[];let wait=false;
      for(const[i,j,s]of e.nb){const st=T(e.tx+i,e.ty+j);if(st===0){wait=true;continue}if(st!==1)continue;
        const m=(this.brd.get((e.tx+i)+'/'+(e.ty+j))||[]).find(o=>o.h==e.h&&o.m==e.m&&o.hid==e.hid&&o.nb.some(n=>n[0]==-i&&n[1]==-j&&n[2].length==s.length&&n[2].every((v,k)=>Math.abs(v-s[k])<2.5)));if(m)mate.push([m,i,j])}
      const d=mate.find(m=>m[0].done);if(d){e.done=d[0].done;continue}
      if(e.full&&(C(e)||!wait)){e.done=pub(e)||1;for(const[m]of mate)m.done=e.done;continue}
      if(wait)continue;
      const f=mate.find(m=>m[0].full);if(f){e.done=f[0].done=pub(f[0])||1;for(const[m]of mate)m.done=e.done;continue}
      let r=e.rs.map(q=>cutRing(q,X4)).filter(Boolean).map(q=>q.map(e.P));if(!r.length){e.done=1;continue}
      for(const[m,i,j]of mate){const o=m.rs.map(q=>cutRing(q,X4)).filter(Boolean).map(q=>q.map(m.P));if(!o.length)continue;const u=this.sew(r[0],o[0],i?0:1,i?((e.tx+(i>0?1:0))/N-this.wx)*this.C:(this.wy-(e.ty+(j>0?1:0))/N)*this.C);if(u)r=[u,...r.slice(1),...o.slice(1)];else pub(m,o);m.done=1}
      e.done=pub(e,r)||1}
  }
  sew(a,b,k,v){                                                         // зшити дві половини по лінії межі
    const on=r=>{const o=[];for(let i=0;i<r.length;i++)if(Math.abs(r[i][k]-v)<.05&&Math.abs(r[(i+1)%r.length][k]-v)<.05)o.push(i);return o},A=on(a),B=on(b),q=1-k;if(A.length!=1||B.length!=1)return null;const i=A[0],j=B[0],n=a.length,m=b.length;
    if(Math.abs(a[i][q]-b[(j+1)%m][q])>1.2||Math.abs(a[(i+1)%n][q]-b[j][q])>1.2)return null;const o=[];for(let t=1;t<=n;t++)o.push(a[(i+t)%n]);for(let t=2;t<m;t++)o.push(b[(j+t)%m]);
    return o.filter((p,t)=>{const c=o[(t+o.length-1)%o.length],d=o[(t+1)%o.length],L=Math.hypot(d[0]-c[0],d[1]-c[1])||1;return Math.abs(p[k]-v)>.05||Math.abs((d[0]-c[0])*(p[1]-c[1])-(d[1]-c[1])*(p[0]-c[0]))/L>.35})}
  outline(r,e){return{r,bb:box(r[0]),a:Math.abs(area(r[0])),h:e.h,m:e.m,c:mid(r[0])}}
  house(r,e){
    const bb=box(r[0]),c=mid(r[0]),k=Math.round((this.wx+c[0]/this.C)*N*2048)+','+Math.round((this.wy-c[1]/this.C)*N*2048)+','+r[0].length+','+e.m;if(this.dup.has(k))return null;this.dup.add(k);
    const s=(Math.imul(Math.round((this.wx+c[0]/this.C)*N*4096)|0,374761393)^Math.imul(Math.round((this.wy-c[1]/this.C)*N*4096)|0,668265263))>>>0,b={r,h:e.h,hr:e.h,m:e.m,s:(Math.imul(s^s>>>13,1274126177)>>>0)/4294967296,bb,a:Math.abs(area(r[0])),c,id:this.B.length};if(e.c)b.col=e.c;
    this.B.push(b);for(let i=Math.floor(bb[0]/50);i<=Math.floor(bb[2]/50);i++)for(let j=Math.floor(bb[1]/50);j<=Math.floor(bb[3]/50);j++){const k=i+','+j;(this.grid.get(k)||this.grid.set(k,[]).get(k)).push(b)}
    {const x=(this.wx+c[0]/this.C)*N%1,y=(this.wy-c[1]/this.C)*N%1;if(x<.05||y<.05||x>.95||y>.95)b.edge=1}return b}

  /* ---------- назви вулиць ---------- */
  nameOf(r){                                                            // назва дороги: лінія з шару назв, що лежить на ній
    const l=r.l,V=new Map();let n=0;for(let i=1;i<l.length&&n<9;i++){const a=l[i-1],b=l[i],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;n++;const seen=new Set();this.near(this.sg,x,y,2,g=>{if(!seen.has(g.s.n)&&(g.s.c==r.c||r.c=='trunk')&&sd(g.a,g.b,x,y)<1.3){seen.add(g.s.n);V.set(g.s.n,(V.get(g.s.n)||0)+1)}})}
    let b=null;for(const[k,v]of V)if(v>=n*.6&&(!b||v>b[1]))b=[k,v];return b&&b[0]}
  async finish(add,sl){                                                 // звести шматки вулиць у довгі лінії, розібрати номери, переглянути будівлі на межах плиток
    const S=chains(this.raw);this.raw=[];this.streets=add?[...this.streets,...S]:S;if(sl.due)await sl.go();
    await this.solve(sl,add?1e9:900);for(const b of this.B)if(b.t=='other'&&b.edge){b.edge=0;const k=b.k;this.kind(b);if(add)b.k=k;if(sl.due)await sl.go()}}

  /* ---------- що це за будівля ---------- */
  // t — для карти й легенди, лише за доказами: заклад усередині, ділянка школи чи промзони, висота разом із номером або житловою ділянкою. Нема доказу — 'other'.
  // k — вигляд фасаду, тут уже можна вгадувати. Однакові будинки одного кварталу дістають однаковий вигляд.
  classify(){for(const b of this.B)if(!b.k||!b.t)this.kind(b)}
  async sort(i,sl){for(;i<this.B.length;i++){this.kind(this.B[i]);if(sl.due)await sl.go()}}
  zone(x,y){let z=null;for(const q of this.zones)if(ZT.has(q.c)&&x>q.bb[0]&&x<q.bb[2]&&y>q.bb[1]&&y<q.bb[3]&&(!z||q.a<z.a)&&pin(q.r,x,y))z=q;return z&&z.c}
  within(b){                                                            // заклади в контурі; у складеного з частин будинку контур спільний
    if(b.o===undefined){b.o=null;for(const o of this.outl)if(b.c[0]>o.bb[0]&&b.c[0]<o.bb[2]&&b.c[1]>o.bb[1]&&b.c[1]<o.bb[3]&&pin(o.r[0],...b.c)){b.o=o;break}}
    const u=b.o||b,P=[],c=[(u.bb[0]+u.bb[2])/2,(u.bb[1]+u.bb[3])/2],d=Math.max(u.bb[2]-u.bb[0],u.bb[3]-u.bb[1])/2+1;this.near(this.pg,...c,d,p=>{if(p.x>u.bb[0]&&p.x<u.bb[2]&&p.y>u.bb[1]&&p.y<u.bb[3]&&pin(u.r[0],p.x,p.y))P.push(p)});return P}
  num(b){let n=null,d=3;this.near(this.ng,(b.bb[0]+b.bb[2])/2,(b.bb[1]+b.bb[3])/2,Math.max(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1])/2+3,q=>{const e=pin(b.r[0],q.x,q.y)?0:segDist([...b.r[0],b.r[0][0]],q.x,q.y)[0];if(e<d){d=e;n=q}});return n}
  kind(b){
    const u=b.o===undefined?(this.within(b),b.o||b):b.o||b,P=this.within(b),a=Math.max(b.a,u.a),h=b.o?Math.max(b.hr,b.o.h):b.hr,z=this.zone(...b.c),n=this.num(u)?1:0,cnt=S=>P.reduce((s,p)=>s+(S.has(p.s)?1:0),0);
    const sh=cnt(SHOP),big=P.some(p=>BIG.has(p.s)),ed=P.filter(p=>EDU.has(p.s)),me=P.filter(p=>MED.has(p.s)),of=cnt(OFF),all=P.filter(p=>p.n||SHOP.has(p.s)).length,bad=P.some(p=>PUB.has(p.s));
    let near=0,tall=0,hi=0;if(b.hr<=11&&b.a>40&&b.a<300)this.near(this.grid,...b.c,60,q=>{if(q==b||Math.hypot(q.c[0]-b.c[0],q.c[1]-b.c[1])>60||q._==b.id)return;q._=b.id;if(q.hr>=15)hi++;if(q.hr>=11||q.a>300)tall++;else if(q.a>50)near++});
    const ez=EDZ.has(z),liv=z=='residential'||z=='neighbourhood';let t='other';
    if(bad&&!ez)t='other';
    else if(z!='garages'&&(ed.length&&a>200&&(ez||h<16&&all-ed.length<2&&sh<2)||ez&&a>350&&h<(z=='school'||z=='kindergarten'?20:34)&&!sh))t='edu';
    else if((me.some(p=>p.s=='hospital')||z=='hospital')&&a>200&&sh<2&&!ed.length||me.some(p=>p.s=='clinic')&&a>250&&h<16&&all-me.length<2&&!of)t='med';
    else if(z=='garages'&&h<9&&!sh&&!of&&!n)t='garage';
    else if(big&&(h<=8&&a>200||h<=11&&a>1500||h<28&&P.some(p=>p.s=='mall'||p.s=='marketplace'))||sh&&h<=8&&sh>=all*.6&&(h==5&&liv?a<120&&!n||a>900&&!n:!n||!liv||a>250&&h==4)||z=='retail'&&h<=12&&a>15&&!of&&!n&&(sh||a>40)&&!P.some(p=>EAT.has(p.s))||z=='retail'&&sh&&h<16)t='shop';
    else if(h>=15&&h<100&&a>170&&(n||liv)&&of<4&&!['industrial','commercial','retail','railway','military','stadium'].includes(z)||h>=15&&n&&a>300&&of<2&&z=='industrial'&&sh<2)t='flats';
    else if(h>=10&&h<15&&n&&liv&&a>170&&a<1800&&of<2)t='flats';
    else if(z=='industrial'&&h<26&&a>90&&!sh&&!of&&!n)t='industry';
    else if(b.hr<=9&&b.a>50&&b.a<210&&!P.length&&tall<2&&near>=5&&(liv||!z)&&lean(b.r[0])<1.8)t='house';
    b.t=t;
    const s=this.like(b);
    b.k=t=='garage'||b.a<42&&h<8?'shed':t=='edu'||t=='med'?'public':t=='shop'?'shop':t=='house'?'house':t=='industry'?(h<14?'shed':'public'):t=='flats'?(h>=39?'new':h>=24?(s<.72?'panel':'new'):h>=17?(b.r[0].length>14?'brick':s<.5?'panel':'brick'):'brick')
      :h<10?(b.a<260?(hi?'shed':'house'):b.a>900&&!n?'shop':'public'):h<15?(b.a>900||ez?'public':'brick'):h<24?(of>1||z=='commercial'?'public':'brick'):h<39&&s<.6?'panel':'new';
    const q=b.hr;b.fl=flo(q);if(b.k!='shed'&&b.k!='shop'&&(q==5||Math.ceil(b.fl*3.66)==q))b.h=b.k=='house'?b.fl*2.9+2.6:b.k=='public'?b.fl*3.4+1:b.fl*3+1.2}
  like(b){const k=(Math.round(b.hr)*7919)^(Math.round(b.a/70)*104729)^(Math.round((b.c[0]+this.wx*this.C)/300)*1299709)^(Math.round((b.c[1]-this.wy*this.C)/300)*15485863);return((Math.imul(k^k>>>15,2246822519)>>>0)%1000)/1000}

  /* ---------- адреса ---------- */
  // У плитках номер будинку лежить без вулиці. Найближча вулиця вгадує лише дві третини, тому номери голосують гуртом:
  // 24 стає на ту вулицю, де поруч уже стоять 22 і 26, і не стає туди, де поруч 135.
  cand(x,y){                                                            // названі вулиці поруч: [назва, відстань, чи перекрито іншим будинком]
    for(const r of[150,330]){const S=new Map();this.near(this.sg,x,y,r,g=>{if(!ROAD.has(g.s.c)&&g.s.sb!='pedestrian'||/^\d+ ряд/.test(g.s.n))return;const q=sp(g.a,g.b,x,y),d=q[0];const o=S.get(g.s.n),k=RANK[g.s.c]||0;if(d<r&&(!o||d<o[0]))S.set(g.s.n,[...q,Math.max(k,o?o[3]:0)]);else if(o&&k>o[3])o[3]=k});if(S.size<4&&r<200)continue;
      const me=this.inside(x,y),L=[...S].sort((a,b)=>a[1][0]-b[1][0]).slice(0,8);return L.map(([n,[d,X,Y,c]])=>{let k=0,last=me;const m=Math.ceil(d/6);for(let i=1;i<m;i++){const b=this.inside(x+(X-x)*i/m,y+(Y-y)*i/m);if(b&&b!=last){k++;last=b}}return[n,d,Math.min(k,3),c]})}
    return[]}
  async solve(sl,far=1e9){
    const L=this.nums.filter(q=>!q.ok&&Math.abs(q.x)<far&&Math.abs(q.y)<far);for(const q of L){const m=/^(\d+)\s*[-–]?\s*([^\d\s]?)/.exec(q.t);q.v=m?+m[1]:-1;q.w=m?m[2].toLowerCase():'';q.C=this.cand(q.x,q.y);q.E=q.C.map(c=>c[1]/37+c[2]*.15-c[3]*.2);q.s=q.C.length?q.C[q.E.reduce((k,e,i)=>e<q.E[k]?i:k,0)][0]:'';q.ok=1;if(sl&&sl.due)await sl.go()}
    for(let it=0;it<5;it++){let ch=0;for(const q of L){if(q.C.length<2||q.v<0)continue;const E=q.E.slice();
        if(!q.M){q.M=[];this.near(this.ng,q.x,q.y,200,m=>{if(m==q||!m.ok||m.v<0)return;const d=Math.hypot(m.x-q.x,m.y-q.y);if(d<200&&(d<90||Math.abs(m.v-q.v)<=16))q.M.push([m,d])})}
        for(const[m,d]of q.M){let i=-1;for(let k=0;k<q.C.length;k++)if(q.C[k][0]==m.s)i=k;if(i<0)continue;const dn=Math.abs(m.v-q.v),near=Math.exp(-d/240);
          if(!dn)E[i]+=m.w==q.w?(d>12?3.6:0):-1.4*near;else if(dn<=16)E[i]-=(dn%2?.12:1)*Math.exp(-dn/2.5)*near*3;else if(d<90)E[i]+=Math.min(.44,dn/90)*(1-d/90)}
        let k=0;for(let i=1;i<E.length;i++)if(E[i]<E[k])k=i;if(q.C[k][0]!=q.s){q.s=q.C[k][0];ch++}if(sl&&sl.due)await sl.go()}
      if(!ch)break}
    for(const q of L)q.C=q.E=q.M=null}
  addr(x,y){let b=null;if(typeof x=='object'){b=x;[x,y]=b.c}else b=this.inside(x,y);
    let q=b&&this.num(b.o||b),d=32;if(!q&&!b)this.near(this.ng,x,y,32,n=>{const e=Math.hypot(n.x-x,n.y-y);if(e<d){d=e;q=n}});
    if(q)return(q.s||(q.s=this.cand(q.x,q.y)[0]?.[0]||''))?q.s+', '+q.t:q.t;
    const s=this.cand(x,y)[0];return s&&s[1]<70?s[0]:''}

  async where(b){                                                       // точна адреса з OpenStreetMap через Photon (один запит); не відповів — наша оцінка
    const[la,lo]=this.ll(...b.c),mine=this.addr(b);if(b.ad)return b.ad;
    try{const j=await(await fetch(`https://photon.komoot.io/reverse?lat=${la.toFixed(6)}&lon=${lo.toFixed(6)}&limit=6&radius=0.08&lang=default`,{signal:AbortSignal.timeout(4000)})).json(),n=(this.num(b.o||b)?.t||'').toLowerCase().replace(/[\s-]/g,'');let v=null;
      b.ct=(q=>q?.city||q?.county||'')(j.features[0]?.properties);for(const f of j.features){const p=f.properties,[x,y]=this.xy(f.geometry.coordinates[1],f.geometry.coordinates[0]);if(!p.street||!p.housenumber)continue;const same=p.housenumber.toLowerCase().replace(/[\s-]/g,'')==n,ins=pin(b.r[0],x,y);if(same||ins&&!n){v=p.street+', '+p.housenumber;break}}
      return b.ad=v||mine}catch(e){return mine}}

  /* ---------- геометрія для інших ---------- */
  inside(x,y){for(const b of this.grid.get(Math.floor(x/50)+','+Math.floor(y/50))||[])if(x>=b.bb[0]&&x<=b.bb[2]&&y>=b.bb[1]&&y<=b.bb[3]&&b.r.reduce((s,r)=>s!=pin(r,x,y),false))return b;return null}
  facades(b){                                                           // стіни будинку, куди можуть дивитись вікна
    const r=b.r[0],o=[];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);if(L<6)continue;let nx=dy/L,ny=-dx/L;const x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;if(pin(r,x+nx*.4,y+ny*.4)){nx=-nx;ny=-ny}if(this.inside(x+nx*2,y+ny*2))continue;o.push({x:x+nx*.3,y:y+ny*.3,az:(Math.atan2(nx,ny)/R+360)%360,L})}return o}
  snap(x,y,max=45){                                                     // прилипнути до найближчого фасаду
    const inb=this.inside(x,y);let best=null;
    const seen=new Set();const n=Math.ceil(max/50);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const b of this.grid.get((Math.floor(x/50)+i)+','+(Math.floor(y/50)+j))||[])seen.add(b);
    for(const b of inb?[inb]:seen){const r=b.r[0];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);if(L<5)continue;
      const m=Math.min(3.7/L,.5),t=Math.max(m,Math.min(1-m,((x-p[0])*dx+(y-p[1])*dy)/L/L)),X=p[0]+dx*t,Y=p[1]+dy*t,d=Math.hypot(X-x,Y-y);
      if(d>max&&!inb||best&&d>=best.d)continue;let nx=dy/L,ny=-dx/L;if(pin(r,X+nx*.4,Y+ny*.4)){nx=-nx;ny=-ny}
      if(this.inside(X+nx*1.5,Y+ny*1.5))continue;                       // глуха стіна впритул до сусіда
      best={x:X+nx*.3,y:Y+ny*.3,az:(Math.atan2(nx,ny)/R+360)%360,d,b}}}
    return best;
  }
  horizon(x,y,z,far=900){                                               // кут, під яким будинки закривають небо, по кожному градусу
    const H=new Float32Array(360),D=new Float32Array(360).fill(1e9);
    for(const b of this.B){if(b.h<=z||b.bb[0]>x+far||b.bb[2]<x-far||b.bb[1]>y+far||b.bb[3]<y-far)continue;
      for(const r of b.r)for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],ax=p[0]-x,ay=p[1]-y,bx=q[0]-x,by=q[1]-y;
        let a=Math.atan2(ax,ay)/R,c=Math.atan2(bx,by)/R;let s=c-a;if(s>180)s-=360;if(s<-180)s+=360;if(s<0){a=a+s;s=-s}
        const ex=bx-ax,ey=by-ay,cr=ax*ey-ay*ex;
        for(let g=Math.ceil(a);g<=a+s;g++){const k=(g+720)%360,sx=Math.sin(g*R),sy=Math.cos(g*R),t=cr/(sx*ey-sy*ex);if(!(t>.6)||t>far)continue;const v=Math.atan((b.h-z)/t)/R;if(v>H[k])H[k]=v;if(t<D[k])D[k]=t}}}
    return{H,D};
  }
}
const sp=(a,b,x,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1))),X=a[0]+dx*t,Y=a[1]+dy*t;return[Math.hypot(X-x,Y-y),X,Y]};
const sd=(a,b,x,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y)};
function chains(raw){                                                   // шматки з однаковою назвою -> найдовші неперервні лінії
  const M=new Map(),o=[];for(const s of raw)(M.get(s.n)||M.set(s.n,[]).get(s.n)).push(s);
  for(const[n,L]of M){const P=L.map(s=>({c:s.c,l:s.l}));let hit=true;
    while(hit&&P.length>1){hit=false;let best=null;for(let i=0;i<P.length;i++)for(let j=0;j<P.length;j++){if(i==j)continue;const a=P[i].l,b=P[j].l;for(const[ra,rb]of[[0,0],[1,0],[0,1]]){const e=ra?a[0]:a[a.length-1],e1=ra?a[1]:a[a.length-2],f=rb?b[b.length-1]:b[0],f1=rb?b[b.length-2]:b[1],d=Math.hypot(e[0]-f[0],e[1]-f[1]);if(d>2.5)continue;const ux=e[0]-e1[0],uy=e[1]-e1[1],vx=f1[0]-f[0],vy=f1[1]-f[1],k=(ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy)||1);if(k>.5&&(!best||k>best.k))best={k,i,j,ra,rb}}}
      if(best){const{i,j,ra,rb}=best,a=ra?[...P[i].l].reverse():P[i].l,b=rb?[...P[j].l].reverse():P[j].l,q={c:P[i].c,l:[...a,...b.slice(1)]};P.splice(Math.max(i,j),1);P.splice(Math.min(i,j),1);P.push(q);hit=true}}
    for(const p of P){p.L=0;for(let i=1;i<p.l.length;i++)p.L+=Math.hypot(p.l[i][0]-p.l[i-1][0],p.l[i][1]-p.l[i-1][1])}P.sort((a,b)=>b.L-a.L);P.forEach((p,i)=>o.push({n,c:p.c,l:p.l,L:p.L,main:!i}))}
  return o.sort((a,b)=>b.L-a.L)}
export function pin(r,x,y){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
export function segDist(l,x,y){let d=1e9,P;for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1))),X=a[0]+dx*t,Y=a[1]+dy*t,e=Math.hypot(X-x,Y-y);if(e<d){d=e;P=[X,Y]}}return[d,P]}
