// Avisa por correo (Resend) de cada comentario nuevo. Lo llama el disparador de la
// migración 0014 con {"id": N}. Sin JWT: solo envía si la fila existe y aún no se avisó
// (notified_at nulo), así que repetir la llamada no manda correos de más.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method', { status: 405 });
  const id = Number((await req.json().catch(() => ({}))).id);
  if (!Number.isInteger(id) || id <= 0) return new Response('bad id', { status: 400 });

  const key = Deno.env.get('RESEND_API_KEY');
  const to = Deno.env.get('NOTIFY_EMAIL');
  if (!key || !to) return new Response('sin configurar', { status: 500 });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  // Reserva la fila: solo una llamada la consigue.
  const { data: row } = await db.from('feedback').update({ notified_at: new Date().toISOString() })
    .eq('id', id).is('notified_at', null).select('kind,message,contact,app,created_at').maybeSingle();
  if (!row) return new Response('nada que avisar', { status: 200 });

  const html = `<p><b>${esc(row.kind ?? '')}</b> · ${esc(row.app ?? '')} · ${esc(String(row.created_at))}</p>
<p style="white-space:pre-wrap">${esc(row.message ?? '')}</p>
<p>Contacto: ${row.contact ? esc(row.contact) : '(no dejó)'}</p>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Gangazo <onboarding@resend.dev>', to: [to], subject: `Gangazo: ${row.kind} nuevo`, html }),
  });
  if (!r.ok) {
    await db.from('feedback').update({ notified_at: null }).eq('id', id); // reintentable
    return new Response('resend ' + r.status, { status: 502 });
  }
  return new Response('ok');
});
