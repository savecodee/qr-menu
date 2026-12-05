import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/ks-hero.jpg';
import bowlPhoto from './photos/ks-bowl.jpg';
import tameyaPhoto from './photos/ks-tameya.jpg';

/** رقم واتساب المحل — كل عميل بياخد نسخة برقمه. */
const SHOP_WHATSAPP = '201119522511';
const SHOP_NAME = 'كشري الحاج سيد';

const plates = [
    { id: 'small', name: 'طبق صغير', price: 25, line: 'للواحد اللي بيقول «أنا شبعان»' },
    { id: 'mid', name: 'طبق وسط', price: 35, line: 'اللي بيطلبوه الناس العاقلة' },
    { id: 'big', name: 'طبق كبير', price: 45, line: 'اللي بيتصور قبل ما يتاكل' },
];

type Item = { id: string; name: string; price: number; photo?: string; glyph: string };

const sides: Item[] = [
    { id: 'tameya', name: 'طعمية', price: 12, photo: tameyaPhoto, glyph: '●' },
    { id: 'egg', name: 'بيض مسلوق', price: 10, glyph: '◍' },
    { id: 'baten', name: 'باذنجان مقلي', price: 15, glyph: '◆' },
    { id: 'rice', name: 'رز زيادة', price: 10, glyph: '◇' },
    { id: 'onion', name: 'بصل مقرمش', price: 8, glyph: '◌' },
    { id: 'sauce', name: 'شطة زيادة', price: 5, glyph: '▲' },
];

const drinks: Item[] = [
    { id: 'soda', name: 'بيبسي', price: 15, glyph: '▮' },
    { id: 'water', name: 'مياه', price: 8, glyph: '▯' },
    { id: 'lemon', name: 'ليمون', price: 20, glyph: '◐' },
];

const money = (value: number) => value.toLocaleString('en-US');

function Ticker() {
    const words = ['كشري بلدي', 'طعمية سخنة', 'شطة على مزاجك', 'مفتوح لحد ٣ الفجر', 'الدفع كاش أو محفظة', 'بنغسل الإيد قبل ما نطبخ'];
    return <div className="ks-ticker" aria-hidden="true">
        <div className="ks-ticker-track">
            {[0, 1].map((copy) => <span key={copy}>{words.map((word, index) => <b key={index}>{word}<i>✦</i></b>)}</span>)}
        </div>
    </div>;
}

function Hero({ onOrder }: { onOrder: () => void }) {
    return <header className="ks-hero">
        <div className="ks-hero-photo">
            <img src={heroPhoto} alt="طبق كشري بلدي" />
            <span className="ks-sticker" aria-hidden="true">من<br />١٩٧٨</span>
        </div>
        <div className="ks-hero-block">
            <p className="ks-eyebrow">كشري · طعمية · السيدة زينب</p>
            <h1>كشري<br /><span>الحاج سيد</span></h1>
            <p className="ks-sub">بنطبخ من ١٩٧٨، وبنحط الشطة بزيادة. اطلب من ترابيزتك، والطبق يجيلك سخن.</p>
            <button type="button" className="ks-cta" onClick={onOrder}>اطلب طبقك <i aria-hidden="true">←</i></button>
        </div>
    </header>;
}

