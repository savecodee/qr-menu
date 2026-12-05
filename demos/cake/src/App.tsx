import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/ck-hero.jpg';
import pistachioPhoto from './photos/ck-pistachio.jpg';
import tartPhoto from './photos/ck-tart.jpg';

/** رقم واتساب المحل — كل عميل بياخد نسخة برقمه. */
const SHOP_WHATSAPP = '201119522511';
const SHOP_NAME = 'سكر زيادة';

type Item = { id: string; name: string; desc: string; price: number; unit: string; photo?: string; glyph: string; group: 'cake' | 'tart' | 'box' };

const items: Item[] = [
    { id: 'pistachio', name: 'تورتة فستق', desc: 'تلات طبقات كريمة فستق، بتخلص قبل ما القعدة تخلص.', price: 95, unit: 'قطعة', photo: pistachioPhoto, glyph: '✦', group: 'cake' },
    { id: 'tart', name: 'تارت شوكولاتة', desc: 'شوكولاتة دارك وملح بحري. طعم محترم، ومحدش هيشاركك.', price: 85, unit: 'قطعة', photo: tartPhoto, glyph: '✦', group: 'tart' },
    { id: 'eclair', name: 'إكلير كراميل', desc: 'طويل وناعم، وبيقع من إيدك لو مسكته بثقة زيادة.', price: 45, unit: 'قطعة', glyph: '❋', group: 'tart' },
    { id: 'cheese', name: 'تشيز كيك لوتس', desc: 'القطعة اللي الناس بتطلبها وهي بتقول «أنا مش هاخد حاجة».', price: 90, unit: 'قطعة', glyph: '❋', group: 'cake' },
    { id: 'brownie', name: 'براوني سخن', desc: 'بيقدم سخن مع أيس كريم فانيليا. الفرق بيننا وبين غيرنا.', price: 75, unit: 'قطعة', glyph: '✦', group: 'cake' },
    { id: 'kunafa', name: 'كنافة بالقشطة', desc: 'بنتقدم كل يوم من ٤ العصر. اللي ييجي بدري بيلحق.', price: 80, unit: 'طبق', glyph: '❋', group: 'cake' },
    { id: 'basbousa', name: 'بسبوسة بلدي', desc: 'بتاعة تيتة، بس إحنا بنحط عليها لوز عشان نبان محترمين.', price: 40, unit: 'قطعة', glyph: '✦', group: 'tart' },
    { id: 'cake-half', name: 'نص كيلو تورتة', desc: 'تختار النوع وإحنا بنزينها. تكفي ٤ ولاد شقيين.', price: 340, unit: 'نص كيلو', glyph: '✧', group: 'box' },
    { id: 'cake-full', name: 'كيلو تورتة كامل', desc: 'لأعياد الميلاد والمناسبات اللي فيها كلام كتير وصور.', price: 640, unit: 'كيلو', glyph: '✧', group: 'box' },
    { id: 'box6', name: 'بوكس ٦ قطع', desc: 'بنختارهم لك على مزاج الشيف. ثقة في الله.', price: 260, unit: 'بوكس', glyph: '✧', group: 'box' },
];

const occasions = [
    { id: 'bday', title: 'عيد ميلاد', line: 'شمعة مجاناً، وأغنية إحنا مش بنحبها' },
    { id: 'wed', title: 'كتب كتاب', line: 'تورتة بالورد، والتقاطيع عليكم' },
    { id: 'gather', title: 'عزومة العيلة', line: 'بوكسات مرتبة، ومحدش هيعرف إنك مش طبّاخ' },
];

const money = (value: number) => value.toLocaleString('en-US');

function Sprinkles() {
    const dots = ['#e46a8b', '#c9a227', '#7a5cff', '#4bb3a1', '#ff9f68'];
    return <div className="sk-sprinkles" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, i) => <i key={i} style={{
            left: `${(i * 13 + 4) % 100}%`,
            background: dots[i % dots.length],
            animationDelay: `${(i % 9) * 0.8}s`,
            animationDuration: `${7 + (i % 5)}s`,
        }} />)}
    </div>;
}

function Hero({ onOrder }: { onOrder: () => void }) {
    return <header className="sk-hero">
        <Sprinkles />
        <div className="sk-hero-copy">
            <p className="sk-eyebrow">باتيسري · الزمالك · من ٢٠١٩</p>
            <h1>سكر زيادة<span aria-hidden="true">.</span></h1>
            <div className="sk-rule" aria-hidden="true" />
            <p className="sk-sub">بنعمل الحلويات بالحبة، والكريمة بالراحة. اطلب من ترابيزتك، والطبق ييجي وانت لسه بتتكلم.</p>
            <button type="button" className="sk-cta" onClick={onOrder}>اطلب من الترابيزة</button>
            <p className="sk-open"><i aria-hidden="true" /> فاتحين لحد ١٢ بالليل</p>
        </div>
        <div className="sk-arch">
            <img src={heroPhoto} alt="حلويات سكر زيادة" />
            <span className="sk-seal">مخبوز النهاردة</span>
        </div>
    </header>;
}

