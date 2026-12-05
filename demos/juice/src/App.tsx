import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/js-hero.jpg';
import mangoPhoto from './photos/js-mango.jpg';
import berryPhoto from './photos/js-berry.jpg';

/** رقم واتساب المحل — كل عميل بياخد نسخة برقمه. */
const SHOP_WHATSAPP = '201119522511';
const SHOP_NAME = 'شربات';

type Item = { id: string; name: string; desc: string; price: number; unit: string; photo?: string; emoji: string; tint: string; group: 'juice' | 'smoothie' | 'hot' };

const items: Item[] = [
    { id: 'mango', name: 'مانجو', desc: 'مانجو عويس، تتقل في إيدك. بنعصرها قدامك ومش بنسألها رأيها.', price: 45, unit: 'كوباية كبيرة', photo: mangoPhoto, emoji: '🥭', tint: 'a', group: 'smoothie' },
    { id: 'berry', name: 'فراولة باللبن', desc: 'فراولة بلدي ولبن ساقع. طعم الطفولة بس من غير مذاكرة.', price: 50, unit: 'كوباية كبيرة', photo: berryPhoto, emoji: '🍓', tint: 'b', group: 'smoothie' },
    { id: 'orange', name: 'برتقال', desc: 'برتقال بلدي، بيتعصر وما بيتحلاش. حاجة واحدة بس في الدنيا كده.', price: 35, unit: 'كوباية', emoji: '🍊', tint: 'c', group: 'juice' },
    { id: 'lemon', name: 'ليمون بالنعناع', desc: 'ساقع بيصحّي. لو نايم من الصبح، ده المنبّه اللي مش هيقفلك.', price: 30, unit: 'كوباية', emoji: '🍋', tint: 'd', group: 'juice' },
    { id: 'guava', name: 'جوافة', desc: 'جوافة بيضا بتلزق في الحلق، وده أحلى حاجة فيها.', price: 40, unit: 'كوباية', emoji: '🍐', tint: 'e', group: 'juice' },
    { id: 'sugarcane', name: 'قصب', desc: 'قصب ساقع من الماكينة. صوت العصر لوحده بيروّق اليوم.', price: 25, unit: 'كوباية', emoji: '🎋', tint: 'f', group: 'juice' },
    { id: 'cocktail', name: 'كوكتيل شربات', desc: 'خمس فواكه فوق بعض، وكل واحدة بتزق التانية عشان تطلع.', price: 55, unit: 'كوباية كبيرة', emoji: '🥤', tint: 'g', group: 'smoothie' },
    { id: 'avocado', name: 'أفوكادو بالعسل', desc: 'تقيل ومخمخ. للناس اللي بتفطر الساعة ٣ العصر.', price: 65, unit: 'كوباية كبيرة', emoji: '🥑', tint: 'h', group: 'smoothie' },
    { id: 'date', name: 'تمر باللبن', desc: 'تمر رمضان في أي يوم من السنة. بنحب نعيش الجو.', price: 40, unit: 'كوباية', emoji: '🌴', tint: 'i', group: 'smoothie' },
    { id: 'carrot', name: 'جزر بالبرتقال', desc: 'بتشربه وانت حاسس إنك بتعمل حاجة مفيدة. وده كفاية.', price: 35, unit: 'كوباية', emoji: '🥕', tint: 'j', group: 'juice' },
    { id: 'watermelon', name: 'بطيخ', desc: 'موسم بس. لو خلص، متزعلش، تعالى السنة الجاية.', price: 30, unit: 'كوباية', emoji: '🍉', tint: 'k', group: 'juice' },
    { id: 'tea', name: 'كركديه ساقع', desc: 'أحمر، وبيصبغ لسانك. محدش هيعرف إنك شربت حاجة تانية.', price: 25, unit: 'كوباية', emoji: '🌺', tint: 'l', group: 'hot' },
];

const extras = [
    { id: 'mint', name: 'نعناع زيادة', price: 5 },
    { id: 'honey', name: 'عسل نحل', price: 10 },
    { id: 'ice', name: 'تلج مكسّر', price: 0 },
    { id: 'seeds', name: 'بذور شيا', price: 12 },
];

const sizes = [
    { id: 'm', label: 'وسط', add: 0 },
    { id: 'l', label: 'كبير', add: 8 },
    { id: 'xl', label: 'دلوقتي حالاً', add: 16 },
];

const money = (value: number) => value.toLocaleString('en-US');

