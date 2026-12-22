// Кадр кімнати: чотири стани світла + перефарбування за маскою
const VS='attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;varying vec2 u;uniform sampler2D a,b,m;uniform float k,w;uniform vec3 r,g,l;
void main(){vec3 c=pow(mix(texture2D(a,u).rgb,texture2D(b,u).rgb,k),vec3(2.2)),q=texture2D(m,u).rgb*w;
c*=1.+q.r*(r-1.)+q.g*(g-1.)+q.b*(l-1.);c=mix(c,1.-exp(-c*1.6),smoothstep(.85,1.4,max(c.r,max(c.g,c.b))));gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`;
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
export class Stage{
  constructor(cv){this.cv=cv;const g=this.g=cv.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});this.tex=new Map();this.rat={r:[1,1,1],g:[1,1,1],l:[1,1,1]};this.k=1;
    if(!g)return;const s=(t,c)=>{const o=g.createShader(t);g.shaderSource(o,c);g.compileShader(o);return o},p=this.p=g.createProgram();g.attachShader(p,s(g.VERTEX_SHADER,VS));g.attachShader(p,s(g.FRAGMENT_SHADER,FS));g.linkProgram(p);g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const i=g.getAttribLocation(p,'p');g.enableVertexAttribArray(i);g.vertexAttribPointer(i,2,g.FLOAT,false,0,0);
    this.U=Object.fromEntries('a b m k w r g l'.split(' ').map(n=>[n,g.getUniformLocation(p,n)]));g.uniform1i(this.U.a,0);g.uniform1i(this.U.b,1);g.uniform1i(this.U.m,2)}
  load(src){if(this.tex.has(src))return this.tex.get(src);const P=new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const g=this.g;if(!g)return ok(im);const t=g.createTexture();g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);for(const[k,v]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);ok(t)};im.onerror=()=>{this.tex.delete(src);no(Error(src))};im.src=src});this.tex.set(src,P);return P}
  async show(img,mask){const key=img;this.want=key;let t,m;try{[t,m]=await Promise.all([this.load(img),this.load(mask)])}catch(e){return}if(this.want!=key||this.now==key)return;const first=!this.now;this.a=this.b||t;this.ma=this.mb||m;this.b=t;this.mb=m;this.now=key;this.k=first?1:0;if(!this.run)this.tick()}
  tick(){this.run=true;this.k=Math.min(1,this.k+(matchMedia('(prefers-reduced-motion:reduce)').matches?1:.055));this.draw();if(this.k<1)requestAnimationFrame(()=>this.tick());else this.run=false}
  tint(ch,hex,old){this.rat[ch]=hex?lin(hex).map((v,i)=>v/old[i]):[1,1,1];if(!this.run)this.draw()}
  draw(){const g=this.g;if(!g||!this.b)return;const U=this.U;g.viewport(0,0,this.cv.width,this.cv.height);[[0,this.a],[1,this.b],[2,this.mb]].forEach(([i,t])=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t)});const e=this.k;g.uniform1f(U.k,e*e*(3-2*e));g.uniform1f(U.w,this.ma==this.mb?1:Math.max(0,this.k*2-1));for(const c of'rgl')g.uniform3fv(U[c],this.rat[c]);g.drawArrays(g.TRIANGLES,0,3)}
}