function Occasions() {
    return <section className="sk-occ" aria-label="مناسبات">
        {occasions.map((row, index) => <article key={row.id} className="sk-occ-card" style={{ animationDelay: `${index * 120}ms` }}>
            <span className="sk-occ-mark" aria-hidden="true">{['✧', '❋', '✦'][index]}</span>
            <h3>{row.title}</h3>
            <p>{row.line}</p>
        </article>)}
    </section>;
}

export function App() {
    const [cart, setCart] = React.useState<Record<string, number>>({});
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [flash, setFlash] = React.useState('');
    const [active, setActive] = React.useState('all');
    const orderRef = React.useRef<HTMLElement>(null);

    const add = (id: string, qty = 1) => {
        setCart((current) => {
            const next = { ...current };
            const value = (next[id] ?? 0) + qty;
            if (value <= 0) delete next[id];
            else next[id] = value;
            return next;
        });
        setFlash(id);
        window.setTimeout(() => setFlash(''), 400);
    };

    const lines = items.filter((item) => cart[item.id]).map((item) => ({ id: item.id, name: item.name, price: item.price, qty: cart[item.id] }));
    const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    const shown = items.filter((item) => active === 'all' || item.group === active);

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
        <div className="sk">
            <Hero onOrder={() => orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
            <Occasions />

            <section className="sk-menu" id="menu" aria-label="المنيو">
                <div className="sk-menu-head">
                    <h2>المنيو</h2>
                    <p>كل حاجة بتتعمل في نفس اليوم</p>
                </div>
                <div className="sk-tabs" role="tablist" aria-label="أقسام المنيو">
                    {[['all', 'الكل'], ['cake', 'تورتات'], ['tart', 'تارت وإكلير'], ['box', 'بوكسات ومناسبات']].map(([id, label]) => (
                        <button key={id} type="button" role="tab" aria-selected={active === id}
                            className={active === id ? 'sk-tab is-on' : 'sk-tab'}
                            onClick={() => setActive(id)}>{label}</button>
                    ))}
                </div>
                <ul className="sk-list">
                    {shown.map((item, index) => <li key={item.id} className={`sk-row${flash === item.id ? ' is-flash' : ''}`} style={{ animationDelay: `${index * 55}ms` }}>
                        <div className="sk-thumb">
                            {item.photo ? <img src={item.photo} alt={item.name} /> : <span aria-hidden="true">{item.glyph}</span>}
                        </div>
                        <div className="sk-row-body">
                            <div className="sk-row-top">
                                <h3>{item.name}</h3>
                                <b>{money(item.price)} <small>ج.م</small></b>
                            </div>
                            <p>{item.desc}</p>
                            <div className="sk-row-foot">
                                <span>{item.unit}</span>
                                <button type="button" onClick={() => add(item.id)}>ضيف للطلب</button>
                            </div>
                        </div>
                    </li>)}
                </ul>
            </section>

            <section className="sk-note" aria-label="كلمة من الشيف">
                <p>«لو مش عارف تختار، خد بوكس الستة. الشيف بيحب يختار للناس، وبيختار حلو.»</p>
                <span>— الشيف منى</span>
            </section>

            <section className="sk-order" id="order" ref={orderRef as React.RefObject<HTMLElement>} aria-label="طلبك">
                <div className="sk-order-head">
                    <h2>طلبك</h2>
                    <span>{count ? `أصناف: ${count}` : 'لسه فاضي'}</span>
                </div>
                {lines.length === 0
                    ? <p className="sk-empty">اختار أي حاجة من المنيو، وهتلاقيها هنا مستنياك.</p>
                    : <>
                        <ul className="sk-lines">
                            {lines.map((line) => <li key={line.id}>
                                <span>{line.name}</span>
                                <span className="sk-step">
                                    <button type="button" aria-label={`زيادة ${line.name}`} onClick={() => add(line.id, 1)}>+</button>
                                    <b>{line.qty}</b>
                                    <button type="button" aria-label={`تقليل ${line.name}`} onClick={() => add(line.id, -1)}>−</button>
                                </span>
                                <em>{money(line.price * line.qty)} ج.م</em>
                            </li>)}
                        </ul>
                        <div className="sk-total"><span>الإجمالي</span><b key={total}>{money(total)} ج.م</b></div>
                        <div className="sk-fields">
                            <label><span>رقم الترابيزة</span>
                                <input inputMode="numeric" value={table} placeholder="٢" onChange={(event) => setTable(event.target.value)} />
                            </label>
                            <label><span>ملاحظات للشيف</span>
                                <input value={note} placeholder="مثال: من غير مكسرات" onChange={(event) => setNote(event.target.value)} />
                            </label>
                        </div>
                        <a className="sk-send" href={waLink} target="_blank" rel="noreferrer">ابعت الطلب على واتساب <i aria-hidden="true">↗</i></a>
                        <p className="sk-fine">الطلب بيوصل للمحل برسالة واتساب فيها كل حاجة. الدفع في المكان.</p>
                    </>}
            </section>

            <footer className="sk-foot">
                <b>{SHOP_NAME}</b>
                <span>١٢ شارع البرازيل · الزمالك · من ١٠ الصبح لـ ١٢ بالليل</span>
                <p>صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