function Bubbles() {
    return <div className="jb-bubbles" aria-hidden="true">
        {Array.from({ length: 16 }).map((_, i) => <i key={i} style={{
            left: `${(i * 11 + 5) % 100}%`,
            width: `${6 + (i % 4) * 5}px`,
            height: `${6 + (i % 4) * 5}px`,
            animationDelay: `${(i % 6) * 0.9}s`,
            animationDuration: `${5 + (i % 4)}s`,
        }} />)}
    </div>;
}

function Hero({ onOrder }: { onOrder: () => void }) {
    return <header className="jb-hero">
        <div className="jb-hero-frame">
            <img src={heroPhoto} alt="عصاير فريش على البار" />
            <Bubbles />
            <span className="jb-float jb-float-a" aria-hidden="true">🍊</span>
            <span className="jb-float jb-float-b" aria-hidden="true">🥭</span>
            <span className="jb-float jb-float-c" aria-hidden="true">🍓</span>
            <span className="jb-float jb-float-d" aria-hidden="true">🍋</span>
        </div>
        <div className="jb-hero-copy">
            <p className="jb-kicker">عصير · سموذي · المهندسين</p>
            <h1>شربات<span aria-hidden="true">.</span></h1>
            <p className="jb-sub">بنعصر قدامك، والسكر على مزاجك مش على مزاجنا. اطلب من ترابيزتك والكوباية تيجيلك.</p>
            <div className="jb-ctas">
                <button type="button" className="jb-cta" onClick={onOrder}>اطلب دلوقتي <span aria-hidden="true">→</span></button>
                <a className="jb-ghost" href="#menu">شوف اللي عندنا</a>
            </div>
            <ul className="jb-facts">
                <li><b>١٢</b> نوع فريش</li>
                <li><b>٣</b> دقايق وتكون جاهزة</li>
                <li><b>٤.٨</b> ★ من ٣٠٩</li>
            </ul>
        </div>
    </header>;
}

function Trend({ onAdd }: { onAdd: (id: string) => void }) {
    const picks = items.filter((item) => ['cocktail', 'mango', 'berry', 'avocado'].includes(item.id));
    return <section className="jb-trend" aria-label="الأكثر طلباً">
        <div className="jb-sec-head">
            <h2>الناس بتطلب إيه</h2>
            <p>اسحب بالشمال، كلهم ورا بعض</p>
        </div>
        <div className="jb-scroller">
            {picks.map((item, index) => <article key={item.id} className="jb-trend-card" style={{ animationDelay: `${index * 90}ms` }}>
                <div className={`jb-trend-art tint-${item.tint}`}>
                    {item.photo ? <img src={item.photo} alt={item.name} /> : <span>{item.emoji}</span>}
                    <b className="jb-rank">{index + 1}</b>
                </div>
                <h3>{item.name}</h3>
                <p>{item.unit}</p>
                <div className="jb-trend-foot">
                    <b>{money(item.price)} <small>ج.م</small></b>
                    <button type="button" onClick={() => onAdd(item.id)}>ضيف +</button>
                </div>
            </article>)}
        </div>
    </section>;
}

