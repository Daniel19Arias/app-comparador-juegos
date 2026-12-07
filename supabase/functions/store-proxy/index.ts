import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Proxy CORS para las APIs de las tiendas. Solo reenvía a hosts de la lista blanca
// (no es un proxy abierto). Además exige la clave anónima del proyecto en la cabecera `apikey`:
// frena el uso casual por terceros, aunque la clave sea pública (va en el bundle web).
// store.playstation.com se quitó: su adaptador está desactivado (futureAdapters); reañadirlo al activarlo.
const ALLOWED_HOSTS = new Set([
  "store.steampowered.com",
  "api.steampowered.com", // lista de deseos pública (importación a favoritos)
  "catalog.gog.com",
  "store.epicgames.com",
  "displaycatalog.mp.microsoft.com",
]);

// Solo Epic usa POST (GraphQL); el resto de hosts solo acepta GET.
const POST_HOSTS = new Set(["store.epicgames.com"]);
const MAX_POST_BYTES = 64 * 1024;
const UPSTREAM_TIMEOUT_MS = 7000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey",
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
    const upstream = await fetch(url, {
      method: req.method,
      headers: { "content-type": req.headers.get("content-type") ?? "application/json" },
      body,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    const headers = new Headers(CORS);
    headers.set("content-type", upstream.headers.get("content-type") ?? "application/json");
    if (req.method === "GET" && upstream.status === 200) headers.set("Cache-Control", "public, max-age=60");
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return new Response("error al contactar con la tienda", { status: 502, headers: CORS });
  }
});
