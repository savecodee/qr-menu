/**
 * كافيه سُكرة — QR menu backend (Cloudflare Worker + D1)
 * متعدد العملاء: كل كافيه ليه صف في cafes، وترابيزاته وطلباته وشات تيليجرام بتاعه معزولة عنه.
 *
 * العميل (المنيو)
 *   POST /api/session   {cafe, table, secret}         -> {token, table, exp}
 *   POST /api/order     {token, cafe, table, items[]} -> {ref, id, verified}
 *
 * الكاشير (ويب)
 *   GET  /api/orders?limit=40     x-cashier-key
 *   POST /api/status  {ref, state} x-cashier-key
 *   POST /api/simulate            x-cashier-key
 *
 * الأدمن
 *   POST /api/admin/cafe     {slug, name, tables}    x-admin-key -> {cafe, tables[]}
 *   POST /api/admin/linkcode {cafe}                  x-admin-key -> {code, expires}
 *   GET  /api/admin/cafes                            x-admin-key
 *
 * تيليجرام
 *   POST /api/tg/<TG_HOOK>   webhook (setWebhook)
 */

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type,x-cashier-key,x-admin-key',
  'access-control-max-age': '86400',
};

const LIMITS = {
  gapMs: 15000,
  tablePerHour: 40,
  ipPerHour: 12,
  ipPerHourUnverified: 4,
  bodyBytes: 8000,
  maxItems: 40,
  maxQty: 30,
};

const enc = new TextEncoder();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS },
  });
}

function bad(message, status = 400, extra = {}) {
  return json({ ok: false, error: message, ...extra }, status);
}

function cairoDay(ts = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(ts));
}

function dayEnd(ts = Date.now()) {
  const [y, m, d] = cairoDay(ts).split('-').map(Number);
  return Date.UTC(y, m - 1, d + 1, 0, 0, 0) - 2 * 3600 * 1000; // منتصف ليل القاهرة (UTC+2 شتاءً)
}

async function hmac(key, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const b64 = (text) => btoa(unescape(encodeURIComponent(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (text) => decodeURIComponent(escape(atob(text.replace(/-/g, '+').replace(/_/g, '/'))));

async function makeToken(env, cafe, table, day) {
  const sig = (await hmac(env.SESSION_KEY, `t:${cafe}:${table}:${day}`)).slice(0, 28);
  return `${b64(`${cafe}|${table}|${day}`)}.${sig}`;
}

async function checkToken(env, token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  let cafe, table, day;
  try {
    [cafe, table, day] = unb64(body).split('|');
  } catch {
    return null;
  }
  if (!cafe || !table || !day) return null;
  const expected = (await hmac(env.SESSION_KEY, `t:${cafe}:${table}:${day}`)).slice(0, 28);
  if (sig !== expected) return null;
  if (day !== cairoDay()) return { cafe, table, stale: true };
  return { cafe, table, stale: false };
}

function shortRef() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}

function linkCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}

function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function money(value) {
  return Number(value || 0).toLocaleString('en-US');
}

async function readJson(request) {
  const text = await request.text();
  if (text.length > LIMITS.bodyBytes) throw new Error('too_large');
  return JSON.parse(text || '{}');
}

async function hit(env, key) {
  await env.DB.prepare('INSERT INTO hits (key, ts) VALUES (?, ?)').bind(key, Date.now()).run();
}

async function countHits(env, key, sinceMs) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM hits WHERE key = ? AND ts > ?').bind(key, sinceMs).first();
  return row?.n ?? 0;
}

async function lastHit(env, key) {
  const row = await env.DB.prepare('SELECT MAX(ts) AS ts FROM hits WHERE key = ?').bind(key).first();
  return row?.ts ?? 0;
}

/* ---------------- تيليجرام ---------------- */

async function tg(env, method, payload) {
  if (!env.TG_TOKEN) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    return data?.ok ? data.result : null;
  } catch {
    return null;
  }
}

function orderText(cafeName, order) {
  const lines = order.items.map((item) => `• ${item.name} × ${item.qty} — ${money(item.price * item.qty)} ج.م`);
  return [
    `☕ طلب جديد — ${cafeName}`,
    `ترابيزة ${order.table}${order.verified ? '' : ' (من غير QR)'}`,
    `رقم الطلب: ${order.ref}`,
    '',
    ...lines,
    '',
    `الإجمالي: ${money(order.total)} ج.م`,
    order.note ? `ملاحظة: ${order.note}` : '',
  ].filter(Boolean).join('\n');
}

