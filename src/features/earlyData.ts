/**
 * La portada y /gratis enseñan arriba el juego gratis: su portada es lo más grande de la pantalla. Este guion va en la
 * cabecera de la página y pide la lista (y la portada) a la vez que se descarga la aplicación, en vez de después.
 */
export const freeGamesPath = (limit: number): string => `/rest/v1/current_free_games?select=*&order=ends_at.asc.nullslast&limit=${limit}`;

/** La clave (pública) va en la dirección: sin cabeceras propias no hay comprobación previa (CORS) y se ahorra un viaje.
 * `cover`: lo que se añade a una portada de Epic para pedirla al tamaño de la tarjeta, en móvil (hasta `phoneMax` px) y en
 * pantallas mayores (debe coincidir con lo que pide la tarjeta). */
export function earlyScript(base: string, key: string, path: string, cover: { phone: string; wide: string; phoneMax: number }): string {
  const url = JSON.stringify(`${base}${path}`);
  const q = JSON.stringify(`&apikey=${encodeURIComponent(key)}`);
  return `(function(){var p=location.pathname,s=location.search;if((p!=='/'&&p!=='/gratis')||/[?&](q=.|fav=1|ios=1|android=1|classic=1)/.test(s))return;var u=${url};var b=fetch(u+${q}).then(function(r){return r.ok?r.json():null}).catch(function(){return null});window.__early={url:u,at:Date.now(),body:b};b.then(function(rows){var src=rows&&rows[0]&&rows[0].image_url;if(!src)return;var x=new URL(src);if(!/(^|\\.)(epicgames\\.com|unrealengine\\.com)$/.test(x.hostname))return;var l=document.createElement('link');l.rel='preload';l.as='image';l.href=x.origin+x.pathname+(window.innerWidth<=${cover.phoneMax}?${JSON.stringify(cover.phone)}:${JSON.stringify(cover.wide)});l.setAttribute('fetchpriority','high');document.head.appendChild(l)}).catch(function(){})})()`;
}
