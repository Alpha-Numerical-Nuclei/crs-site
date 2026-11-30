// Shared helpers for the form endpoints (Cloudflare Pages Functions).
// Files under functions/ that export no onRequest* handler are not routed.

const MAX = { name: 120, company: 160, email: 200, phone: 40, course: 160, experience: 120, level: 80, time: 40, delegates: 10, venue: 60, postcode: 12, date: 10, message: 4000, page: 200, form: 20 };

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const oneLine = (s) => s.replace(/[\r\n]+/g, ' ');
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** Read JSON (fetch) or urlencoded/multipart (plain HTML form) into a flat, length-capped object. */
async function readFields(request) {
  const type = request.headers.get('content-type') || '';
  let raw = {};
  if (type.includes('application/json')) raw = await request.json();
  else raw = Object.fromEntries((await request.formData()).entries());
  const out = {};
  for (const [k, max] of Object.entries(MAX)) if (raw[k] != null) out[k] = clean(raw[k], max);
  out.website = clean(raw.website, 200); // honeypot
  return { fields: out, wantsJson: type.includes('application/json') };
}

/** Where a plain form post should land: the page it came from (same-origin only), else a default. */
function backTo(request, fallback) {
  try {
    const ref = new URL(request.headers.get('referer') || '');
    if (ref.origin === new URL(request.url).origin) return ref.pathname;
  } catch {}
  return fallback;
}

function reply(request, wantsJson, ok, fallbackPath, status = ok ? 200 : 502) {
  if (wantsJson) return json({ ok }, status);
  const path = backTo(request, fallbackPath);
  return new Response(null, { status: 303, headers: { Location: `${path}#${ok ? 'sent' : 'error'}` } });
}

/**
 * Handle a form post end to end.
 *  spec: { required: string[], fallbackPath, subject(fields), lines: [label, key][] }
 */
export async function handleForm(context, spec) {
  const { request, env } = context;

  // Same-origin only: browsers send Origin on POST; reject cross-site posts.
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json({ ok: false, error: 'forbidden' }, 403);

  let parsed;
  try { parsed = await readFields(request); } catch { return json({ ok: false, error: 'bad request' }, 400); }
  const { fields, wantsJson } = parsed;

  // Honeypot: pretend success, send nothing.
  if (fields.website) return reply(request, wantsJson, true, spec.fallbackPath);

  const missing = spec.required.filter((k) => !fields[k]);
  if (missing.length) return wantsJson ? json({ ok: false, error: 'missing', fields: missing }, 422) : reply(request, false, false, spec.fallbackPath, 422);
  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return wantsJson ? json({ ok: false, error: 'invalid email' }, 422) : reply(request, false, false, spec.fallbackPath, 422);

  if (!env.RESEND_API_KEY || !env.MAIL_TO || !env.MAIL_FROM) {
    console.error('Form mail not configured: set RESEND_API_KEY, MAIL_TO and MAIL_FROM');
    return reply(request, wantsJson, false, spec.fallbackPath, 503);
  }

  const rows = spec.lines.filter(([, k]) => fields[k]);
  const text = rows.map(([label, k]) => `${label}: ${fields[k]}`).join('\n');
  const html = `<table cellpadding="6" style="font-family:sans-serif;font-size:14px">${rows
    .map(([label, k]) => `<tr><td><strong>${esc(label)}</strong></td><td>${esc(fields[k]).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: env.MAIL_TO.split(',').map((s) => s.trim()).filter(Boolean),
      ...(fields.email ? { reply_to: fields.email } : {}),
      subject: oneLine(spec.subject(fields)).slice(0, 200),
      text,
      html,
    }),
  }).catch((e) => { console.error('Resend fetch failed', e); return null; });

  if (!res || !res.ok) {
    console.error('Resend error', res?.status, res ? await res.text().catch(() => '') : '');
    return reply(request, wantsJson, false, spec.fallbackPath, 502);
  }
  return reply(request, wantsJson, true, spec.fallbackPath);
}
