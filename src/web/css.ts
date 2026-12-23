import { WEB_DARK_ACCENT, appleDark, appleLight, type Palette } from '../theme/tokens';

/**
 * Hoja de estilos de la web (`src/web/`). Va dentro del HTML (`app/+html.tsx`), así que el primer pintado ya sale con su aspecto
 * final, sin esperar al JavaScript. Los colores salen de `tokens.ts`; el tema y el acento elegidos en Ajustes los pone `theme.ts`.
 *
 * Escala: letra 13 / 14 / 16 / 20 / 24 / 32 / 40; espacios 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64; radios 8 (etiquetas), 12 (tarjetas),
 * 999 (botones). Ordenador desde 900 px. Las clases no se usan en las apps.
 */
function vars(p: Palette, line: string): string {
  return `--bg:${p.bg};--surface:${p.surface};--alt:${p.surfaceAlt};--border:${p.border};--line:${line};--text:${p.text};--muted:${p.textMuted};--signal:${p.signal};--on-signal:${p.onSignal};--danger:${p.danger}`;
}

const LIGHT = `color-scheme:light;${vars(appleLight, '#DEDEE4')};--link:var(--accent-link,${appleLight.focus});--fill:var(--accent-fill,${appleLight.accentFill});--soft:#F6F6FA;--best:rgba(255,204,0,.16);--sh1:0 1px 3px rgba(16,16,32,.08);--sh2:0 8px 24px rgba(16,16,32,.14);--good:#1B7030`;
const DARK = `color-scheme:dark;${vars(appleDark, '#2C2C2E')};--link:var(--accent-link,${WEB_DARK_ACCENT.focus});--fill:var(--accent-fill,${WEB_DARK_ACCENT.accentFill});--soft:#232326;--best:rgba(255,214,10,.10);--sh1:none;--sh2:0 8px 24px rgba(0,0,0,.6);--good:#4CD964`;

