#!/usr/bin/env node
/**
 * بيعمل نسخة جديدة لمحل: منيو + شاشة كاشير، بقناة أوردر خاصة بالمحل.
 *
 * الاستخدام:
 *   node scripts/new-instance.mjs <اسم-المحل> [--from shawya]
 *   node scripts/new-instance.mjs cafe-nour --from juice
 *
 * اللي بيحصل:
 *   1. بيولّد قناة عشوائية طويلة (اسم المحل + ٣٢ حرف عشوائي).
 *   2. بينسخ الديمو والكاشير بتاعه لـ instances/<اسم-المحل>/.
 *   3. بيكتب القناة في src/channel.ts جوه المنيو وجوه الكاشير.
 *   4. بيحط .gitignore جوه مجلد النسخة، فالقناة عمرها ما توصل للريبو.
 *
 * القناة بتتخزن كمان في instances/<اسم-المحل>/.channel لو احتجتها بعدين.
 */
import { randomBytes } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

const args = process.argv.slice(2);
const slug = (args.find((a) => !a.startsWith('--')) || '').toLowerCase();
const fromIdx = args.indexOf('--from');
const from = fromIdx >= 0 ? args[fromIdx + 1] : 'shawya';

const demos = ['shawya', 'juice', 'cake', 'koshary', 'sea'];

if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(slug)) {
  console.error('اسم المحل لازم يكون حروف إنجليزي صغيرة وأرقام وشرطات، من 2 لـ 31 حرف. مثال: cafe-nour');
  process.exit(1);
}
if (!demos.includes(from)) {
  console.error(`مفيش ديمو اسمه ${from}. المتاح: ${demos.join(', ')}`);
  process.exit(1);
}

const out = join(root, 'instances', slug);
if (existsSync(out)) {
  console.error(`مجلد instances/${slug} موجود بالفعل. اختار اسم تاني أو امسحه الأول.`);
  process.exit(1);
}

/* قناة الأوردر: اسم المحل + ٣٢ حرف عشوائي — تخمينها مستحيل عمليًا. */
const channel = `qrq-${slug}-${randomBytes(16).toString('hex')}`;

const menuDir = join(out, 'menu');
const cashierDir = join(out, 'cashier');
mkdirSync(out, { recursive: true });
cpSync(join(root, 'demos', from), menuDir, { recursive: true });
cpSync(join(root, 'cashiers', from), cashierDir, { recursive: true });

writeFileSync(
  join(menuDir, 'src', 'channel.ts'),
  `/**
 * إعدادات النسخة — الملف ده خاص بمحل واحد بس.
 * القناة اتولدت مع النسخة، ومكانها هنا في ملف متجاهَل في git.
 * متنسخش في مكان عام، ولا في README، ولا في screenshot.
 */
export const ORDER_CHANNEL = '${channel}';

/* لينك شاشة الكاشير بعد ما ترفعها. */
export const CASHIER_URL = 'https://example.com/cashier';

/* رقم واتساب المحل، بصيغة دولية بدون + وبدون مسافات. */
export const SHOP_WHATSAPP = '201000000000';
`,
  'utf8'
);

writeFileSync(
  join(cashierDir, 'src', 'channel.ts'),
  `/**
 * إعدادات النسخة — قناة الأوردر بتاعة المحل ده.
 * نفس القناة اللي في menu/src/channel.ts. متنسخش في أي مكان عام.
 */
export const ORDER_CHANNEL = '${channel}';
`,
  'utf8'
);

writeFileSync(join(out, '.channel'), `${channel}\n`, { encoding: 'utf8', mode: 0o600 });

writeFileSync(
  join(out, '.gitignore'),
  ['menu/src/channel.ts', 'cashier/src/channel.ts', '.channel', ''].join('\n'),
  'utf8'
);

writeFileSync(
  join(out, 'SETUP.txt'),
  `نسخة ${slug}

1. القناة: موجودة في .channel وفي menu/src/channel.ts وفي cashier/src/channel.ts — متشاركهاش مع حد.
2. غيّر SHOP_WHATSAPP و CASHIER_URL في menu/src/channel.ts.
3. عدّل البراند والأصناف والأسعار في menu/src/App.tsx و cashier/src/App.tsx.
4. ارفع مجلد menu ومجلد cashier على هوست ثابت، وحط لينك الكاشير في CASHIER_URL.
5. اعمل QR على لينك المنيو، وسلّم لينك الكاشير على تابلت أو موبايل في الكاشير.
6. متشيلش .gitignore اللي جوه المجلد ده، ومترفعش src/channel.ts على GitHub.
`,
  'utf8'
);

console.log(`تم إنشاء النسخة: instances/${slug}  (التصميم: ${from})`);
console.log(`  منيو:  instances/${slug}/menu`);
console.log(`  كاشير: instances/${slug}/cashier`);
console.log(`  القناة اتكتبت في ${slug}/.channel وفي src/channel.ts بتاع المنيو والكاشير.`);
console.log(`  القناة شكلها: ${channel.slice(0, 9)}… (الباقي في الملف، ومش هيتطبع هنا)`);