function orderKeyboard(ref) {
  return {
    inline_keyboard: [[
      { text: 'قبول ✓', callback_data: `a:${ref}` },
      { text: 'رفض ✕', callback_data: `r:${ref}` },
    ]],
  };
}

async function notifyChats(env, cafe, order) {
  const { results } = await env.DB.prepare('SELECT chat_id FROM chat_links WHERE cafe_id = ? AND active = 1').bind(cafe.id).all();
  const chats = results || [];
  if (chats.length === 0) return;
  const text = orderText(cafe.name, order);
  const keyboard = orderKeyboard(order.ref);
  for (const row of chats) {
    const sent = await tg(env, 'sendMessage', {
      chat_id: row.chat_id,
      text,
      reply_markup: keyboard,
      disable_web_page_preview: true,
    });
    if (sent?.message_id) {
      await env.DB.prepare('UPDATE orders SET tg_message_id = ? WHERE ref = ?').bind(sent.message_id, order.ref).run();
    }
  }
}

async function handleTelegram(env, update) {
  const callback = update.callback_query;
  if (callback) {
    const data = String(callback.data || '');
    const [action, ref] = data.split(':');
    const chatId = String(callback.message?.chat?.id ?? callback.from?.id ?? '');
    const link = await env.DB.prepare('SELECT cafe_id FROM chat_links WHERE chat_id = ? AND active = 1').bind(chatId).first();
    if (!link) {
      await tg(env, 'answerCallbackQuery', { callback_query_id: callback.id, text: 'الشات ده مش مربوط بأي كافيه.', show_alert: true });
      return;
    }
    const order = await env.DB.prepare('SELECT * FROM orders WHERE ref = ?').bind(ref).first();
    if (!order || order.cafe_id !== link.cafe_id) {
      await tg(env, 'answerCallbackQuery', { callback_query_id: callback.id, text: 'الطلب مش بتاع الكافيه ده.', show_alert: true });
      return;
    }
    const state = action === 'a' ? 'accepted' : action === 'r' ? 'rejected' : null;
    if (!state) {
      await tg(env, 'answerCallbackQuery', { callback_query_id: callback.id, text: 'مش فاهم الطلب.' });
      return;
    }
    await env.DB.prepare('UPDATE orders SET state = ?, updated_at = ? WHERE ref = ?').bind(state, Date.now(), ref).run();
    await tg(env, 'answerCallbackQuery', { callback_query_id: callback.id, text: state === 'accepted' ? 'اتقبل ✓' : 'اترفض ✕' });
    if (callback.message?.message_id) {
      const base = String(callback.message.text || '').split('\n\nالحالة:')[0];
      await tg(env, 'editMessageText', {
        chat_id: chatId,
        message_id: callback.message.message_id,
        text: `${base}\n\nالحالة: ${state === 'accepted' ? 'اتقبل ✓' : 'اترفض ✕'}`,
        reply_markup: { inline_keyboard: [] },
      });
    }
    return;
  }

  const message = update.message;
  if (!message) return;
  const chatId = String(message.chat?.id ?? '');
  const text = String(message.text || '').trim();

  if (!text.startsWith('/start')) return;

  const code = clean(text.split(/\s+/)[1] || '', 12).toUpperCase();
  if (!code) {
    const link = await env.DB.prepare('SELECT c.name FROM chat_links l JOIN cafes c ON c.id = l.cafe_id WHERE l.chat_id = ? AND l.active = 1').bind(chatId).first();
    await tg(env, 'sendMessage', {
      chat_id: chatId,
      text: link
        ? `الشات ده مربوط بكافيه ${link.name} وبيوصله طلباته.`
        : 'ابعت كود الكافيه بعد الأمر، بالشكل ده:\n/start ABC123\nالكود بيجي من لوحة الكافيه.',
    });
    return;
  }

  const row = await env.DB.prepare('SELECT * FROM link_codes WHERE code = ?').bind(code).first();
  if (!row || row.used_at || row.expires_at < Date.now()) {
    await tg(env, 'sendMessage', { chat_id: chatId, text: 'الكود غلط أو انتهت صلاحيته. اطلب كود جديد من لوحة الكافيه.' });
    return;
  }
  const cafe = await env.DB.prepare('SELECT * FROM cafes WHERE id = ?').bind(row.cafe_id).first();
  if (!cafe) return;

  await env.DB.prepare('DELETE FROM chat_links WHERE chat_id = ?').bind(chatId).run();
  await env.DB.prepare('INSERT INTO chat_links (chat_id, cafe_id, title, linked_at, active) VALUES (?,?,?,?,1)')
    .bind(chatId, cafe.id, clean(message.chat?.title || message.from?.first_name || '', 60), Date.now()).run();
  await env.DB.prepare('UPDATE link_codes SET used_at = ? WHERE code = ?').bind(Date.now(), code).run();
  await tg(env, 'sendMessage', {
    chat_id: chatId,
    text: `تمام ✓ الشات ده بقى كاشير كافيه ${cafe.name}.\nكل طلب جديد هيوصل هنا، وتقدر تقبله أو ترفضه من الزرار تحت الطلب.`,
  });
}

