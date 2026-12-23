// Мова сторінки: <html lang>. L('Кошторис') → переклад або той самий текст. Словник один на сторінку: l/<сторінка>_<мова>.json
export const lang=document.documentElement.lang||'uk';
const page=document.documentElement.dataset.page||'index';
let D={};if(lang!='uk')try{D=await(await fetch(new URL(`../l/${page}_${lang}.json`,import.meta.url))).json()}catch{}
export const L=(s,v)=>{let o=D[s]??s;if(v)for(const k in v)o=o.replaceAll('{'+k+'}',v[k]);return o};
