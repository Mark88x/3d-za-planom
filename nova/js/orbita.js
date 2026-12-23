// Проста камера району: тягнеш — район обертається навколо твого будинку, коліщатко або два пальці — ближче й далі. Будинок завжди в центрі й ніким не затулений.
import {Cam,blocked} from './cam.js';import {h as land,base} from './relief.js';
const R=Math.PI/180,cl=(x,a,b)=>Math.max(a,Math.min(b,x));
export class Orbita extends Cam{
  constructor(w,el,o){super(w,el,{...o,scene:el.parentElement});this.full=true;this.zl=null;this.D=[75,650];this.T=[24,76];this.spin=!this.calm;this.H=12}
  touch(){this.root.style.touchAction=this.el.style.touchAction='none'}
  bind(){const r=this.root,el=this.el,P=new Map();let s=null;
    const at=e=>{const b=el.getBoundingClientRect();return[e.clientX-b.x,e.clientY-b.y]},two=()=>{const[a,b]=[...P.values()];return{d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,a:Math.atan2(b[1]-a[1],b[0]-a[0])/R}};
    r.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('pointerdown',e=>{const p=at(e);this.halt();this.spin=false;P.set(e.pointerId,p);try{el.setPointerCapture(e.pointerId)}catch{}if(P.size==1)s={x:p[0],y:p[1],x0:p[0],y0:p[1],t:performance.now(),go:false,pan:e.button==2||e.shiftKey};else if(P.size==2){s={...two(),n:2,go:true}}});
    el.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!s)return;const p=at(e);P.set(e.pointerId,p);
      if(s.n==2){if(P.size<2)return;const q=two();this.zoom(s.d/q.d,1);let da=q.a-s.a;da=((da+540)%360+360)%360-180;this.rot(-da/.32,(q.y-s.y));Object.assign(s,q);return}
      if(!s.go){if(Math.hypot(p[0]-s.x0,p[1]-s.y0)<7)return;s.go=true;this.begin();el.style.cursor='grabbing';s.x=p[0];s.y=p[1];return}
      const dx=p[0]-s.x,dy=p[1]-s.y;s.x=p[0];s.y=p[1];s.pan?this.move(dx,dy):this.rot(dx,dy)});
    const up=e=>{if(!P.delete(e.pointerId))return;if(P.size==1&&s?.n==2){const p=[...P.values()][0];s={x:p[0],y:p[1],x0:p[0],y0:p[1],go:true};return}if(!P.size){if(s&&!s.go&&e.type=='pointerup'&&performance.now()-s.t<400)this.on.tap?.(s.x0,s.y0,e);s=null;el.style.cursor='grab'}};
    el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
    r.addEventListener('wheel',e=>{if(e.target!=el)return;e.preventDefault();this.spin=false;const y=cl(e.deltaY*(e.deltaMode==1?33:1),-160,160);this.zoom(Math.exp(y*(e.ctrlKey?.010:.0017)))},{passive:false});
    el.addEventListener('keydown',e=>{const k={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-50],ArrowDown:[0,50]}[e.key];if(k){e.preventDefault();this.spin=false;this.rot(...k)}else if('+=-'.includes(e.key)){this.spin=false;this.zoom(e.key=='-'?1.3:1/1.3)}});
    addEventListener('blur',()=>{P.clear();s=null});el.style.cursor='grab'}
  rot(dx,dy){this.kr=14;this.ga=(this.ga??this.v.az)+dx*.32;this.gt=cl((this.gt??this.v.tilt)-dy*.22,...this.T);this.begin();this.on.move?.(this.v)}
  move(dx,dy){const m=2*this.v.d*this.tn/this.ch,a=this.v.az*R,x=-dx*m,y=dy*m/Math.max(.45,Math.cos(this.te*R)),X=this.v.x+x*Math.cos(a)+y*Math.sin(a),Y=this.v.y+y*Math.cos(a)-x*Math.sin(a),c=this.h||{x:0,y:0},d=Math.hypot(X-c.x,Y-c.y),k=d>450?450/d:1;this.v.x=c.x+(X-c.x)*k;this.v.y=c.y+(Y-c.y)*k;this.on.move?.(this.v)}
  zoom(k,now){this.halt();const l=Math.log(this.v.d);this.zl=cl((this.zl??l)+Math.log(k),Math.log(this.D[0]),Math.log(this.D[1]));if(now){this.v.d=Math.exp(this.zl);this.zl=null}this.begin();this.on.move?.(this.v);return Promise.resolve()}
  get moving(){return super.moving||this.zl!==null||this.spin}
  update(dt){dt=Math.min(.05,dt);const v=this.v;if(this.zl!==null&&!this.fl){const e=this.zl-Math.log(v.d);if(Math.abs(e)<.002){v.d=Math.exp(this.zl);this.zl=null}else v.d*=Math.exp(e*(1-Math.exp(-11*dt)))}
    if(this.spin&&!this.fl)v.az=(v.az+2.2*dt)%360;
    if(!this.fl&&this.h){const lim=Math.acos(Math.min(.9,26/v.d))/R;if(v.tilt>lim)v.tilt=lim;if(this.gt!=null&&this.gt>lim)this.gt=lim;   // камера лишається над деревами
      const a=v.az*R,t=this.te*R,px=v.x-Math.sin(a)*v.d*Math.sin(t),py=v.y-Math.cos(a)*v.d*Math.sin(t),b=blocked(this.G,px,py,v.d*Math.cos(t)+land(v.x,v.y),v.x,v.y,(this.b?base(this.b):land(v.x,v.y))+Math.max(6,this.H*.55),this.b,5)||v.d*Math.cos(t)+land(v.x,v.y)<land(px,py)+20;if(b){v.tilt=Math.max(this.T[0],v.tilt-48*dt);if(this.gt!==null)this.gt=Math.min(this.gt,v.tilt)}}
    return super.update(dt)}
}
