import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Proxy CORS para las APIs de las tiendas. Solo reenvía a hosts de la lista blanca
// (no es un proxy abierto). Además exige la clave anónima del proyecto en la cabecera `apikey`:
// frena el uso casual por terceros, aunque la clave sea pública (va en el bundle web).
const ALLOWED_HOSTS = new Set([
  "store.steampowered.com",
  "api.steampowered.com", // lista de deseos pública (importación a favoritos)
  "catalog.gog.com",
  "store.epicgames.com",
  "displaycatalog.mp.microsoft.com",
  "web.np.playstation.com", // búsqueda de PlayStation Store (GraphQL persistido, GET)
  "searching.nintendo-europe.com", // buscador de Nintendo eShop (Europa, EUR; Solr, GET)
]);

// Solo Epic usa POST (GraphQL); el resto de hosts solo acepta GET.
const POST_HOSTS = new Set(["store.epicgames.com"]);
const MAX_POST_BYTES = 64 * 1024;
const UPSTREAM_TIMEOUT_MS = 7000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, x-steam-key, x-psn-store-locale-override",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!anonKey || req.headers.get("apikey") !== anonKey) {
    return new Response("no autorizado", { status: 401, headers: CORS });
  }

  const target = new URL(req.url).searchParams.get("url");
  let url: URL;
  try {
    url = new URL(target ?? "");
  } catch {
    return new Response("url inválida", { status: 400, headers: CORS });
  }
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    return new Response("host no permitido", { status: 403, headers: CORS });
  }

  // La clave de Steam llega en cabecera (no en la URL, que acaba en logs) y solo se añade para api.steampowered.com.
  const steamKey = req.headers.get("x-steam-key");
  const hasKey = !!steamKey && url.hostname === "api.steampowered.com";
  if (hasKey) url.searchParams.set("key", steamKey);

  const allowed = req.method === "GET" || (req.method === "POST" && POST_HOSTS.has(url.hostname));
  if (!allowed) return new Response("método no permitido", { status: 405, headers: CORS });

  let body: string | undefined;
  if (req.method === "POST") {
    body = await req.text();
    if (new TextEncoder().encode(body).length > MAX_POST_BYTES) {
      return new Response("cuerpo demasiado grande", { status: 413, headers: CORS });
    }
  }

  try {
    const headers: Record<string, string> = { "content-type": req.headers.get("content-type") ?? "application/json" };
    // PlayStation decide moneda e idioma por esta cabecera; sin ella usa la IP del servidor (Reino Unido -> £).
    const locale = req.headers.get("x-psn-store-locale-override");
    if (url.hostname === "web.np.playstation.com" && locale && /^[a-z]{2}-[A-Za-z]{2}$/.test(locale)) {
      headers["X-PSN-Store-Locale-Override"] = locale;
    }
    const upstream = await fetch(url, {
      method: req.method,
      headers,
      body,
      redirect: "manual", // la lista blanca solo vale para el primer salto
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      return new Response("redirección no permitida", { status: 502, headers: CORS });
    }
    const out = new Headers(CORS);
    out.set("content-type", upstream.headers.get("content-type") ?? "application/json");
    if (req.method === "GET" && upstream.status === 200 && !hasKey && !url.searchParams.has("key")) out.set("Cache-Control", "public, max-age=60");
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch {
    return new Response("error al contactar con la tienda", { status: 502, headers: CORS });
  }
});