export const WEB_CSS = `
:root{${LIGHT}}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${DARK}}}
:root[data-theme=dark]{${DARK}}

html[data-boot] .page{visibility:hidden}

/* Base */
.page,.hdr,.tabs{font-family:'Archivo',system-ui,-apple-system,'Segoe UI',sans-serif;font-size:16px;line-height:24px;color:var(--text);-webkit-font-smoothing:antialiased}
.page *,.hdr *,.tabs *{box-sizing:border-box}
:where(.page,.hdr,.tabs) :where(h1,h2,h3,h4,p,ul,ol,dl,dd,figure,fieldset,legend){margin:0;padding:0;border:0;min-width:0}
:where(.page,.hdr,.tabs) :where(ul,ol){list-style:none}
:where(.page,.hdr,.tabs) :where(a){color:inherit;text-decoration:none}
:where(.page,.hdr,.tabs) :where(button,input,select){font:inherit;color:inherit;letter-spacing:inherit}
:where(.page,.hdr,.tabs) :where(button){background:none;border:0;padding:0;cursor:pointer;text-align:inherit}
.page :focus-visible,.hdr :focus-visible,.tabs :focus-visible{outline:2px solid var(--link);outline-offset:2px}
.vh{position:absolute!important;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.num{font-variant-numeric:tabular-nums;white-space:nowrap}

/* Página */
.app{display:flex;flex-direction:column;flex:1;min-height:0;height:100%;background:var(--bg)}
.screens{position:relative;display:flex;flex-direction:column;flex:1;min-height:0}
.page{position:relative;display:flex;flex-direction:column;flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;background:var(--bg);overflow-anchor:none;-webkit-overflow-scrolling:touch}
.page:focus{outline:none}
.wrap{width:100%;max-width:1168px;margin:0 auto;padding:0 24px}
.body{padding-top:32px;flex:1 0 auto}
.w-text{max-width:768px}
.w-form{max-width:528px}
.sec{margin-top:48px}
.sec-h{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:16px}
.sec-h>div{min-width:0}
.sec-p{color:var(--muted);font-size:14px;line-height:20px;margin-top:2px}
.h1{font-size:32px;line-height:38px;font-weight:800;letter-spacing:-.02em;text-wrap:balance}
.h2{font-size:24px;line-height:30px;font-weight:800;letter-spacing:-.015em}
.h3{font-size:16px;line-height:22px;font-weight:700}
.lead{color:var(--muted);margin-top:8px;max-width:640px;text-wrap:pretty}
.p{margin-top:12px;max-width:68ch;text-wrap:pretty}
.sm{font-size:14px;line-height:20px}
.xs{font-size:13px;line-height:18px}
.muted{color:var(--muted)}
.b{font-weight:700}
.link{color:var(--link);font-weight:600}
.link:hover{text-decoration:underline;text-underline-offset:3px}
.more{color:var(--link);font-weight:700;font-size:14px;line-height:20px;white-space:nowrap;padding:8px 0;margin:-8px 0}
.more:hover{text-decoration:underline;text-underline-offset:3px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px}
.pad{padding:16px}
.back{display:inline-flex;align-items:center;gap:4px;min-height:32px;margin-bottom:8px;color:var(--link);font-size:14px;font-weight:600}
.back:hover{text-decoration:underline;text-underline-offset:3px}

/* Botones y opciones */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;border-radius:999px;border:1px solid transparent;font-size:15px;line-height:20px;font-weight:700;text-align:center;transition:background-color .12s,border-color .12s,filter .12s}
.page .btn,.hdr .btn{text-decoration:none}
.btn-p{background:var(--fill);color:#fff}
.btn-p:hover{filter:brightness(1.12)}
.btn-s{background:var(--surface);border-color:var(--border);color:var(--text)}
.btn-s:hover{border-color:var(--link);color:var(--link)}
.btn-l{min-height:52px;font-size:16px;padding:0 28px}
.btn-m{min-height:40px;font-size:14px;padding:0 16px}
.btn-i{width:44px;min-height:44px;padding:0;flex:none}
.btn-i.btn-m{width:40px;min-height:40px}
.btn[disabled]{opacity:.6;cursor:default}
.btn[aria-pressed=true]{background:var(--fill);border-color:var(--fill);color:#fff}
.chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:999px;background:var(--surface);border:1px solid var(--line);font-size:14px;line-height:18px;font-weight:600;white-space:nowrap;flex:none;transition:border-color .12s}
.chip:hover{border-color:var(--link)}
.chip[aria-pressed=true],.chip[aria-current=page]{background:var(--fill);border-color:var(--fill);color:#fff}
.chip .n{color:var(--muted);font-weight:500}
.chip[aria-pressed=true] .n,.chip[aria-current=page] .n{color:inherit}
.tag{display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;background:var(--signal);color:var(--on-signal);font-size:13px;line-height:18px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
.pill{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 10px;border-radius:999px;background:var(--signal);color:var(--on-signal);font-size:13px;line-height:18px;font-weight:800}
.pill-q{background:var(--alt);color:var(--text);font-weight:700}
.sel{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 10px 0 14px;border-radius:999px;background:var(--surface);border:1px solid var(--line);font-size:14px;line-height:18px;font-weight:600;white-space:nowrap;flex:none}
.sel:hover{border-color:var(--link)}
.sel:focus-within{outline:2px solid var(--link);outline-offset:2px}
.sel select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;appearance:none;font-size:16px}
.sel svg{color:var(--muted)}
.sel.on{border-color:var(--link);color:var(--link)}

/* Portadas */
.cover{position:relative;display:block;aspect-ratio:460/215;overflow:hidden;background:var(--alt)}
.cover .tag{position:absolute;left:8px;bottom:8px;z-index:1}

/* Tarjetas de juego */
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
.tile{position:relative;display:flex;flex-direction:column;height:100%;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden;transition:border-color .12s,box-shadow .12s,transform .12s}
.tile-b{display:flex;flex-direction:column;gap:4px;padding:12px;flex:1}
.tile-t{font-size:16px;line-height:20px;font-weight:600;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;min-height:40px;overflow-wrap:anywhere}
.tile-s{font-size:13px;line-height:18px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tile-p{display:flex;align-items:center;gap:8px;margin-top:auto;padding-top:4px}
.price{font-size:20px;line-height:24px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.was{font-size:13px;line-height:18px;color:var(--muted);text-decoration:line-through;font-variant-numeric:tabular-nums;white-space:nowrap}
.tile .tile-p .tag{margin-left:auto}
.tile .cover .tag{display:none}
.stretch::after{content:'';position:absolute;inset:0}
.tile:has(.stretch:focus-visible){outline:2px solid var(--link);outline-offset:2px}
.tile .stretch:focus-visible{outline:none}
@media (hover:hover){.tile:hover{border-color:var(--link);box-shadow:var(--sh2)}}
@media (hover:hover) and (prefers-reduced-motion:no-preference){.tile:hover{transform:translateY(-2px)}}

/* Filas (resultados, tiendas, próximos lanzamientos…) */
.rows{background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.rows>li+li,.rows>.row+.row{border-top:1px solid var(--line)}
.row{position:relative;display:flex;align-items:center;gap:16px;padding:12px 16px;min-height:64px}
.page .grow,.hdr .grow{flex:1;min-width:0}
.page .end{flex:none;text-align:right}
.row .grow{flex:1;min-width:0}
.row .end{flex:none;text-align:right}
.row-t{font-size:16px;line-height:21px;font-weight:700;overflow-wrap:anywhere}
.row:has(.stretch):hover{background:var(--soft)}
.row:has(.stretch:focus-visible){outline:2px solid var(--link);outline-offset:-2px}
.row .stretch:focus-visible{outline:none}
.row .above{position:relative;z-index:1}
.thumb{width:128px;flex:none;border-radius:8px}
.res{display:grid;grid-template:'t m p f' auto/128px minmax(0,1fr) auto 44px;gap:4px 16px}
.res>.thumb{grid-area:t}.res>.grow{grid-area:m}.res>.end{grid-area:p}.res>.fav{grid-area:f}
.offers-l{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:13px;line-height:18px;color:var(--muted)}
.offers-l b{color:var(--text);font-weight:600;font-variant-numeric:tabular-nums}
.fav{color:var(--muted)}
.fav[aria-pressed=true]{color:var(--link)}
.fav[aria-pressed=true] svg{fill:currentColor}
.filters{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:16px 0}
.filters .bar{margin:0;flex:1 1 auto}
.check{display:inline-flex;align-items:center;gap:8px;min-height:36px;font-size:14px;line-height:20px;cursor:pointer}
.check input{width:18px;height:18px;margin:0;accent-color:var(--fill);flex:none}
.acts-c{display:flex;justify-content:center;margin-top:24px}
.crumbs{display:flex;flex-wrap:wrap;gap:4px 8px;font-size:13px;line-height:18px;color:var(--muted);margin-bottom:12px}
.crumbs a:hover{color:var(--text);text-decoration:underline;text-underline-offset:3px}
.cols3{columns:3;column-gap:32px}
.cols3 a{display:flex;align-items:center;min-height:32px;break-inside:avoid}
.cols3 a:hover{color:var(--link);text-decoration:underline;text-underline-offset:3px}
.clamp2{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}

/* Barra de filtros: una sola línea que se desliza si no cabe */
.bar{display:flex;align-items:center;gap:8px;overflow-x:auto;scrollbar-width:none;padding:4px 0;margin:12px 0 0;-webkit-mask-image:none}
.bar::-webkit-scrollbar{display:none}
.bar-sep{width:1px;height:20px;background:var(--border);flex:none;margin:0 4px}

/* Esqueletos */
.sk{background:var(--alt);border-radius:8px;position:relative;overflow:hidden}
.sk-i{position:absolute;inset:0;z-index:1;width:100%;height:100%;object-fit:cover}
.sk-t{height:16px;margin:2px 0}
@media (prefers-reduced-motion:no-preference){.sk::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);transform:translateX(-100%);animation:sk 1.4s infinite}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .sk::after{opacity:.2}}
:root[data-theme=dark] .sk::after{opacity:.2}}
@keyframes sk{to{transform:translateX(100%)}}

/* Mensajes (vacío, error) */
.msg{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:48px 16px;color:var(--muted)}
.msg h1,.msg h2,.msg h3{color:var(--text)}
.msg .acts{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:12px}
.note{font-size:14px;line-height:20px;padding:12px 16px;border-radius:12px;background:var(--surface);border:1px solid var(--line)}
.note-w{background:var(--signal);border-color:transparent;color:var(--on-signal);font-weight:600}

/* Cabecera */
.hdr{position:relative;z-index:30;background:var(--surface);border-bottom:1px solid var(--line)}
.skip{position:absolute;left:16px;top:-60px;z-index:40;background:var(--fill);color:#fff;padding:10px 16px;border-radius:999px;font-weight:700;font-size:14px}
.skip:focus{top:10px}
.hdr-in{display:flex;align-items:center;gap:8px;height:64px}
.brand{display:inline-flex;align-items:center;gap:10px;font-size:22px;line-height:28px;font-weight:800;letter-spacing:-.02em;margin-right:24px;flex:none}
.hdr-nav{display:flex;align-self:stretch;gap:4px;flex:none}
.hdr-nav a{position:relative;display:flex;align-items:center;padding:0 12px;font-size:15px;font-weight:600;color:var(--muted)}
.hdr-nav a:hover{color:var(--text)}
.hdr-nav a[aria-current=page]{color:var(--text);font-weight:700}
.hdr-nav a[aria-current=page]::after{content:'';position:absolute;left:12px;right:12px;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--fill)}
.hdr-s{flex:1 1 280px;max-width:400px;margin-left:auto}
.hdr-a{display:flex;align-items:center;gap:4px;margin-left:8px;flex:none}
.hdr-a:first-child,.hdr-nav+.hdr-a{margin-left:auto}
.ib{position:relative;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:999px;color:var(--text);flex:none}
.ib:hover{background:var(--alt)}
.ib[aria-current=page]{color:var(--link);background:var(--alt)}
.badge{position:absolute;top:2px;right:0;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#D70015;color:#fff;font-size:11px;line-height:18px;font-weight:800;text-align:center}
.cc{min-height:36px;background:none}
.hdr-row{display:none}
.only-m,.only-mb,.below-xl{display:none!important}

/* Buscador */
.sb{position:relative;width:100%}
.sb-b{display:flex;align-items:center;gap:10px;height:40px;padding:0 4px 0 14px;border-radius:999px;background:var(--bg);border:1px solid var(--border);transition:border-color .12s}
.sb-b:focus-within{border-color:var(--link);box-shadow:0 0 0 1px var(--link)}
.sb-b>svg{color:var(--muted);flex:none}
.sb input{flex:1;min-width:0;height:100%;border:0;background:none;outline:none!important;font-size:16px;padding:0;appearance:none}
.sb input::placeholder{color:var(--muted);opacity:1}
.sb input::-webkit-search-cancel-button{display:none}
.sb-x{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:999px;color:var(--muted);flex:none}
.sb-x:hover{background:var(--alt);color:var(--text)}
.sb-l .sb-b{height:56px;padding:0 6px 0 18px;background:var(--surface);box-shadow:var(--sh1)}
.sb-l .sb-b:focus-within{box-shadow:0 0 0 1px var(--link),var(--sh1)}
.sb-p{position:absolute;z-index:30;left:0;right:0;top:calc(100% + 6px);background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh2);padding:6px;max-height:min(420px,60vh);overflow-y:auto}
.sb-h{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;font-size:13px;line-height:18px;font-weight:700;color:var(--muted)}
.sb-o{display:flex;align-items:center;gap:12px;min-height:44px;padding:6px 10px;border-radius:8px;cursor:pointer;font-size:15px;line-height:20px}
.sb-o svg{color:var(--muted);flex:none}
.sb-o[aria-selected=true],.sb-o:hover{background:var(--alt)}

/* Barra inferior (móvil) */
.tabs{display:none}

/* Pie */
.ftr{margin-top:64px;border-top:1px solid var(--line);background:var(--surface);padding:32px 0 40px;font-size:14px;line-height:20px;color:var(--muted)}
.ftr-g{display:grid;grid-template-columns:2fr 1fr 1fr 1.3fr;gap:32px}
.ftr h2{font-size:14px;line-height:20px;font-weight:700;color:var(--text);margin-bottom:4px}
.ftr a{display:inline-flex;align-items:center;min-height:32px}
.ftr a:hover{color:var(--text);text-decoration:underline;text-underline-offset:3px}
.ftr .brand{color:var(--text);margin:0 0 8px;font-size:20px}
.ftr .brand:hover{text-decoration:none}
.ftr-n{margin-top:24px;padding-top:24px;border-top:1px solid var(--line);font-size:13px;line-height:18px;max-width:none}

/* Portada (inicio) */
.hero{display:grid;grid-template-columns:minmax(0,560fr) minmax(0,520fr);gap:40px;align-items:start}
.hero-h{font-size:40px;line-height:46px;font-weight:800;letter-spacing:-.025em;text-wrap:balance}
.hero-p{color:var(--muted);margin-top:12px;max-width:520px;text-wrap:pretty}
.hero .sb{margin-top:24px}
.hero-a{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}
.hero-n{margin-top:12px;color:var(--muted);font-size:13px;line-height:18px}
.hero-n a{display:inline-flex;align-items:center;min-height:28px}
.stores{display:flex;flex-wrap:wrap;gap:8px;margin-top:24px}
.free{padding:16px}
.free+.free{margin-top:12px}
.free .cover{border-radius:8px}
.free-i{display:grid;gap:12px}
.free-a{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.free-a .btn-p{flex:1 0 100%}
.free-c{display:flex;margin-top:8px}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;align-items:start}
.free-r{display:flex;align-items:center;gap:12px}
.hits{display:grid;gap:8px;margin-bottom:24px}
.hit{text-decoration:underline;text-underline-offset:3px}
.band{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:0 16px;padding:14px 16px}

/* Formularios y avisos */
.acts-l{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.lbl{display:block;margin-top:12px;margin-bottom:4px;font-size:14px;line-height:20px;font-weight:600}
.inp{width:100%;height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--border)!important;background:var(--bg)!important;font-size:16px!important}
.inp[aria-invalid=true]{border-color:var(--danger)!important}
.err{color:var(--danger);font-weight:600;margin-top:6px}
.verdict{display:flex;gap:12px;align-items:flex-start;padding:12px;border-radius:10px;background:var(--soft)}
.verdict svg{flex:none;color:var(--link)}
.more-d{margin-top:12px}
.more-d summary{display:inline-flex;align-items:center;gap:6px;min-height:40px;font-size:14px;font-weight:600;color:var(--link);cursor:pointer;list-style:none}
.more-d summary::-webkit-details-marker{display:none}
.tbl{width:100%;border-collapse:collapse;font-size:14px;line-height:20px}
.tbl th,.tbl td{text-align:right;padding:8px 4px;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}
.tbl th:first-child{text-align:left}
.tbl thead th{border-top:0;color:var(--muted);font-weight:600}
.buybar{display:none}

.day{display:flex;flex-direction:column;align-items:center;justify-content:center;width:52px;height:52px;flex:none;border-radius:10px;background:var(--alt);font-size:12px;line-height:14px;color:var(--muted);font-weight:600;text-align:center}
.day b{font-size:20px;line-height:22px;color:var(--text);font-weight:800}
.doc{margin-top:32px}

/* Ficha */
.g-top{display:grid;grid-template-columns:minmax(0,480px) minmax(0,1fr);gap:32px;padding:24px;align-items:center}
.g-top .cover{border-radius:12px}
.g-price{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin-top:12px}
.g-price .price{font-size:40px;line-height:46px;letter-spacing:-.02em}
.g-price .was{font-size:16px;line-height:22px}
.g-buy{margin-top:16px;min-width:320px}
.g-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.g-cols{display:grid;grid-template-columns:minmax(0,1fr) 376px;gap:24px;align-items:start;margin-top:24px}
.stack{display:grid;gap:24px}
.box{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:16px}
.box>.h2{font-size:20px;line-height:26px;margin-bottom:12px}
.offer{position:relative;display:flex;align-items:center;gap:12px;min-height:72px;padding:12px;border-radius:8px}
.offer+.offer{border-top:1px solid var(--line);border-top-left-radius:0;border-top-right-radius:0}
.offer.best{background:var(--best);border-radius:8px}
.offer.best+.offer{border-top-color:transparent}
.offer:hover{background:var(--soft)}
.offer.best:hover{background:var(--best);filter:brightness(1.02)}
.offer:has(.stretch:focus-visible){outline:2px solid var(--link);outline-offset:-2px}
.offer .stretch:focus-visible{outline:none}
.faq details{border-top:1px solid var(--line)}
.faq details:first-of-type{border-top:0}
.faq summary{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:48px;padding:8px 0;font-weight:700;cursor:pointer;list-style:none}
.faq summary::-webkit-details-marker{display:none}
.faq summary svg{flex:none;color:var(--muted);transition:transform .15s}
.faq details[open] summary svg{transform:rotate(180deg)}
.faq details p{color:var(--muted);padding:0 0 14px;max-width:68ch}
.steps{counter-reset:s;display:grid;gap:12px;margin-top:12px}
.steps li{counter-increment:s;display:flex;gap:12px;align-items:flex-start}
.steps li::before{content:counter(s);flex:none;width:28px;height:28px;border-radius:999px;background:var(--alt);color:var(--text);font-size:14px;line-height:28px;font-weight:800;text-align:center}
.steps li>span{padding-top:2px}

/* Demostración de canje */
.demo{margin-top:32px;padding:16px;display:grid;justify-items:center;gap:12px;text-align:center}
.demo .h2{justify-self:start;text-align:left}
.demo-tabs,.demo-ctl{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.demo-tabs .chip[aria-pressed=true]{background:var(--text);color:var(--bg);border-color:var(--text)}
.demo-phone{width:100%;max-width:300px;border:2px solid var(--border);border-radius:24px;overflow:hidden;background:var(--bg)}
.demo-bar{padding:8px;font-size:14px;line-height:20px;font-weight:700;color:var(--muted);border-bottom:1px solid var(--border)}
.demo-screen{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:250px;padding:16px}
.demo-title{font-size:20px;line-height:26px;font-weight:800}
.demo-field{align-self:stretch;padding:8px;border-radius:8px;background:var(--alt);color:var(--muted);font-size:14px;line-height:20px}
.demo-ok{font-size:44px;line-height:48px;color:var(--good);font-weight:800}
.demo-cta{position:relative;align-self:stretch}
.demo-finger{position:absolute;right:14px;bottom:-12px;width:28px;height:28px;border-radius:999px;background:rgba(127,127,127,.35);border:2px solid var(--text);pointer-events:none}
.demo-cap{min-height:44px;max-width:44ch}
.demo-dots{display:flex;gap:6px}
.demo-dots i{width:22px;height:4px;border-radius:2px;background:var(--border)}
.demo-dots i[data-on=true]{background:var(--fill)}
.demo-ctl .btn:disabled{opacity:.4;cursor:default}
.demo-ctl .demo-arrow{width:44px;padding:0;font-size:22px}
@media (prefers-reduced-motion:no-preference){.demo-screen{animation:demo-in .25s ease}.demo-finger{animation:demo-tap 1.2s ease-in-out infinite}
@keyframes demo-in{from{opacity:0;transform:translateY(6px)}}@keyframes demo-tap{50%{transform:scale(.7)}}}

@media (min-width:900px){.hero-a .btn-p{background:var(--surface);border-color:var(--border);color:var(--text)}.hero-a .btn-p:hover{border-color:var(--link);color:var(--link);filter:none}}
@media (max-width:1139px){
.tiles{grid-template-columns:repeat(3,minmax(0,1fr))}
.hdr-s{display:none}
.below-xl{display:inline-flex!important}
.hdr-row{display:block;padding-bottom:12px}
.hdr-row.hdr-row-home{display:none}
.hdr-nav~.hdr-a{margin-left:auto}
}
@media (max-width:899px){
.wrap{padding:0 16px}
.body{padding-top:20px}
.sec{margin-top:32px}
.sec-h{margin-bottom:12px}
.h1{font-size:26px;line-height:31px}
.h2{font-size:20px;line-height:26px}
.only-m{display:inline-flex!important}
.only-mb{display:block!important}
.only-d,.only-db{display:none!important}
.hdr-row.hdr-row-home{display:block}
.hdr-in{height:56px}
.brand{font-size:20px;gap:8px;margin-right:auto}
.hdr-nav{display:none}
.hdr-row .sb-b{height:48px}
.ib{width:44px;height:44px}
.tabs{display:flex;flex:none;position:relative;z-index:30;background:var(--surface);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.tabs a{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:60px;font-size:12px;line-height:16px;font-weight:600;color:var(--muted)}
.tabs a[aria-current=page]{color:var(--link);font-weight:700}
.tabs a[aria-current=page]::before{content:'';position:absolute;top:-1px;width:28px;height:3px;border-radius:0 0 3px 3px;background:var(--link)}
.tabs .badge{top:4px;left:calc(50% + 6px);right:auto}
.tiles{gap:12px}
.hero{display:block}
.hero-h{font-size:28px;line-height:33px}
.hero-p{margin-top:8px;font-size:15px;line-height:21px}
.hero-a .btn{flex:1;padding:0 12px}
.hero-f{margin-top:24px}
.two{grid-template-columns:1fr;gap:32px}
.bar{margin-left:-16px;margin-right:-16px;padding-left:16px;padding-right:16px}
.g-top{display:block;padding:0;background:none;border:0}
.g-info{margin-top:16px}
.g-price .price{font-size:32px;line-height:38px}
.g-buy{width:100%;min-width:0}
.g-cols{grid-template-columns:minmax(0,1fr);gap:16px;margin-top:20px}
.buybar{position:sticky;bottom:0;z-index:20;display:flex;align-items:center;gap:12px;margin:16px -16px 0;padding:8px 16px;background:var(--surface);border-top:1px solid var(--line);box-shadow:0 -4px 16px rgba(16,16,32,.08)}
.stack{gap:16px}
.btn-m{min-height:44px}
.btn-i.btn-m{width:44px;min-height:44px}
.ftr{margin-top:48px}
.ftr-g{grid-template-columns:1fr 1fr;gap:24px 16px}
.ftr-g>:first-child{grid-column:1/-1}
.ftr a{min-height:44px}
.thumb{width:104px}
.row{gap:12px;padding:12px}
}
@media (max-width:639px){
.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}
.tile-b{padding:10px}
.band{grid-template-columns:auto minmax(0,1fr) auto}
.band>.pill{grid-area:2/2;justify-self:start;margin-top:8px}
.tile-t{font-size:14px;line-height:18px;min-height:36px}
.tile .price{font-size:18px;line-height:22px}
.tile .cover .tag{display:inline-flex}
.tile .tile-p .tag{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%)}
.res{grid-template:'t m f' auto 't p f' auto/96px minmax(0,1fr) 44px;gap:4px 12px}
.res>.thumb{width:96px;align-self:start;margin-top:2px}
.res>.end{text-align:left}
.cols3{columns:2;column-gap:16px}
}
@media (max-width:359px){
.tiles{grid-template-columns:1fr}
.cc-l{display:none!important}
.cols3{columns:1}
}
@media (max-height:480px){
.hdr-in{height:48px}
.hdr-row{padding-bottom:8px}
.hdr-row .sb-b{height:40px}
.tabs a{height:40px;flex-direction:row;gap:6px}
}
@media print{.hdr,.tabs,.ftr{display:none}}
`.replace(/\n/g, '').replace(/(font-size|line-height):([\d.]+)px/g, (_, prop: string, n: string) => `${prop}:${Number(n) / 16}rem`); // rem: crece con la letra del navegador
