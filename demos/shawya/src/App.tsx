import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/gr-hero.jpg';
import koftaPhoto from './photos/gr-kofta.jpg';
import tawookPhoto from './photos/gr-tawook.jpg';
import mixPhoto from './photos/gr-mix.jpg';
import lambPhoto from './photos/gr-lamb.jpg';

/** رقم واتساب المطعم — كل عميل بياخد نسخة برقمه. */
const SHOP_WHATSAPP = '201119522511';
const SHOP_NAME = 'شويّة';

type Item = { id: string; name: string; desc: string; price: number; unit?: string; photo?: string; cat: string; hot?: boolean };

const cats = [
    { id: 'all', label: 'الكل' },
    { id: 'grill', label: 'مشويات' },
    { id: 'chicken', label: 'فراخ' },
    { id: 'side', label: 'مقبلات' },
];

const items: Item[] = [
    { id: 'kofta', name: 'كفتة مشوية', desc: 'الكفتة بتتقلب على الفحم لحد ما تزعق. إحنا بنسمعها.', price: 120, unit: 'نص كيلو', photo: koftaPhoto, cat: 'grill', hot: true },
    { id: 'tawook', name: 'شيش طاووق', desc: 'فراخ متبلة ليلة كاملة، وصاحبة الطعم اللي مش هتعرف تسيبه.', price: 140, unit: 'سيخين', photo: tawookPhoto, cat: 'chicken', hot: true },
    { id: 'lamb', name: 'ريش ضاني', desc: 'الريش للناس اللي فاهمة. اللي مش فاهم هيبقى فاهم بعد أول لقمة.', price: 260, unit: '٤ قطع', photo: lambPhoto, cat: 'grill' },
    { id: 'mix', name: 'مشكل شويّة', desc: 'كل حاجة على الفحم في طبق واحد. للناس اللي مش بتحب تختار.', price: 320, unit: 'يكفي اتنين', photo: mixPhoto, cat: 'grill' },
    { id: 'pigeon', name: 'حمام محشي', desc: 'محشي رز وكبدة، وواخد راحته. الحمام ده بيلبس أحسن مننا.', price: 220, unit: 'واحدة', cat: 'grill' },
    { id: 'sausage', name: 'سجق بلدي', desc: 'حرّاق شوية، بيخليك تفتكر أيام الثانوية وانت بتضحك.', price: 110, unit: 'طبق', cat: 'grill' },
    { id: 'halfchick', name: 'فرخة مشوية', desc: 'نص فرخة على الفحم، جلدها مقرمش والقصة كلها في الجلد.', price: 150, unit: 'نص فرخة', cat: 'chicken' },
    { id: 'liver', name: 'كبدة إسكندراني', desc: 'سريعة زي كل حاجة حلوة في البلد دي.', price: 130, unit: 'طبق', cat: 'grill' },
    { id: 'bread', name: 'عيش بلدي', desc: 'سخن، بيوصل قبل الكلام.', price: 10, unit: 'رغيف', cat: 'side' },
    { id: 'salad', name: 'سلطة بلدي', desc: 'طماطم وخيار وبقدونس، بتعمل شغلها في نص الطلب.', price: 35, unit: 'طبق', cat: 'side' },
    { id: 'tahina', name: 'طحينة', desc: 'بتتخلط قدامك، وبتفضل تتخلط في دماغك.', price: 25, unit: 'طبق', cat: 'side' },
    { id: 'fries', name: 'بطاطس مقلية', desc: 'مقرمشة، وبتخلص قبل ما الطلب يخلص.', price: 45, unit: 'طبق', cat: 'side' },
];

const money = (value: number) => value.toLocaleString('en-US');

function Embers() {
    return <div className="sw-embers" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => <i key={i} style={{
            left: `${(i * 7 + 4) % 100}%`,
            animationDelay: `${(i % 7) * 0.7}s`,
            animationDuration: `${4 + (i % 5)}s`,
            width: `${3 + (i % 3) * 2}px`,
            height: `${3 + (i % 3) * 2}px`,
        }} />)}
    </div>;
}