export function App() {
    const [cart, setCart] = React.useState<Record<string, number>>({});
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [flash, setFlash] = React.useState('');
    const orderRef = React.useRef<HTMLElement>(null);

    const catalog: Item[] = [
        ...plates.map((plate) => ({ id: plate.id, name: plate.name, price: plate.price, glyph: '◉', photo: plate.id === 'mid' ? bowlPhoto : undefined })),
        ...sides,
        ...drinks,
    ];

    const add = (id: string, qty = 1) => {
        setCart((current) => {
            const next = { ...current };
            const value = (next[id] ?? 0) + qty;
            if (value <= 0) delete next[id];
            else next[id] = value;
            return next;
        });
        setFlash(id);
        window.setTimeout(() => setFlash(''), 380);
    };

    const lines = catalog.filter((item) => cart[item.id]).map((item) => ({ id: item.id, name: item.name, price: item.price, qty: cart[item.id] }));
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

    return <FileCard lang="ar" dir="rtl">
        <div className="ks">
            <Ticker />
            <Hero onOrder={() => orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />

            <section className="ks-plates" aria-label="اختار حجم الطبق">
                <div className="ks-head">
                    <h2>اختار طبقك</h2>
                    <p>كل طبق بيتبني في الطبق نفسه</p>
                </div>
                <div className="ks-plate-grid">
                    {plates.map((plate, index) => <button key={plate.id} type="button"
                        className={`ks-plate${flash === plate.id ? ' is-flash' : ''}`}
                        style={{ animationDelay: `${index * 90}ms` }}
                        onClick={() => add(plate.id)}>
                        <span className="ks-plate-num">{['١', '٢', '٣'][index]}</span>
                        <b>{plate.name}</b>
                        <em>{money(plate.price)} <small>ج.م</small></em>
                        <p>{plate.line}</p>
                        <span className="ks-plate-add">ضيف +</span>
                    </button>)}
                </div>
            </section>

            <section className="ks-sides" aria-label="إضافات">
                <div className="ks-head">
                    <h2>إضافات</h2>
                    <p>زيادة الشطة ببلاش، البصل بفلوس</p>
                </div>
                <div className="ks-chips">
                    {[...sides, ...drinks].map((item) => <button key={item.id} type="button"
                        className={`ks-chip${flash === item.id ? ' is-flash' : ''}`}
                        onClick={() => add(item.id)}>
                        {item.photo ? <img src={item.photo} alt="" /> : <i aria-hidden="true">{item.glyph}</i>}
                        <b>{item.name}</b>
                        <em>{money(item.price)}</em>
                    </button>)}
                </div>
            </section>

            <section className="ks-receipt-wrap" id="order" ref={orderRef as React.RefObject<HTMLElement>} aria-label="الفاتورة">
                <div className="ks-receipt">
                    <div className="ks-receipt-head">
                        <b>{SHOP_NAME}</b>
                        <span>فاتورة مؤقتة · مش مدفوعة</span>
                        <span>{count ? `أصناف: ${count}` : 'مفيش حاجة لسه'}</span>
                    </div>
                    {lines.length === 0
                        ? <p className="ks-receipt-empty">اضغط على أي طبق أو إضافة فوق، والفاتورة هتتكتب لوحدها.</p>
                        : <ul className="ks-receipt-lines">
                            {lines.map((line) => <li key={line.id}>
                                <span className="ks-dots"><b>{line.name}</b></span>
                                <span className="ks-step">
                                    <button type="button" aria-label={`زيادة ${line.name}`} onClick={() => add(line.id, 1)}>+</button>
                                    <b>{line.qty}</b>
                                    <button type="button" aria-label={`تقليل ${line.name}`} onClick={() => add(line.id, -1)}>−</button>
                                </span>
                                <em>{money(line.price * line.qty)}</em>
                            </li>)}
                        </ul>}
                    <div className="ks-receipt-total">
                        <span>الإجمالي</span>
                        <b key={total}>{money(total)} <small>ج.م</small></b>
                    </div>
                    <div className="ks-fields">
                        <label><span>رقم الترابيزة</span>
                            <input inputMode="numeric" value={table} placeholder="٩" onChange={(event) => setTable(event.target.value)} />
                        </label>
                        <label><span>ملاحظات</span>
                            <input value={note} placeholder="مثال: من غير شطة" onChange={(event) => setNote(event.target.value)} />
                        </label>
                    </div>
                    <a className={`ks-send${lines.length ? '' : ' is-off'}`} href={lines.length ? waLink : undefined} target="_blank" rel="noreferrer">
                        ابعت الطلب على واتساب
                    </a>
                    <p className="ks-fine">الطلب بيوصل للمحل برسالة واتساب فيها كل حاجة. الدفع في المكان.</p>
                </div>
            </section>

            <footer className="ks-foot">
                <b>{SHOP_NAME}</b>
                <span>شارع القصر العيني · السيدة زينب · من ١١ الصبح لـ ٣ الفجر</span>
                <p>صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
