import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/ks-hero.jpg';
import bowlPhoto from './photos/ks-bowl.jpg';
import tameyaPhoto from './photos/ks-tameya.jpg';

/** رقم واتساب المحل — كل عميل بياخد نسخة برقمه. */
const SHOP_WHATSAPP = '201119522511';
const SHOP_NAME = 'كشري الحاج سيد';
const CASHIER_TOPIC = 'qrq-koshary-6n8v2y';
const CASHIER_URL = 'https://files.instinct.com/quyqwzrfpft8';

const plates = [
    { id: 'small', name: 'طبق صغير', price: 25, line: 'للواحد اللي بيقول «أنا شبعان»' },
    { id: 'mid', name: 'طبق وسط', price: 35, line: 'اللي بيطلبوه الناس العاقلة' },
    { id: 'big', name: 'طبق كبير', price: 45, line: 'اللي بيتصور قبل ما يتاكل' },
];

type Extra = { id: string; name: string; price: number; photo?: string; glyph: string };

const sides: Extra[] = [
    { id: 'tameya', name: 'طعمية', price: 12, photo: tameyaPhoto, glyph: '●' },
    { id: 'egg', name: 'بيض مسلوق', price: 10, glyph: '◍' },
    { id: 'baten', name: 'باذنجان مقلي', price: 15, glyph: '◆' },
    { id: 'rice', name: 'رز زيادة', price: 10, glyph: '◇' },
    { id: 'onion', name: 'بصل مقرمش', price: 8, glyph: '◌' },
    { id: 'sauce', name: 'شطة زيادة', price: 5, glyph: '▲' },
];

const drinks: Extra[] = [
    { id: 'soda', name: 'بيبسي', price: 15, glyph: '▮' },
    { id: 'water', name: 'مياه', price: 8, glyph: '▯' },
    { id: 'lemon', name: 'ليمون', price: 20, glyph: '◐' },
];

const money = (value: number) => value.toLocaleString('en-US');

function Ticker() {
    const words = ['كشري بلدي', 'طعمية سخنة', 'شطة على مزاجك', 'مفتوح لحد ٣ الفجر', 'الدفع كاش أو محفظة'];
    return <div className="kw-ticker" aria-hidden="true">
        <div className="kw-ticker-track">
            {[0, 1].map((copy) => <span key={copy}>{words.map((word, index) => <b key={index}>{word}<i>✦</i></b>)}</span>)}
        </div>
    </div>;
}