function Hero({ onOrder }: { onOrder: () => void }) {
    return <header className="sw-hero">
        <img className="sw-hero-img" src={heroPhoto} alt="مشويات على الفحم في مطعم شويّة" />
        <div className="sw-hero-veil" />
        <Embers />
        <div className="sw-hero-top">
            <span className="sw-badge">فحم بلدي · من ٢٠١٤</span>
            <span className="sw-open"><i />مفتوح لحد ٢ بعد نص الليل</span>
        </div>
        <div className="sw-hero-body">
            <p className="sw-kicker">GRILL · MAADI</p>
            <h1 className="sw-title">شويّة</h1>
            <p className="sw-sub">لحمة على الفحم، ومفيش كلام كتير. اطلب من ترابيزتك، والطلب يوصلك وانت قاعد.</p>
            <button type="button" className="sw-cta" onClick={onOrder}>
                شوف المنيو واطلب
                <span aria-hidden="true">↓</span>
            </button>
        </div>
        <div className="sw-hero-foot">
            <span>٤.٩ <b>★</b> من ٢١٤ تقييم</span>
            <span>التوصيل ٣٥ دقيقة</span>
            <span>شارع ٩ · المعادي</span>
        </div>
    </header>;
}

function Facts() {
    const rows = [
        { k: 'الفحم', v: 'طبيعي، مش غاز' },
        { k: 'اللحمة', v: 'بتتقطع في نفس اليوم' },
        { k: 'الطلب', v: 'من الترابيزة بالـQR' },
    ];
    return <section className="sw-facts" aria-label="مميزات المطعم">
        {rows.map((row, i) => <div className="sw-fact" key={row.k} style={{ animationDelay: `${i * 90}ms` }}>
            <span>{row.k}</span>
            <b>{row.v}</b>
        </div>)}
    </section>;
}

function Offer({ onAdd }: { onAdd: () => void }) {
    return <section className="sw-offer" aria-label="عرض الليلة">
        <div className="sw-offer-glow" aria-hidden="true" />
        <div className="sw-offer-body">
            <span className="sw-offer-tag">عرض الليلة · لحد ١٢</span>
            <h2>٢ كيلو مشكل + ٤ عيش + سلطة</h2>
            <p>يكفي ٤ أشخاص، وبيطلع أرخص من إنك تطلب كل حاجة لوحدها.</p>
            <div className="sw-offer-price">
                <b>٤٩٠</b><span>ج.م</span>
                <s>٥٨٠</s>
            </div>
        </div>
        <button type="button" className="sw-offer-btn" onClick={onAdd}>ضيفه للسلة</button>
    </section>;
}

type CartLine = { id: string; name: string; price: number; qty: number };

