// Пошук адреси для всього сайту: Photon шукає по карті, тут лише вибір найкращих збігів і людські назви. Нічого не зберігається.
const KD=[['вулиця','вул.'],['проспект','просп.'],['провулок','пров.'],['площа','пл.'],['бульвар','бульв.'],['набережна','наб.'],['проїзд','проїзд'],['узвіз','узвіз'],['шосе','шосе']];
export const adr=a=>{for(const[w,s]of KD){const m=new RegExp(`^(.*\\S)\\s+${w}(?=,|$)`,'i').exec(a);if(m)return s+' '+m[1]+a.slice(m[0].length);if(a.toLowerCase().startsWith(w+' '))return s+' '+a.slice(w.length+1)}return a};
export const esc=t=>String(t).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const uq=(v,i,a)=>v&&a.indexOf(v)==i;
export async function find(v,{lat=49.84,lng=24.03,n=5}={}){
  const w=v.toLowerCase().split(/[\s,.]+/).filter(Boolean),num=w.find(t=>/^\d/.test(t)),tk=w.filter(t=>t.length>3&&!/^\d/.test(t)&&!/^(вулиця|просп|проспект|площа)/.test(t)),hit=t=>tk.some(k=>(t||'').toLowerCase().includes(k));
  const r=await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(v)}&limit=15&lang=default&lat=${lat}&lon=${lng}&bbox=22.1,44.3,40.3,52.4`);if(!r.ok)throw Error(r.status);const j=await r.json();
  const nm=p=>(p.street&&p.housenumber&&num?[p.city||p.county,adr(p.street)+', '+p.housenumber]:[p.city||p.county,adr(p.name||''),[p.street&&adr(p.street),p.housenumber].filter(Boolean).join(', ')]).filter(uq).join(', '),
    sc=p=>(num&&(p.housenumber||'').toLowerCase()==num?4:0)+(hit(p.street)||p.type=='street'&&hit(p.name)?3:0)+(hit(p.city)?1:0),sn=new Set();
  return j.features.filter(f=>f.properties.countrycode=='UA').map((f,i)=>[sc(f.properties),-i,f]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]).map(q=>({n:nm(q[2].properties),lat:q[2].geometry.coordinates[1],lng:q[2].geometry.coordinates[0]})).filter(f=>f.n&&!sn.has(f.n)&&sn.add(f.n)).slice(0,n)}