export function App() {
    const [cart, setCart] = React.useState<Record<string, number>>({});
    const [size, setSize] = React.useState('m');
    const [picked, setPicked] = React.useState<string[]>(['ice']);
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [flash, setFlash] = React.useState('');
    const orderRef = React.useRef<HTMLElement>(null);

    const sizeAdd = sizes.find((row) => row.id === size)?.add ?? 0;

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

    const lines = items.filter((item) => cart[item.id]).map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price + sizeAdd,
        qty: cart[item.id],
    }));
    const extrasPrice = picked.reduce((sum, id) => sum + (extras.find((row) => row.id === id)?.price ?? 0), 0);
    const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0) + extrasPrice;
    const count = lines.reduce((sum, line) => sum + line.qty, 0);

    const message = [
        `طلب من ${SHOP_NAME}`,
        `الترابيزة: ${table || 'غير محدد'}`,
        '',
        ...lines.map((line) => `• ${line.name} (${sizes.find((row) => row.id === size)?.label}) × ${line.qty} — ${money(line.price * line.qty)} ج.م`),
        ...(picked.length ? [`إضافات: ${picked.map((id) => extras.find((row) => row.id === id)?.name).join(' + ')}`] : []),
        '',
        `الإجمالي: ${money(total)} ج.م`,
        note.trim() ? `ملاحظات: ${note.trim()}` : '',
    ].filter(Boolean).join('\n');
    const waLink = `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(message)}`;

    return <FileCard lang="ar" dir="rtl">
        <div className="jb">
            <Hero onOrder={() => orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
            <Trend onAdd={add} />

            <section className="jb-menu" id="menu" aria-label="المنيو">
                <div className="jb-sec-head">
                    <h2>المنيو كله</h2>
                    <p>كل الأسعار للكوباية</p>
                </div>
                <div className="jb-sizes" role="group" aria-label="حجم الكوباية">
                    {sizes.map((row) => <button key={row.id} type="button"
                        className={size === row.id ? 'jb-size is-on' : 'jb-size'}
                        onClick={() => setSize(row.id)}>
                        {row.label}{row.add ? <em>+{row.add}</em> : null}
                    </button>)}
                </div>
                <div className="jb-grid">
                    {items.map((item, index) => <article key={item.id} className={`jb-card${flash === item.id ? ' is-flash' : ''}`} style={{ animationDelay: `${(index % 8) * 60}ms` }}>
                        <div className={`jb-art tint-${item.tint}`}>
                            {item.photo ? <img src={item.photo} alt={item.name} /> : <span>{item.emoji}</span>}
                        </div>
                        <div className="jb-card-body">
                            <h3>{item.name}</h3>
                            <p>{item.desc}</p>
                            <div className="jb-card-foot">
                                <b>{money(item.price + sizeAdd)} <small>ج.م</small></b>
                                <button type="button" onClick={() => add(item.id)} aria-label={`ضيف ${item.name}`}>+</button>
                            </div>
                        </div>
                    </article>)}
                </div>
            </section>

            <section className="jb-build" aria-label="اعمل عصيرك">
                <h2>اعمل عصيرك بنفسك</h2>
                <p>اختار الحجم فوق، وضيف اللي انت عايزه. إحنا مش بنتدخل في اختياراتك.</p>
                <div className="jb-chips">
                    {extras.map((row) => <button key={row.id} type="button"
                        className={picked.includes(row.id) ? 'jb-chip is-on' : 'jb-chip'}
                        onClick={() => setPicked((current) => current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id])}>
                        {row.name}
                        <em>{row.price ? `+${row.price}` : 'ببلاش'}</em>
                    </button>)}
                </div>
                <p className="jb-build-note">الإضافات بتتحسب مرة واحدة على الطلب: <b>{money(extrasPrice)} ج.م</b></p>
            </section>

            <section className="jb-order" id="order" ref={orderRef as React.RefObject<HTMLElement>} aria-label="طلبك">
                <div className="jb-order-head">
                    <h2>طلبك</h2>
                    <span>{count ? `أصناف: ${count}` : 'لسه فاضي'}</span>
                </div>
                {lines.length === 0
                    ? <p className="jb-empty">اضغط «ضيف +» على أي كوباية، والطلب هيتجمع هنا لوحده.</p>
                    : <>
                        <ul className="jb-lines">
                            {lines.map((line) => <li key={line.id}>
                                <span>{line.name}</span>
                                <span className="jb-step">
                                    <button type="button" aria-label={`زيادة ${line.name}`} onClick={() => add(line.id, 1)}>+</button>
                                    <b>{line.qty}</b>
                                    <button type="button" aria-label={`تقليل ${line.name}`} onClick={() => add(line.id, -1)}>−</button>
                                </span>
                                <em>{money(line.price * line.qty)} ج.م</em>
                            </li>)}
                        </ul>
                        <div className="jb-total"><span>الإجمالي</span><b key={total}>{money(total)} ج.م</b></div>
                        <div className="jb-fields">
                            <label><span>رقم الترابيزة</span>
                                <input inputMode="numeric" value={table} placeholder="٤" onChange={(event) => setTable(event.target.value)} />
                            </label>
                            <label><span>ملاحظات</span>
                                <input value={note} placeholder="مثال: سكر خفيف" onChange={(event) => setNote(event.target.value)} />
                            </label>
                        </div>
                        <a className="jb-send" href={waLink} target="_blank" rel="noreferrer">ابعت الطلب على واتساب <i aria-hidden="true">↗</i></a>
                        <p className="jb-fine">الطلب بيوصل للمحل برسالة واتساب فيها كل حاجة. الدفع في المكان.</p>
                    </>}
            </section>

            <footer className="jb-foot">
                <b>{SHOP_NAME}</b>
                <span>شارع ٢٧ · المهندسين · من ١٠ الصبح لـ ٢ بعد نص الليل</span>
                <p>صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
