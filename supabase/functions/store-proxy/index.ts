import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Proxy CORS para las APIs de las tiendas. Solo reenvía a hosts de la lista blanca
// (no es un proxy abierto).
const ALLOWED_HOSTS = new Set([
  "store.steampowered.com",
  "catalog.gog.com",
  "store.epicgames.com",
  "store.playstation.com",
  "displaycatalog.mp.microsoft.com",
]);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

// TEMPORAL (diagnóstico): registra el inicio de la respuesta de tiendas aún sin verificar.
const DEBUG_HOSTS = new Set(["catalog.gog.com"]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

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

  const upstream = await fetch(url, {
    method: req.method,
    headers: { "content-type": req.headers.get("content-type") ?? "application/json" },
    body: req.method === "POST" ? await req.text() : undefined,
  });
  const headers = new Headers(CORS);
  headers.set("content-type", upstream.headers.get("content-type") ?? "application/json");

  if (DEBUG_HOSTS.has(url.hostname)) {
    const text = await upstream.text();
    console.log(`[DEBUG] ${url.hostname} status=${upstream.status} len=${text.length} head=${text.slice(0, 1200).replace(/\s+/g, " ")}`);
    return new Response(text, { status: upstream.status, headers });
  }
  return new Response(upstream.body, { status: upstream.status, headers });
});
