/**
 * بيعمل نسخة static من الخمس منيوهات والخمس شاشات كاشير في مجلد docs/
 * (docs/ هو اللي GitHub Pages بينشره).
 *
 *   npm install
 *   npm run build
 *
 * الديمو بيستورد @instinct/files (FileCard و FileRouter) — حزمة داخلية مش
 * منشورة على npm، فالسكربت بيستبدلها بـ build/shim-files.tsx اللي بيعمل
 * نفس الحاجة من غير أي شكل إضافي على الصفحة.
 */
import esbuild from 'esbuild';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const OUT = path.join(ROOT, 'docs');
const SHIM = path.join(here, 'shim-files.tsx');

const apps = [
    { kind: 'menu', name: 'shawya', title: 'شويّة — منيو ديجيتال', bg: '#f4efec' },
    { kind: 'menu', name: 'juice', title: 'شربات — منيو ديجيتال', bg: '#f4efec' },
    { kind: 'menu', name: 'cake', title: 'سكر زيادة — منيو ديجيتال', bg: '#f4efec' },
    { kind: 'menu', name: 'koshary', title: 'كشري الحاج سيد — منيو ديجيتال', bg: '#f4efec' },
    { kind: 'menu', name: 'sea', title: 'بحر — منيو ديجيتال', bg: '#f4efec' },
    { kind: 'cashier', name: 'shawya', title: 'كاشير شويّة', bg: '#141110' },
    { kind: 'cashier', name: 'juice', title: 'كاشير شربات', bg: '#141110' },
    { kind: 'cashier', name: 'cake', title: 'كاشير سكر زيادة', bg: '#141110' },
    { kind: 'cashier', name: 'koshary', title: 'كاشير كشري', bg: '#141110' },
    { kind: 'cashier', name: 'sea', title: 'كاشير بحر', bg: '#141110' },
];

const html = (title, bg) => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="robots" content="noindex, nofollow" />
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&family=Tajawal:wght@400;500;700&family=Amiri:wght@400;700&display=swap" rel="stylesheet" />
<style>html,body{height:100%;margin:0}body{background:${bg}}</style>
<link rel="stylesheet" href="./app.css" />
</head>
<body>
<div id="root"></div>
<script src="./app.js" defer></script>
</body>
</html>
`;

const shimPlugin = {
    name: 'instinct-files-shim',
    setup(build) {
        build.onResolve({ filter: /^@instinct\/files$/ }, () => ({ path: SHIM }));
    },
};

/* الملفات المشتركة (order.tsx / order.css / feed.ts) متكررة في الخمس نسخ
   عن قصد: كل منيو وكل كاشير لازم يفضل قائم بذاته عشان scripts/new-instance.mjs
   ينسخه لوحده. الفحص ده بيمنع إن حد يعدّل نسخة واحدة ويسيب الباقي. */
const sharedFiles = [
    ['demos', 'src/order.tsx'],
    ['demos', 'src/order.css'],
    ['cashiers', 'src/feed.ts'],
];
for (const [dir, file] of sharedFiles) {
    const kind = dir === 'demos' ? 'menu' : 'cashier';
    const names = apps.filter((app) => app.kind === kind).map((app) => app.name);
    const first = readFileSync(path.join(ROOT, dir, names[0], file), 'utf8');
    for (const name of names.slice(1)) {
        if (readFileSync(path.join(ROOT, dir, name, file), 'utf8') !== first) {
            console.error(`✗ ${dir}/${name}/${file} مختلف عن ${dir}/${names[0]}/${file}`);
            console.error('  الملفات دي المفروض تفضل متطابقة — انسخ النسخة الصح على الباقي قبل البناء.');
            process.exit(1);
        }
    }
}

rmSync(OUT, { recursive: true, force: true });

for (const app of apps) {
    const srcDir = path.join(ROOT, app.kind === 'menu' ? 'demos' : 'cashiers', app.name);
    const outdir = path.join(OUT, app.kind, app.name);
    mkdirSync(outdir, { recursive: true });
    await esbuild.build({
        entryPoints: [path.join(srcDir, 'src', 'main.tsx')],
        outfile: path.join(outdir, 'app.js'),
        bundle: true,
        minify: true,
        target: ['es2019'],
        jsx: 'automatic',
        loader: { '.jpg': 'file', '.jpeg': 'file', '.png': 'file', '.svg': 'file' },
        assetNames: 'assets/[name]-[hash]',
        define: { 'process.env.NODE_ENV': '"production"' },
        plugins: [shimPlugin],
        absWorkingDir: srcDir,
        logLevel: 'warning',
    });
    writeFileSync(path.join(outdir, 'index.html'), html(app.title, app.bg), 'utf8');
    console.log('built', app.kind + '/' + app.name);
}

writeFileSync(path.join(OUT, 'index.html'), readFileSync(path.join(here, 'landing.html'), 'utf8'), 'utf8');
console.log('built landing page → docs/');
