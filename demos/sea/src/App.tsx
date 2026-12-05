import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/bhr-hero.jpg';
import fishPhoto from './photos/bhr-fish.jpg';
import shrimpPhoto from './photos/bhr-shrimp.jpg';

/** رقم واتساب المطعم — كل عميل بياخد نسخة برقمه. */
const SHOP_WHATSAPP = '201119522511';
const SHOP_NAME = 'بحر';

type Item = { id: string; name: string; desc: string; price: number; perKilo?: boolean; photo?: string; group: 'grill' | 'fried' | 'cold' };

const items: Item[] = [
    { id: 'bass', name: 'قاروص', desc: 'بيتشوى على الفحم بقشره. اللي بيسأل «فيها شوك؟» بياخدها من غير قشر.', price: 320, perKilo: true, photo: fishPhoto, group: 'grill' },
    { id: 'shrimp', name: 'جمبري جامبو', desc: 'مشوي بالليمون والزيت. بيخلص قبل ما الطبق التاني يوصل.', price: 480, perKilo: true, photo: shrimpPhoto, group: 'grill' },
    { id: 'calamari', name: 'كاليماري', desc: 'مقرمش من بره وطري من جوه. بنقليه قدامك في نفس الطبق.', price: 240, perKilo: true, group: 'fried' },
    { id: 'bolti', name: 'بلطي', desc: 'السمكة اللي الكل بيعرفها. محشية رز وشبت، وبتضحك وهي في الطبق.', price: 180, perKilo: true, group: 'grill' },
    { id: 'sardine', name: 'سردين', desc: 'صغير ومملح صح. بيتاكل بالعيش البلدي في ثانية.', price: 160, perKilo: true, group: 'grill' },
    { id: 'ring', name: 'حلقات كاليماري', desc: 'مقلي ومغطى، وبيتبعت مع طرطور. اللي بيقوله «حبة بس» بيطلب تاني.', price: 210, group: 'fried' },
    { id: 'soup', name: 'شوربة سيفود', desc: 'شوربة سمك بالكريمة، بتدفّي وبتخلي القعدة تبدأ صح.', price: 90, group: 'cold' },
    { id: 'salad', name: 'سلطة بحر', desc: 'جمبري وكاليماري على خس وليمون. خفيفة ومش بتبان.', price: 150, group: 'cold' },
    { id: 'rice', name: 'رز صيادية', desc: 'رز بالبصل المكرمل، لونه بني وطعمه اللي الناس بتفتكره من البيت.', price: 70, group: 'cold' },
    { id: 'tahina', name: 'طحينة سيفود', desc: 'طحينة بليمون زيادة. بتنزل مع العيش قبل أي حاجة.', price: 45, group: 'cold' },
];

const weights = [
    { id: 'q', label: 'ربع كيلو', factor: 0.25 },
    { id: 'h', label: 'نص كيلو', factor: 0.5 },
    { id: 'k', label: 'كيلو', factor: 1 },
];

const groups = [
    { id: 'grill', label: 'على الفحم' },
    { id: 'fried', label: 'من المقلاة' },
    { id: 'cold', label: 'بارد وإضافات' },
];

const money = (value: number) => Math.round(value).toLocaleString('en-US');

function Waves() {
    return <div className="bh-waves" aria-hidden="true">
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none">
            <path d="M0,52 C180,92 320,10 520,38 C720,66 900,96 1120,54 C1260,28 1370,44 1440,58 L1440,90 L0,90 Z" />
        </svg>
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="bh-waves-b">
            <path d="M0,62 C220,30 380,86 620,60 C860,34 1020,80 1240,50 C1340,36 1400,52 1440,62 L1440,90 L0,90 Z" />
        </svg>
    </div>;
}

function Hero({ onOrder }: { onOrder: () => void }) {
    return <header className="bh-hero">
        <div className="bh-top">
            <span className="bh-mark">بحر<span aria-hidden="true">.</span></span>
            <span className="bh-today">صيد النهاردة <i aria-hidden="true" /> واصل الساعة ٦ الصبح</span>
        </div>
        <div className="bh-photo">
            <img src={heroPhoto} alt="سفرة سمك على البحر" />
            <Waves />
        </div>
        <div className="bh-card">
            <p className="bh-eyebrow">SEAFOOD · الجونة</p>
            <h1>السمك بييجي من البحر<br />وإحنا بنشويه</h1>
            <p className="bh-sub">منيو النهاردة بيتكتب على حسب اللي طلع في الشبكة. اطلب من ترابيزتك، وإحنا بنزنه ونشويه قدامك.</p>
            <div className="bh-actions">
                <button type="button" className="bh-cta" onClick={onOrder}>شوف صيد النهاردة</button>
                <span className="bh-price-note">الأسعار بالكيلو</span>
            </div>
        </div>
    </header>;
}

