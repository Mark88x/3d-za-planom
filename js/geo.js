// Плитки OpenFreeMap: будинки з висотами, дороги, зелень, заклади. Один і той самий файл малює карту й рахує тіні.
import {VectorTile,classifyRings} from 'https://cdn.jsdelivr.net/npm/@mapbox/vector-tile@2/+esm';
import Pbf from 'https://cdn.jsdelivr.net/npm/pbf@4/+esm';
const Z=14,N=2**Z,E=40075016.686,R=Math.PI/180;
export const toW=(lat,lng)=>[(lng+180)/360,(1-Math.asinh(Math.tan(lat*R))/Math.PI)/2];
export const toLL=(x,y)=>[Math.atan(Math.sinh(Math.PI*(1-2*y)))/R,x*360-180];
let url;const mem=new Map();
async function tile(x,y){
  const k=x+'/'+y;if(mem.has(k))return mem.get(k);
  const p=(async()=>{url??=fetch('https://tiles.openfreemap.org/planet').then(r=>r.json()).then(j=>j.tiles[0]);
    const r=await fetch((await url).replace('{z}',Z).replace('{x}',x).replace('{y}',y));if(!r.ok)throw Error(r.status);
    let b=await r.arrayBuffer();const h=new Uint8Array(b,0,2);if(h[0]==31&&h[1]==139)b=await new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return new VectorTile(new Pbf(new Uint8Array(b)))})();
  mem.set(k,p);p.catch(()=>{mem.delete(k);url=undefined});return p;
}
const RW={motorway:15,trunk:15,primary:12,secondary:10.5,tertiary:8.5,minor:6.5,service:3.6,path:2,track:3,rail:3,transit:3};
export class Geo{                                                       // локальні метри: x — схід, y — північ
  constructor(lat,lng){[this.wx,this.wy]=toW(lat,lng);this.C=E*Math.cos(lat*R);this.B=[];this.roads=[];this.areas=[];this.pois=[];this.zones=[];this.done=0;this.total=9;this.grid=new Map()}
  xy(lat,lng){const w=toW(lat,lng);return[(w[0]-this.wx)*this.C,(this.wy-w[1])*this.C]}
  ll(x,y){return toLL(this.wx+x/this.C,this.wy-y/this.C)}
  async load(cb){
    const tx=this.wx*N,ty=this.wy*N,L=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const x=Math.floor(tx)+i,y=Math.floor(ty)+j;L.push([x,y,Math.hypot(x+.5-tx,y+.5-ty)])}
    L.sort((a,b)=>a[2]-b[2]);
    await Promise.all(L.map(async([x,y],i)=>{let t;for(let k=0;k<3&&!t;k++)try{t=await tile(x,y)}catch(e){await new Promise(r=>setTimeout(r,700*(k+1)))}
      if(t){this.add(t,x,y);if(!i)this.mid=true}else this.fail=(this.fail||0)+1;this.done++;cb&&cb(this)}));
    return this;
  }
  add(t,tx,ty){
    const each=(n,f)=>{const l=t.layers[n];if(!l)return;const ex=l.extent,P=p=>[((tx+p.x/ex)/N-this.wx)*this.C,(this.wy-(ty+p.y/ex)/N)*this.C];for(let i=0;i<l.length;i++)f(l.feature(i),P,ex)};
    const polys=(g,P)=>classifyRings(g).map(r=>r.map(q=>{const o=q.map(P);const a=o[0],b=o[o.length-1];if(a[0]==b[0]&&a[1]==b[1])o.pop();return o}).filter(o=>o.length>2)).filter(r=>r.length);
    each('building',(f,P,ex)=>{if(f.type!=3)return;const h=+f.properties.render_height||6,m=+f.properties.render_min_height||0;
      for(const raw of classifyRings(f.loadGeometry())){let cx=0,cy=0;for(const p of raw[0]){cx+=p.x;cy+=p.y}cx/=raw[0].length;cy/=raw[0].length;if(cx<0||cy<0||cx>=ex||cy>=ex)continue;
        const r=polys(raw,P)[0];if(!r)continue;const b={r,h,m,s:Math.abs(Math.sin(r[0][0][0]*12.9898+r[0][0][1]*78.233)*43758.5453)%1};
        const X=r[0].map(p=>p[0]),Y=r[0].map(p=>p[1]);b.bb=[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)];this.B.push(b);
        for(let i=Math.floor(b.bb[0]/50);i<=Math.floor(b.bb[2]/50);i++)for(let j=Math.floor(b.bb[1]/50);j<=Math.floor(b.bb[3]/50);j++){const k=i+','+j;(this.grid.get(k)||this.grid.set(k,[]).get(k)).push(b)}}});
    each('transportation',(f,P)=>{const c=f.properties.class,w=RW[c];if(!w||f.type!=2||f.properties.brunnel=='tunnel')return;for(const l of f.loadGeometry())this.roads.push({c,w,l:l.map(P)})});
    const A={wood:'wood',grass:'grass',park:'grass',cemetery:'grass',pitch:'pitch',garden:'grass',farmland:'field'};
    for(const n of['landcover','landuse','park'])each(n,(f,P)=>{const k=n=='park'?'grass':A[f.properties.class];if(!k||f.type!=3)return;for(const r of polys(f.loadGeometry(),P))this.areas.push({k,r})});
    each('landuse',(f,P)=>{const c=f.properties.class;if(f.type==3&&['residential','commercial','retail','industrial','school','university','college','kindergarten','hospital','garages','railway','military'].includes(c))for(const r of polys(f.loadGeometry(),P)){let X=1e9,Y=1e9,x=-1e9,y=-1e9;for(const p of r[0]){X=Math.min(X,p[0]);x=Math.max(x,p[0]);Y=Math.min(Y,p[1]);y=Math.max(y,p[1])}this.zones.push({c,r:r[0],bb:[X,Y,x,y],a:(x-X)*(y-Y)})}});
    each('water',(f,P)=>{if(f.type==3)for(const r of polys(f.loadGeometry(),P))this.areas.push({k:'water',r})});
    each('poi',(f,P,ex)=>{const p=f.properties,g=f.loadGeometry()[0][0];if(f.type!=1||g.x<0||g.y<0||g.x>=ex||g.y>=ex)return;const[x,y]=P(g);this.pois.push({x,y,c:p.class,s:p.subclass,n:p['name:uk']||p.name||''})});
  }
  inside(x,y){for(const b of this.grid.get(Math.floor(x/50)+','+Math.floor(y/50))||[])if(x>=b.bb[0]&&x<=b.bb[2]&&y>=b.bb[1]&&y<=b.bb[3]&&b.r.reduce((s,r)=>s!=pin(r,x,y),false))return b;return null}
  classify(){                                                           // що це за будівля: житло, приватний дім, школа, магазин, гараж
    const inp=new Map();for(const p of this.pois){const b=this.inside(p.x,p.y);if(b)(inp.get(b)||inp.set(b,[]).get(b)).push(p)}
    const seen=new Set();this.B=this.B.filter(b=>{const k=b.bb.map(v=>v.toFixed(1)).join()+b.r[0].length;if(seen.has(k)&&!b.keep)return false;seen.add(k);return true});const live=new Set(this.B);for(const[k,l]of this.grid)this.grid.set(k,l.filter(b=>live.has(b)));
    for(const b of this.B){const r=b.r[0];let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}b.a=Math.abs(a)/2;const cx=(b.bb[0]+b.bb[2])/2,cy=(b.bb[1]+b.bb[3])/2;let z=null;for(const q of this.zones)if(cx>q.bb[0]&&cx<q.bb[2]&&cy>q.bb[1]&&cy<q.bb[3]&&(!z||q.a<z.a)&&pin(q.r,cx,cy))z=q;z=z&&z.c;const P=inp.get(b)||[],has=(...s)=>P.some(p=>s.includes(p.s));
      b.k=b.a<42&&b.h<8?'shed':z=='garages'?'shed':(has('school','kindergarten','college','university','hospital','clinic','library','townhall')&&b.h<30)||['school','kindergarten','hospital'].includes(z)&&b.a>150?'public':(has('supermarket','mall','department_store')&&b.h<16)||['commercial','retail'].includes(z)&&b.h<15&&b.a>200?'shop':z=='industrial'&&b.h<14?'shed':b.h<10&&b.a<340?'house':['university','college'].includes(z)?'public':['commercial','retail'].includes(z)?'shop':b.h>34?'new':b.h>22?(b.s<.72?'panel':'new'):b.h>9?(b.s<.45?'brick':b.s<.75?'panel':'new'):b.a>900?'shop':'public'}
  }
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
export function pin(r,x,y){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
export function segDist(l,x,y){let d=1e9,P;for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1))),X=a[0]+dx*t,Y=a[1]+dy*t,e=Math.hypot(X-x,Y-y);if(e<d){d=e;P=[X,Y]}}return[d,P]}
