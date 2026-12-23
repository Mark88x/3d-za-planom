# Mark88x: як вживати

**Ідея.** «88» у написі — чотири шибки. На плані зразка теж чотири кімнати, і стоять вони так само: вітальня, спальня, під ними хол і санвузол. Горить світло в кімнаті — світиться її шибка.

## Файли
- `logo.svg` напис, `mark.svg` знак. Колір `currentColor`: щоб він діяв, вставляйте svg у сторінку, а не через `<img>` (у `<img>` буде чорний). Шибки мають клас `p`, ті, що світяться, `lit`.
- `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` (180), `icon-512.png`.
- `brand.css`, `brand.js` елементи креслення. `line_living.webp` рисунок того самого кадру, що `i/start.jpg`.
- `og.html` шаблон `i/og.jpg` (вікно 1200×630), `og_line.jpg`, `og_photo.jpg` лише для нього.

## Правила
- Поле довкола напису: не менше ширини однієї вісімки. Напис на сторінці від 16 px заввишки, у шапці 26 px. Дрібніше або у квадраті — знак.
- Колір напису: чорнило `#2a2722` на папері `#f4f1eb` або навпаки. Янтарний `#eda11a` лише в шибках.
- «88» окремо від слова не ставити: без «Mark» це число читають і як символ, з яким бренд не має нічого спільного. Окремо живе тільки одна вісімка-вікно.
- Не розтягувати, не обводити, не робити тіней і градієнтів, не набирати напис шрифтом.

## У сторінці
```html
<link rel="icon" href="brand/favicon.svg" type="image/svg+xml"><link rel="icon" href="brand/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="brand/apple-touch-icon.png">
<meta property="og:image" content="https://mark88x.github.io/3d-za-planom/i/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<link rel="stylesheet" href="brand/brand.css">
```
```js
import{logo,sign,bar,north,lead,plan,wipe,scale}from'../brand/brand.js';
const L=logo(headerLink); L.lit([1,0,0,0]);                 // [вітальня, хол, спальня, санвузол] або число 0..4
logo(stampCell,{on:(i,name)=>…});                          // великий напис, шибки натискаються
bar(el,метрівУПікселі); const n=north(btn,()=>…); n(азимут);
sign(ctx,w,h);                                             // підпис на збереженому кадрі
card.innerHTML=plan(o.bb[3]-o.bb[0],o.bb[4]-o.bb[1],{bb:o.bb}); // предмет згори з розмірами
```
Готова розмітка всіх елементів: класи `bk-h`, `bk-axis`, `bk-ax`, `bk-cap`, `bk-view`, `bk-seg`, `bk-btn`, `bk-key`, `bk-tip`, `bk-card`, `bk-dim`, `bk-cut`, `bk-wipe`, `bk-wm`, `bk-stamp`.
Кут камери для `bk-view` (`--az`): вітальня 28°, стіна з телевізором −33°, кухня 202°, спальня 35°, санвузол 50°.

Криві літер: шрифт Commissioner, ліцензія SIL OFL 1.1.
