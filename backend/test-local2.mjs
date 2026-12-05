import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import worker from './worker.js';

const db = new DatabaseSync(':memory:');
db.exec(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));

const DB = {
  prepare(sql) {
    let args = [];
    const stmt = {
      bind(...a) { args = a; return stmt; },
      async first() { const row = db.prepare(sql).get(...args); return row === undefined ? null : row; },
      async all() { return { results: db.prepare(sql).all(...args) }; },
      async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
    };
    return stmt;
  },
};

// ---- Telegram mock ----
let tgCalls = [];
let msgId = 500;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = String(url);
  if (u.includes('api.telegram.org')) {
    const method = u.split('/').pop();
    const body = JSON.parse(init?.body || '{}');
    tgCalls.push({ method, body });
    return new Response(JSON.stringify({ ok: true, result: { message_id: ++msgId } }), { headers: { 'content-type': 'application/json' } });
  }
  return realFetch(url, init);
};

const env = { DB, SESSION_KEY: 'test-session-key', TG_TOKEN: 'TEST:TOKEN', TG_HOOK: 'hooksecret', ADMIN_KEY: 'admin-key' };
const post = (path, body, headers = {}) => worker.fetch(new Request('https://x.dev' + path, {
  method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '1.1.1.1', ...headers }, body: JSON.stringify(body ?? {}),
}), env, { waitUntil: (p) => p });
const get = (path, headers = {}) => worker.fetch(new Request('https://x.dev' + path, { headers: { 'cf-connecting-ip': '1.1.1.1', ...headers } }), env, { waitUntil: (p) => p });

const out = [];
const log = (label, data) => out.push(`${label}: ${JSON.stringify(data)}`);
const J = async (res) => ({ status: res.status, ...(await res.json()) });

// 1) إنشاء كافيهين
const sok = await J(await post('/api/admin/cafe', { slug: 'sokkara', name: 'كافيه سُكرة', tables: 8 }, { 'x-admin-key': 'admin-key' }));
const nour = await J(await post('/api/admin/cafe', { slug: 'nour', name: 'كافيه نور', tables: 4 }, { 'x-admin-key': 'admin-key' }));
log('cafe sokkara', { status: sok.status, tables: sok.tables?.length, key: sok.cafe?.cashier_key?.slice(0, 8) + '…' });
log('cafe nour', { status: nour.status, tables: nour.tables?.length });
log('admin wrong key', await J(await post('/api/admin/cafe', { slug: 'x', name: 'x' })));

// 2) ربط شاتين بكودين مختلفين
const codeA = (await J(await post('/api/admin/linkcode', { cafe: 'sokkara' }, { 'x-admin-key': 'admin-key' }))).code;
const codeB = (await J(await post('/api/admin/linkcode', { cafe: 'nour' }, { 'x-admin-key': 'admin-key' }))).code;
await post('/api/tg/hooksecret', { message: { chat: { id: 111, title: 'كاشير سكرة' }, from: { first_name: 'أحمد' }, text: `/start ${codeA}` } });
await post('/api/tg/hooksecret', { message: { chat: { id: 222, title: 'كاشير نور' }, from: { first_name: 'محمود' }, text: `/start ${codeB}` } });
log('link replies', tgCalls.filter(c => c.method === 'sendMessage').map(c => ({ to: c.body.chat_id, text: c.body.text.slice(0, 34) })));
log('reuse used code', await J(await post('/api/tg/hooksecret', { message: { chat: { id: 333 }, text: `/start ${codeA}` } })).then(() => ({ last: tgCalls.at(-1).body.text.slice(0, 30) })));

// 3) جلسة + طلب من سُكرة
const s3 = await J(await post('/api/session', { cafe: 'sokkara', table: '3', secret: sok.tables[2].secret }));
log('session sokkara/3', { status: s3.status, ok: s3.ok, cafe: s3.cafe, table: s3.table });
const o1 = await J(await post('/api/order', { token: s3.token, cafe: 'sokkara', table: '3', items: [{ name: 'قهوة تركي', qty: 2, price: 30 }], note: 'من غير سكر' }));
log('order sokkara', o1);

// 4) طلب من نور (ترابيزة 2)
const n2 = await J(await post('/api/session', { cafe: 'nour', table: '2', secret: nour.tables[1].secret }));
const o2 = await J(await post('/api/order', { token: n2.token, cafe: 'nour', table: '2', items: [{ name: 'شاي', qty: 1, price: 20 }] }));

const orderMsgs = tgCalls.filter(c => c.method === 'sendMessage' && c.body.reply_markup);
log('order notifications', orderMsgs.map(c => ({ to: c.body.chat_id, head: c.body.text.split('\n')[0], ref: c.body.reply_markup.inline_keyboard[0][0].callback_data })));
log('nour chat got only nour?', orderMsgs.filter(c => c.body.chat_id === 222).map(c => c.body.text.split('\n')[1]));

// 5) قبول من الشات الغلط
await post('/api/tg/hooksecret', { callback_query: { id: 'cb1', data: `a:${o1.ref}`, message: { message_id: 501, chat: { id: 222 }, text: 'x' }, from: { id: 222 } } });
log('wrong-cafe callback', tgCalls.at(-1).body.text);
log('sokkara order state after wrong callback', db.prepare('SELECT state FROM orders WHERE ref = ?').get(o1.ref));

// 6) قبول من الشات الصح
await post('/api/tg/hooksecret', { callback_query: { id: 'cb2', data: `a:${o1.ref}`, message: { message_id: 501, chat: { id: 111 }, text: 'طلب جديد' }, from: { id: 111 } } });
log('right-cafe callback', tgCalls.at(-1).method + ' | ' + (tgCalls.at(-1).body.text || '').slice(-24));
log('sokkara order state after accept', db.prepare('SELECT state FROM orders WHERE ref = ?').get(o1.ref));

// 7) عزل الكاشير
const cashSok = await J(await get('/api/orders', { 'x-cashier-key': sok.cafe.cashier_key }));
const cashNour = await J(await get('/api/orders', { 'x-cashier-key': nour.cafe.cashier_key }));
log('cashier sokkara', { status: cashSok.status, orders: cashSok.orders?.map(o => `${o.table}:${o.state}`) });
log('cashier nour', { status: cashNour.status, orders: cashNour.orders?.map(o => `${o.table}:${o.state}`) });
log('cashier bad key', await J(await get('/api/orders', { 'x-cashier-key': 'nope' })));
log('status cross-cafe', await J(await post('/api/status', { ref: o2.ref, state: 'accepted' }, { 'x-cashier-key': sok.cafe.cashier_key })));

// 8) توكن منتهي (يوم أمس)
const enc = new TextEncoder();
const k = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
const sign = async (t) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(t))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const yday = '2026-12-04';
const body64 = btoa(`sokkara|3|${yday}`).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const staleToken = `${body64}.${(await sign(`t:sokkara:3:${yday}`)).slice(0, 28)}`;
log('stale token', await J(await post('/api/order', { token: staleToken, cafe: 'sokkara', table: '3', items: [{ name: 'x', qty: 1, price: 10 }] })));

// 9) تحقق من التوكن
log('bad secret', await J(await post('/api/session', { cafe: 'sokkara', table: '3', secret: 'zzz' })));
log('cross-cafe secret', await J(await post('/api/session', { cafe: 'nour', table: '3', secret: sok.tables[2].secret })));
log('health', await J(await get('/api/health')));

console.log(out.join('\n'));