export function App() {
    const [cart, setCart] = React.useState<Record<string, number>>({});
    const [weight, setWeight] = React.useState('h');
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [flash, setFlash] = React.useState('');
    const orderRef = React.useRef<HTMLElement>(null);

    const factor = weights.find((row) => row.id === weight)?.factor ?? 0.5;
    const priceOf = (item: Item) => item.perKilo ? item.price * factor : item.price;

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

    const lines = items.filter((item) => cart[item.id]).map((item) => ({ id: item.id, name: item.name, price: priceOf(item), qty: cart[item.id], perKilo: item.perKilo }));
    const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);

    const message = [
        `طلب من ${SHOP_NAME}`,
        `الترابيزة: ${table || 'غير محدد'}`,
        '',
        ...lines.map((line) => `• ${line.name}${line.perKilo ? ` (${weights.find((row) => row.id === weight)?.label})` : ''} × ${line.qty} — ${money(line.price * line.qty)} ج.م`),
        '',
        `الإجمالي: ${money(total)} ج.م`,
        note.trim() ? `ملاحظات: ${note.trim()}` : '',
    ].filter(Boolean).join('\n');
    const waLink = `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(message)}`;

    return <FileCard lang="ar" dir="rtl">
        <div className="bh">
            <Hero onOrder={() => orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />

            <section className="bh-weight" aria-label="وزن السمك">
                <div className="bh-weight-copy">
                    <h2>بتاخد كام؟</h2>
                    <p>الوزن بيتحدد هنا، والسعر بيتحسب على الكيلو اللي فوق.</p>
                </div>
                <div className="bh-weights" role="group" aria-label="اختار الوزن">
                    {weights.map((row) => <button key={row.id} type="button"
                        className={weight === row.id ? 'bh-w is-on' : 'bh-w'}
                        onClick={() => setWeight(row.id)}>{row.label}</button>)}
                </div>
            </section>

            <section className="bh-menu" id="menu" aria-label="المنيو">
                {groups.map((group) => <div key={group.id} className="bh-group">
                    <div className="bh-group-head">
                        <h2>{group.label}</h2>
                        <span>{items.filter((item) => item.group === group.id).length} أطباق</span>
                    </div>
                    <ul className="bh-list">
                        {items.filter((item) => item.group === group.id).map((item, index) => <li key={item.id} className={`bh-row${flash === item.id ? ' is-flash' : ''}`} style={{ animationDelay: `${index * 60}ms` }}>
                            {item.photo ? <img className="bh-thumb" src={item.photo} alt={item.name} /> : <span className="bh-thumb bh-thumb-mark" aria-hidden="true">◍</span>}
                            <div className="bh-row-body">
                                <div className="bh-row-top">
                                    <h3>{item.name}</h3>
                                    <b>{money(priceOf(item))} <small>ج.م{item.perKilo ? ' / ' + weights.find((row) => row.id === weight)?.label : ''}</small></b>
                                </div>
                                <p>{item.desc}</p>
                            </div>
                            <button type="button" className="bh-add" onClick={() => add(item.id)} aria-label={`ضيف ${item.name}`}>+</button>
                        </li>)}
                    </ul>
                </div>)}
            </section>

            <section className="bh-order" id="order" ref={orderRef as React.RefObject<HTMLElement>} aria-label="طلبك">
                <div className="bh-order-head">
                    <h2>طلبك</h2>
                    <span>{count ? `أصناف: ${count}` : 'لسه فاضي'}</span>
                </div>
                {lines.length === 0
                    ? <p className="bh-empty">اختار سمكة أو طبق، وهيتجمع هنا. الوزن اللي اختارته فوق بيتطبق على السمك بس.</p>
                    : <>
                        <ul className="bh-lines">
                            {lines.map((line) => <li key={line.id}>
                                <span>{line.name}{line.perKilo ? <em> · {weights.find((row) => row.id === weight)?.label}</em> : null}</span>
                                <span className="bh-step">
                                    <button type="button" aria-label={`زيادة ${line.name}`} onClick={() => add(line.id, 1)}>+</button>
                                    <b>{line.qty}</b>
                                    <button type="button" aria-label={`تقليل ${line.name}`} onClick={() => add(line.id, -1)}>−</button>
                                </span>
                                <i>{money(line.price * line.qty)} ج.م</i>
                            </li>)}
                        </ul>
                        <div className="bh-total"><span>الإجمالي التقديري</span><b key={total}>{money(total)} ج.م</b></div>
                        <p className="bh-total-note">الوزن النهائي بيتحدد على الميزان قدامك، والفاتورة بتتظبط عليه.</p>
                        <div className="bh-fields">
                            <label><span>رقم الترابيزة</span>
                                <input inputMode="numeric" value={table} placeholder="١٢" onChange={(event) => setTable(event.target.value)} />
                            </label>
                            <label><span>ملاحظات</span>
                                <input value={note} placeholder="مثال: سمك مشوي من غير شطة" onChange={(event) => setNote(event.target.value)} />
                            </label>
                        </div>
                        <a className="bh-send" href={waLink} target="_blank" rel="noreferrer">ابعت الطلب على واتساب <i aria-hidden="true">↗</i></a>
                        <p className="bh-fine">الطلب بيوصل للمطعم برسالة واتساب فيها كل حاجة. الدفع في المكان.</p>
                    </>}
            </section>

            <footer className="bh-foot">
                <b>{SHOP_NAME}</b>
                <span>مارينا الجونة · من ١ الظهر لـ ١٢ بالليل</span>
                <p>صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