/* ---------------- الراوتر ---------------- */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    try {
      if (url.pathname === '/api/health') {
        return json({ ok: true, day: cairoDay(), ts: Date.now(), bot: Boolean(env.TG_TOKEN) });
      }

      /* --- جلسة العميل --- */
      if (url.pathname === '/api/session' && request.method === 'POST') {
        const body = await readJson(request);
        const slug = clean(body.cafe, 40) || 'sokkara';
        const table = clean(body.table, 3);
        const secret = clean(body.secret, 40);
        if (!table || !secret) return bad('missing_table');
        const cafe = await env.DB.prepare('SELECT id, slug, name FROM cafes WHERE slug = ?').bind(slug).first();
        if (!cafe) return bad('bad_cafe', 404);
        const row = await env.DB.prepare('SELECT secret FROM tables WHERE cafe_id = ? AND no = ?').bind(cafe.id, table).first();
        if (!row || row.secret !== secret) return bad('bad_secret', 403);
        const day = cairoDay();
        return json({ ok: true, cafe: cafe.slug, cafe_name: cafe.name, table, token: await makeToken(env, cafe.slug, table, day), exp: dayEnd() });
      }

      /* --- طلب جديد --- */
      if (url.pathname === '/api/order' && request.method === 'POST') {
        const body = await readJson(request);
        const slug = clean(body.cafe, 40) || 'sokkara';
        const table = clean(body.table, 3);
        const items = Array.isArray(body.items) ? body.items.slice(0, LIMITS.maxItems) : [];
        if (!table) return bad('missing_table');
        if (items.length === 0) return bad('empty_order');

        const cafe = await env.DB.prepare('SELECT id, slug, name FROM cafes WHERE slug = ?').bind(slug).first();
        if (!cafe) return bad('bad_cafe', 404);

        const norm = [];
        let total = 0;
        for (const item of items) {
          const name = clean(item?.name, 60);
          const qty = Math.min(Math.max(parseInt(item?.qty, 10) || 0, 1), LIMITS.maxQty);
          const price = Math.min(Math.max(parseInt(item?.price, 10) || 0, 0), 5000);
          if (!name) continue;
          norm.push({ name, qty, price });
          total += qty * price;
        }
        if (norm.length === 0) return bad('empty_order');

        const session = body.token ? await checkToken(env, body.token) : null;
        if (body.token && !session) return bad('bad_token', 403);
        if (session?.stale) return bad('stale_token', 403);
        if (session && session.cafe !== cafe.slug) return bad('cafe_mismatch', 403);
        if (session && session.table !== table) return bad('table_mismatch', 403);
        const verified = Boolean(session && !session.stale);

        const now = Date.now();
        const ip = request.headers.get('cf-connecting-ip') || 'unknown';
        const ipKey = `ip:${ip}`;
        const tableKey = `${cafe.id}:${table}`;

        const gap = await lastHit(env, `gap:${tableKey}`);
        if (now - gap < LIMITS.gapMs) {
          return bad('slow_down', 429, { retry_in: Math.ceil((LIMITS.gapMs - (now - gap)) / 1000) });
        }
        if (await countHits(env, `t:${tableKey}`, now - 3600e3) >= LIMITS.tablePerHour) return bad('table_limit', 429);
        if (await countHits(env, ipKey, now - 3600e3) >= (verified ? LIMITS.ipPerHour : LIMITS.ipPerHourUnverified)) return bad('ip_limit', 429);

        const ref = shortRef();
        const note = clean(body.note, 160);
        await env.DB.prepare(
          'INSERT INTO orders (cafe_id, ref, table_no, verified, items, total, note, state, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
        ).bind(cafe.id, ref, table, verified ? 1 : 0, JSON.stringify(norm), total, note, 'new', now, now).run();

        await hit(env, `gap:${tableKey}`);
        await hit(env, `t:${tableKey}`);
        await hit(env, ipKey);

        const order = { ref, table, verified, items: norm, total, note, state: 'new', created_at: now };
        if (ctx?.waitUntil) ctx.waitUntil(notifyChats(env, cafe, order));
        else await notifyChats(env, cafe, order);

        const idRow = await env.DB.prepare('SELECT id FROM orders WHERE ref = ?').bind(ref).first();
        return json({ ok: true, ref, id: idRow?.id ?? null, verified, total });
      }

      /* --- الكاشير --- */
      if (url.pathname === '/api/orders' && request.method === 'GET') {
        const key = request.headers.get('x-cashier-key') || '';
        const cafe = await env.DB.prepare('SELECT id, name FROM cafes WHERE cashier_key = ?').bind(key).first();
        if (!cafe) return bad('unauthorized', 401);
        const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '40', 10) || 40, 1), 100);
        const { results } = await env.DB.prepare(
          'SELECT id, ref, table_no, verified, items, total, note, state, created_at, updated_at FROM orders WHERE cafe_id = ? ORDER BY id DESC LIMIT ?'
        ).bind(cafe.id, limit).all();
        const orders = (results || []).map((row) => ({
          id: row.id, ref: row.ref, table: row.table_no, verified: Boolean(row.verified),
          items: JSON.parse(row.items || '[]'), total: row.total, note: row.note || '',
          state: row.state, ts: row.created_at, updated: row.updated_at,
        }));
        return json({ ok: true, cafe: cafe.name, orders, now: Date.now() });
      }

      if (url.pathname === '/api/status' && request.method === 'POST') {
        const key = request.headers.get('x-cashier-key') || '';
        const cafe = await env.DB.prepare('SELECT id FROM cafes WHERE cashier_key = ?').bind(key).first();
        if (!cafe) return bad('unauthorized', 401);
        const body = await readJson(request);
        const ref = clean(body.ref, 12);
        const state = clean(body.state, 10);
        if (!ref || !['accepted', 'rejected', 'new'].includes(state)) return bad('bad_request');
        const res = await env.DB.prepare('UPDATE orders SET state = ?, updated_at = ? WHERE ref = ? AND cafe_id = ?')
          .bind(state, Date.now(), ref, cafe.id).run();
        if (!res.meta?.changes) return bad('not_found', 404);
        return json({ ok: true, ref, state });
      }

      if (url.pathname === '/api/simulate' && request.method === 'POST') {
        const key = request.headers.get('x-cashier-key') || '';
        const cafe = await env.DB.prepare('SELECT id, slug, name FROM cafes WHERE cashier_key = ?').bind(key).first();
        if (!cafe) return bad('unauthorized', 401);
        const menu = [
          { name: 'كابتشينو', price: 55 }, { name: 'تشيز كيك بيري', price: 80 },
          { name: 'شكشوكة بالبيض', price: 85 }, { name: 'آيس لاتيه', price: 70 },
          { name: 'قهوة تركي', price: 30 }, { name: 'موكا شوكولاتة', price: 65 },
        ];
        const pick = () => menu[Math.floor(Math.random() * menu.length)];
        const items = [pick(), pick()].map((item) => ({ ...item, qty: 1 + Math.floor(Math.random() * 2) }));
        const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
        const table = String(1 + Math.floor(Math.random() * 8));
        const ref = shortRef();
        const now = Date.now();
        await env.DB.prepare(
          'INSERT INTO orders (cafe_id, ref, table_no, verified, items, total, note, state, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
        ).bind(cafe.id, ref, table, 1, JSON.stringify(items), total, 'طلب تجريبي', 'new', now, now).run();
        const order = { ref, table, verified: true, items, total, note: 'طلب تجريبي' };
        if (ctx?.waitUntil) ctx.waitUntil(notifyChats(env, cafe, order));
        else await notifyChats(env, cafe, order);
        return json({ ok: true, ref, table, total });
      }

      /* --- الأدمن --- */
      if (url.pathname.startsWith('/api/admin/')) {
        if (!env.ADMIN_KEY || request.headers.get('x-admin-key') !== env.ADMIN_KEY) return bad('unauthorized', 401);

        if (url.pathname === '/api/admin/cafe' && request.method === 'POST') {
          const body = await readJson(request);
          const slug = clean(body.slug, 40).toLowerCase();
          const name = clean(body.name, 60);
          const count = Math.min(Math.max(parseInt(body.tables, 10) || 8, 1), 40);
          if (!slug || !name) return bad('bad_request');
          const exists = await env.DB.prepare('SELECT id FROM cafes WHERE slug = ?').bind(slug).first();
          if (exists) return bad('cafe_exists', 409);
          const id = `cafe-${slug}`;
          const cashierKey = `sk-${slug}-${(await hmac(env.SESSION_KEY, `cashier:${slug}:${Date.now()}`)).slice(0, 16)}`;
          await env.DB.prepare('INSERT INTO cafes (id, slug, name, cashier_key, created_at) VALUES (?,?,?,?,?)')
            .bind(id, slug, name, cashierKey, Date.now()).run();
          const tables = [];
          for (let i = 1; i <= count; i += 1) {
            const secret = (await hmac(env.SESSION_KEY, `table:${id}:${i}:${Date.now()}`)).slice(0, 6).toLowerCase();
            await env.DB.prepare('INSERT INTO tables (cafe_id, no, secret, label) VALUES (?,?,?,?)')
              .bind(id, String(i), secret, `ترابيزة ${i}`).run();
            tables.push({ no: String(i), secret });
          }
          return json({ ok: true, cafe: { id, slug, name, cashier_key: cashierKey }, tables });
        }

        if (url.pathname === '/api/admin/linkcode' && request.method === 'POST') {
          const body = await readJson(request);
          const slug = clean(body.cafe, 40).toLowerCase();
          const cafe = await env.DB.prepare('SELECT id, name FROM cafes WHERE slug = ?').bind(slug).first();
          if (!cafe) return bad('bad_cafe', 404);
          const code = linkCode();
          const expires = Date.now() + 30 * 60 * 1000;
          await env.DB.prepare('INSERT INTO link_codes (code, cafe_id, created_at, expires_at) VALUES (?,?,?,?)')
            .bind(code, cafe.id, Date.now(), expires).run();
          return json({ ok: true, cafe: cafe.name, code, expires });
        }

        if (url.pathname === '/api/admin/cafes' && request.method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT c.id, c.slug, c.name, (SELECT COUNT(*) FROM tables t WHERE t.cafe_id = c.id) AS tables, (SELECT COUNT(*) FROM orders o WHERE o.cafe_id = c.id) AS orders FROM cafes c ORDER BY c.created_at'
          ).all();
          return json({ ok: true, cafes: results || [] });
        }
      }

      /* --- تيليجرام webhook --- */
      if (url.pathname === `/api/tg/${env.TG_HOOK || 'none'}` && request.method === 'POST') {
        const update = await readJson(request);
        await handleTelegram(env, update);
        return json({ ok: true });
      }

      return bad('not_found', 404);
    } catch (err) {
      const message = String(err?.message || err);
      if (message === 'too_large') return bad('too_large', 413);
      return bad('server_error', 500, { detail: message.slice(0, 120) });
    }
  },

  async scheduled(event, env) {
    const now = Date.now();
    await env.DB.prepare('DELETE FROM hits WHERE ts < ?').bind(now - 2 * 86400e3).run();
    await env.DB.prepare('DELETE FROM link_codes WHERE expires_at < ?').bind(now - 86400e3).run();
    await env.DB.prepare('DELETE FROM orders WHERE created_at < ?').bind(now - 30 * 86400e3).run();
  },
};