export function App() {
    const [step, setStep] = React.useState(1);
    const [plate, setPlate] = React.useState('mid');
    const [plateQty, setPlateQty] = React.useState(1);
    const [picked, setPicked] = React.useState<Record<string, number>>({});
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [sent, setSent] = React.useState(false);

    const plateRow = plates.find((row) => row.id === plate) ?? plates[1];
    const extras = [...sides, ...drinks];

    const lines = [
        ...(plateQty > 0 ? [{ name: plateRow.name, price: plateRow.price, qty: plateQty }] : []),
        ...extras.filter((row) => picked[row.id]).map((row) => ({ name: row.name, price: row.price, qty: picked[row.id] })),
    ];
    const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);

    const message = [
        `طلب من ${SHOP_NAME}`,
        `الترابيزة: ${table || 'غير محدد'}`,
        '',
        ...lines.map((line) => `• ${line.name} × ${line.qty} — ${money(line.price * line.qty)} ج.م`),
        '',
        `الإجمالي: ${money(total)} ج.م`,
        note.trim() ? `ملاحظات: ${note.trim()}` : '',
    ].filter(Boolean).join('\n');
    const waLink = `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(message)}`;

    /* واتساب بيفتح الأول، وبعده الطلب بيروح للكاشير. لو التوبيك ما ردّش
       أو النت قطع، الزرار لسه بيفتح واتساب — عمره ما يبقى ميت. */
    const sendOrder = () => {
        window.open(waLink, '_blank', 'noopener');
        setSent(true);
        try {
            fetch(`https://ntfy.sh/${CASHIER_TOPIC}`, {
                method: 'POST',
                keepalive: true,
                headers: { 'Content-Type': 'text/plain' },
                body: JSON.stringify({
                    id: `koshary-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
                    table: table || 'غير محدد',
                    note: note.trim(),
                    lines: lines.map((line) => ({ name: line.name, qty: line.qty, price: line.price })),
                    total,
                    at: Date.now(),
                }),
            }).catch(() => undefined);
        } catch { /* الكاشير مش هيمنع الطلب */ }
    };

    const bump = (id: string, delta: number) => {
        setPicked((current) => {
            const next = { ...current };
            const value = (next[id] ?? 0) + delta;
            if (value <= 0) delete next[id];
            else next[id] = value;
            return next;
        });
    };

    const steps = ['الطبق', 'الإضافات', 'المراجعة'];

    return <FileCard lang="ar" dir="rtl">
        <div className="kw">
            <header className="kw-head">
                <div className="kw-head-top">
                    <span className="kw-tag">من ١٩٧٨ · السيدة زينب</span>
                    <span className="kw-open"><i />لحد ٣ الفجر</span>
                </div>
                <h1>اطلب طبقك<span>.</span></h1>
                <p>تلات خطوات وبس، والطبق يجيلك سخن على الترابيزة.</p>
            </header>
            <Ticker />

            <div className="kw-steps" aria-label="خطوات الطلب">
                {steps.map((label, index) => {
                    const num = index + 1;
                    const state = num === step ? 'is-on' : num < step ? 'is-done' : '';
                    return <button key={label} type="button" className={`kw-step ${state}`} onClick={() => setStep(num)}>
                        <b>{num < step ? '✓' : num}</b>
                        <span>{label}</span>
                    </button>;
                })}
            </div>
            <div className="kw-progress" aria-hidden="true"><i style={{ width: `${(step / 3) * 100}%` }} /></div>

            {step === 1 ? (
                <section className="kw-panel" aria-label="اختار الطبق">
                    <div className="kw-plate-art">
                        <img src={bowlPhoto} alt="طبق كشري" />
                        <span className="kw-plate-badge">{money(plateRow.price * plateQty)} <small>ج.م</small></span>
                    </div>
                    <div className="kw-plates">
                        {plates.map((row) => (
                            <button key={row.id} type="button" className={plate === row.id ? 'kw-plate is-on' : 'kw-plate'}
                                onClick={() => setPlate(row.id)}>
                                <b>{row.name}</b>
                                <span>{money(row.price)} ج.م</span>
                                <small>{row.line}</small>
                            </button>
                        ))}
                    </div>
                    <div className="kw-qty">
                        <span>كام طبق؟</span>
                        <div>
                            <button type="button" onClick={() => setPlateQty((value) => Math.max(1, value - 1))} aria-label="أقل">−</button>
                            <b>{plateQty}</b>
                            <button type="button" onClick={() => setPlateQty((value) => value + 1)} aria-label="أكتر">+</button>
                        </div>
                    </div>
                    <button type="button" className="kw-next" onClick={() => setStep(2)}>التالي: الإضافات ←</button>
                </section>
            ) : null}

            {step === 2 ? (
                <section className="kw-panel" aria-label="الإضافات">
                    <h2 className="kw-panel-title">عايز تضيف حاجة؟</h2>
                    <ul className="kw-extras">
                        {sides.map((row) => (
                            <li key={row.id} className={picked[row.id] ? 'kw-extra is-on' : 'kw-extra'}>
                                {row.photo ? <img src={row.photo} alt="" /> : <span className="kw-glyph" aria-hidden="true">{row.glyph}</span>}
                                <b>{row.name}</b>
                                <small>{money(row.price)} ج.م</small>
                                <div className="kw-extra-qty">
                                    <button type="button" onClick={() => bump(row.id, -1)} aria-label={`أقل ${row.name}`}>−</button>
                                    <b>{picked[row.id] ?? 0}</b>
                                    <button type="button" onClick={() => bump(row.id, 1)} aria-label={`أكتر ${row.name}`}>+</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <h2 className="kw-panel-title">حاجة تشربها؟</h2>
                    <div className="kw-drinks">
                        {drinks.map((row) => (
                            <button key={row.id} type="button" className={picked[row.id] ? 'kw-drink is-on' : 'kw-drink'}
                                onClick={() => bump(row.id, 1)}>
                                <b>{row.name}</b>
                                <small>{money(row.price)} ج.م</small>
                                {picked[row.id] ? <i>{picked[row.id]}</i> : null}
                            </button>
                        ))}
                    </div>
                    <div className="kw-nav">
                        <button type="button" className="kw-back" onClick={() => setStep(1)}>→ رجوع</button>
                        <button type="button" className="kw-next" onClick={() => setStep(3)}>التالي: المراجعة ←</button>
                    </div>
                </section>
            ) : null}

            {step === 3 ? (
                <section className="kw-panel kw-ticket" aria-label="المراجعة">
                    <div className="kw-ticket-top">
                        <b>فاتورة مبدئية</b>
                        <span>{count} حاجة · {money(total)} ج.م</span>
                    </div>
                    <ul className="kw-lines">
                        {lines.map((line, index) => (
                            <li key={index}><span>{line.name} × {line.qty}</span><b>{money(line.price * line.qty)}</b></li>
                        ))}
                        {lines.length === 0 ? <li className="kw-empty">لسه مختارتش حاجة. ارجع خطوة ورا.</li> : null}
                    </ul>
                    <div className="kw-total"><span>الإجمالي</span><b>{money(total)} ج.م</b></div>
                    <label className="kw-field"><span>رقم الترابيزة</span>
                        <input inputMode="numeric" value={table} placeholder="مثلاً ٥" onChange={(event) => setTable(event.target.value)} />
                    </label>
                    <label className="kw-field"><span>ملاحظات</span>
                        <input value={note} placeholder="شطة زيادة؟ من غير بصل؟" onChange={(event) => setNote(event.target.value)} />
                    </label>
                    <button type="button" className="kw-send" onClick={sendOrder}>ابعت الطلب للكاشير وعلى واتساب</button>
                    <p className="kw-hint">{sent ? 'الطلب اتبعت للكاشير، وواتساب اتفتح.' : `بيروح للكاشير على طول: ${CASHIER_URL.replace('https://', '')}`}</p>
                    <button type="button" className="kw-back" onClick={() => setStep(2)}>→ رجوع للإضافات</button>
                </section>
            ) : null}

            <footer className="kw-foot">
                <div className="kw-foot-art" aria-hidden="true"><img src={heroPhoto} alt="" /></div>
                <b>{SHOP_NAME}</b>
                <p>شارع القصر العيني · السيدة زينب · من ١١ الصبح لـ ٣ الفجر</p>
                <p className="kw-demo">صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
