// Пошук адреси для всього сайту: Photon шукає по карті, тут лише вибір найкращих збігів і людські назви. Нічого не зберігається.
const KD=[['вулиця','вул.'],['проспект','просп.'],['провулок','пров.'],['площа','пл.'],['бульвар','бульв.'],['набережна','наб.'],['проїзд','проїзд'],['узвіз','узвіз'],['шосе','шосе']];
export const adr=a=>{for(const[w,s]of KD){const m=new RegExp(`^(.*\\S)\\s+${w}(?=,|$)`,'i').exec(a);if(m)return s+' '+m[1]+a.slice(m[0].length);if(a.toLowerCase().startsWith(w+' '))return s+' '+a.slice(w.length+1)}return a};
export const esc=t=>String(t).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const uq=(v,i,a)=>v&&a.indexOf(v)==i;
export async function find(v,{lat=49.84,lng=24.03,n=5}={}){
  const w=v.toLowerCase().split(/[\s,.]+/).filter(Boolean),num=w.find(t=>/^\d/.test(t)),tk=w.filter(t=>t.length>3&&!/^\d/.test(t)&&!/^(вулиця|просп|проспект|площа)/.test(t)),hit=t=>tk.some(k=>(t||'').toLowerCase().includes(k));
  const r=await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(v)}&limit=15&lang=default&lat=${lat}&lon=${lng}&bbox=22.1,44.3,40.3,52.4`);if(!r.ok)throw Error(r.status);const j=await r.json();
  const ct=f=>[f.properties.city,f.properties.county,f.properties.state,f.properties.name].join(' ').toLowerCase(),nm=p=>(p.street&&p.housenumber&&num?[p.city||p.county,adr(p.street)+', '+p.housenumber]:[p.city||p.county,adr(p.name||''),[p.street&&adr(p.street),p.housenumber].filter(Boolean).join(', ')]).filter(uq).join(', '),
    sc=p=>(num&&(p.housenumber||'').toLowerCase()==num?4:0)+(hit(p.street)||p.type=='street'&&hit(p.name)?3:0)+(hit(p.city)?1:0),sn=new Set();
  // слова запиту, які не є назвою міста: якщо жодне не збіглося з вулицею чи назвою, це чужа адреса, а не «схожа»
  const UA=j.features.filter(f=>f.properties.countrycode=='UA'),own=tk.filter(k=>!UA.some(f=>(f.properties.city||'').toLowerCase().includes(k))),good=f=>{const s=((f.properties.street||'')+' '+(f.properties.name||'')).toLowerCase(),h=own.filter(k=>s.includes(k)).length;return h>=(own.length>2?own.length-1:own.length)},full=p=>!num||(p.housenumber||'').toLowerCase()==num;
  const ci=tk.filter(k=>!own.includes(k)),inC=f=>ci.some(k=>(f.properties.city||'').toLowerCase().includes(k)),P=UA.filter(good),R=own.length&&P.some(inC)?P.filter(inC):P;
  return R.map((f,i)=>[sc(f.properties),-i,f]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]).map(q=>({n:nm(q[2].properties),lat:q[2].geometry.coordinates[1],lng:q[2].geometry.coordinates[0],exact:full(q[2].properties)})).filter(f=>f.n&&!sn.has(f.n)&&sn.add(f.n)).slice(0,n)}