export function App() {
    const [cart, setCart] = React.useState<Record<string, number>>({});
    const [active, setActive] = React.useState('all');
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [flash, setFlash] = React.useState('');
    const menuRef = React.useRef<HTMLDivElement | null>(null);

    const add = (id: string, qty: number) => {
        setCart((current) => {
            const next = { ...current };
            if (qty <= 0) delete next[id];
            else next[id] = qty;
            return next;
        });
        setFlash(id);
        window.setTimeout(() => setFlash(''), 420);
    };

    const lines: CartLine[] = items.filter((item) => cart[item.id]).map((item) => ({ id: item.id, name: item.name, price: item.price, qty: cart[item.id] }));
    const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    const shown = items.filter((item) => active === 'all' || item.cat === active);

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
        <div className="sw">
            <Hero onOrder={() => menuRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
            <Facts />
            <Offer onAdd={() => { add('mix', 1); add('bread', 4); add('salad', 1); }} />

            <section className="sw-menu" ref={menuRef} aria-label="المنيو">
                <div className="sw-menu-head">
                    <h2>المنيو</h2>
                    <p>{shown.length} أصناف على الفحم</p>
                </div>
                {count ? <a className="sw-jump" href="#order">السلة فيها {count} · {money(total)} ج.م ↓</a> : null}
                <div className="sw-tabs" role="tablist" aria-label="أقسام المنيو">
                    {cats.map((cat) => <button key={cat.id} type="button" role="tab" aria-selected={active === cat.id}
                        className={active === cat.id ? 'sw-tab is-on' : 'sw-tab'}
                        onClick={() => setActive(cat.id)}>{cat.label}</button>)}
                </div>
                <ul className="sw-list">
                    {shown.map((item, index) => {
                        const qty = cart[item.id] || 0;
                        return <li className={`sw-row${flash === item.id ? ' is-flash' : ''}`} key={item.id} style={{ animationDelay: `${index * 45}ms` }}>
                            <div className="sw-row-media">
                                {item.photo ? <img src={item.photo} alt={item.name} loading="lazy" /> : <span className="sw-row-glyph" aria-hidden="true">🔥</span>}
                                {item.hot ? <i className="sw-hot">الأكثر طلبًا</i> : null}
                            </div>
                            <div className="sw-row-body">
                                <div className="sw-row-top">
                                    <h3>{item.name}</h3>
                                    <span className="sw-row-price">{money(item.price)} <small>ج.م</small></span>
                                </div>
                                <p>{item.desc}</p>
                                <div className="sw-row-foot">
                                    <span className="sw-unit">{item.unit}</span>
                                    {qty === 0
                                        ? <button type="button" className="sw-add" onClick={() => add(item.id, 1)}>ضيف +</button>
                                        : <span className="sw-step">
                                            <button type="button" aria-label={`زيادة ${item.name}`} onClick={() => add(item.id, qty + 1)}>+</button>
                                            <b key={qty} className="sw-qty">{qty}</b>
                                            <button type="button" aria-label={`تقليل ${item.name}`} onClick={() => add(item.id, qty - 1)}>−</button>
                                        </span>}
                                </div>
                            </div>
                        </li>;
                    })}
                </ul>
            </section>


            <footer className="sw-foot">
                <p className="sw-foot-pitch">الصفحة دي اتعملت بخدمة <b>منيو QR</b>: المنيو بيتغير في دقيقة، والطلب بيوصل على واتساب وشاشة الكاشير، ومن غير أي تطبيق يتنزّل.</p>
                <p className="sw-foot-fine">كافيه تجريبي للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
            <section className="sw-cart" id="order" aria-label="طلبك">
                <div className="sw-cart-head">
                    <h2>طلبك</h2>
                    <span className="sw-cart-count">{count ? `أصناف: ${count}` : 'لسه فاضي'}</span>
                </div>
                {lines.length === 0
                    ? <p className="sw-cart-empty">اضغط «ضيف +» على أي صنف، والسلة هتتجمع هنا لوحدها.</p>
                    : <>
                        <ul className="sw-cart-lines">
                            {lines.map((line) => <li key={line.id}>
                                <span>{line.name}</span>
                                <span className="sw-step">
                                    <button type="button" aria-label={`زيادة ${line.name}`} onClick={() => add(line.id, line.qty + 1)}>+</button>
                                    <b>{line.qty}</b>
                                    <button type="button" aria-label={`تقليل ${line.name}`} onClick={() => add(line.id, line.qty - 1)}>−</button>
                                </span>
                                <em>{money(line.price * line.qty)} ج.م</em>
                            </li>)}
                        </ul>
                        <div className="sw-cart-total"><span>الإجمالي</span><b key={total}>{money(total)} ج.م</b></div>
                        <div className="sw-cart-fields">
                            <label><span>رقم الترابيزة</span>
                                <input inputMode="numeric" value={table} placeholder="٧" onChange={(event) => setTable(event.target.value)} />
                            </label>
                            <label><span>ملاحظات</span>
                                <input value={note} placeholder="مثال: الكفتة حرّاقة" onChange={(event) => setNote(event.target.value)} />
                            </label>
                        </div>
                        <a className="sw-send" href={waLink} target="_blank" rel="noreferrer">
                            ابعت الطلب على واتساب
                            <i aria-hidden="true">↗</i>
                        </a>
                        <p className="sw-cart-note">الطلب بيوصل للمطعم برسالة واتساب فيها الأصناف والترابيزة. الدفع في المكان.</p>
                    </>}
            </section>

        </div>
    </FileCard>;
}
