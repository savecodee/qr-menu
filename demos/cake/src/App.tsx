import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/ck-hero.jpg';
import pistachioPhoto from './photos/ck-pistachio.jpg';
import tartPhoto from './photos/ck-tart.jpg';
import { CASHIER_URL, ORDER_CHANNEL, SHOP_WHATSAPP } from './channel';
import { deliverOrder, OrderPanel, type SendState } from './order';

const SHOP_NAME = 'سكر زيادة';

type Item = { id: string; name: string; desc: string; price: number; unit: string; photo?: string; glyph: string; group: 'cake' | 'tart' | 'box' };

const items: Item[] = [
    { id: 'pistachio', name: 'تورتة فستق', desc: 'تلات طبقات كريمة فستق، بتخلص قبل ما القعدة تخلص.', price: 95, unit: 'قطعة', photo: pistachioPhoto, glyph: '✦', group: 'cake' },
    { id: 'tart', name: 'تارت شوكولاتة', desc: 'شوكولاتة دارك وملح بحري. طعم محترم، ومحدش هيشاركك.', price: 85, unit: 'قطعة', photo: tartPhoto, glyph: '✦', group: 'tart' },
    { id: 'eclair', name: 'إكلير كراميل', desc: 'طويل وناعم، وبيقع من إيدك لو مسكته بثقة زيادة.', price: 45, unit: 'قطعة', glyph: '❋', group: 'tart' },
    { id: 'cheese', name: 'تشيز كيك لوتس', desc: 'القطعة اللي الناس بتطلبها وهي بتقول «أنا مش هاخد حاجة».', price: 90, unit: 'قطعة', glyph: '❋', group: 'cake' },
    { id: 'brownie', name: 'براوني سخن', desc: 'بيقدم سخن مع أيس كريم فانيليا.', price: 75, unit: 'قطعة', glyph: '✦', group: 'cake' },
    { id: 'kunafa', name: 'كنافة بالقشطة', desc: 'بنتقدم كل يوم من ٤ العصر. اللي ييجي بدري بيلحق.', price: 80, unit: 'طبق', glyph: '❋', group: 'cake' },
    { id: 'basbousa', name: 'بسبوسة بلدي', desc: 'بتاعة تيتة، بس إحنا بنحط عليها لوز عشان نبان محترمين.', price: 40, unit: 'قطعة', glyph: '✦', group: 'tart' },
    { id: 'cake-half', name: 'نص كيلو تورتة', desc: 'تختار النوع وإحنا بنزينها. تكفي ٤ ولاد شقيين.', price: 340, unit: 'نص كيلو', glyph: '✧', group: 'box' },
    { id: 'cake-full', name: 'كيلو تورتة كامل', desc: 'لأعياد الميلاد والمناسبات اللي فيها كلام كتير وصور.', price: 640, unit: 'كيلو', glyph: '✧', group: 'box' },
    { id: 'box6', name: 'بوكس ٦ قطع', desc: 'بنختارهم لك على مزاج الشيف. ثقة في الله.', price: 260, unit: 'بوكس', glyph: '✧', group: 'box' },
];

const portions = [
    { id: 'one', label: 'قطعة واحدة', mult: 1 },
    { id: 'six', label: 'بوكس ٦', mult: 5.6 },
    { id: 'twelve', label: 'بوكس ١٢', mult: 10.8 },
];

const groups = [
    { id: 'all', label: 'الكل' },
    { id: 'cake', label: 'تورت' },
    { id: 'tart', label: 'تارت وإكلير' },
    { id: 'box', label: 'بوكسات ومناسبات' },
];

const money = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 0 });

type Line = { name: string; portion: string; price: number; qty: number };

export function App() {
    const [group, setGroup] = React.useState('all');
    const [open, setOpen] = React.useState('');
    const [portion, setPortion] = React.useState('one');
    const [qty, setQty] = React.useState(1);
    const [lines, setLines] = React.useState<Line[]>([]);
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [boxOpen, setBoxOpen] = React.useState(false);
    const [send, setSend] = React.useState<SendState>({ phase: 'idle' });
    const orderId = React.useRef('');

    const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    const shown = items.filter((item) => group === 'all' || item.group === group);
    const active = items.find((item) => item.id === open);
    const mult = portions.find((row) => row.id === portion)?.mult ?? 1;
    const portionLabel = portions.find((row) => row.id === portion)?.label ?? 'قطعة واحدة';

    const message = [
        `طلب من ${SHOP_NAME}`,
        `الترابيزة: ${table || 'غير محدد'}`,
        '',
        ...lines.map((line) => `• ${line.name} (${line.portion}) × ${line.qty} — ${money(line.price * line.qty)} ج.م`),
        '',
        `الإجمالي: ${money(total)} ج.م`,
        note.trim() ? `ملاحظات: ${note.trim()}` : '',
    ].filter(Boolean).join('\n');
    const waLink = `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(message)}`;

    /* مفيش "تم" غير لما نتأكد. الكود القديم كان بيفتح واتساب ويعلّم
       "اتبعت" قبل ما يعرف إذا كان الطلب وصل، فكان ممكن يضيع في صمت.
       دلوقتي: بنبعت، وبنقرا القناة تاني نتأكد إن الطلب محفوظ فيها، وبعدها
       بس بنقول للعميل إنه وصل. لو فشل، السلة بتفضل زي ما هي والزرار
       بيبقى فيه "جرّب تاني" + واتساب المحل. */
    const sendOrder = async () => {
        if (send.phase === 'sending') return;
        /* نفس الـ id لو العميل جرّب تاني، عشان الكاشير مايعرضش الطلب مرتين. */
        if (!orderId.current) orderId.current = `cake-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setSend({ phase: 'sending' });
        const result = await deliverOrder(ORDER_CHANNEL, {
            id: orderId.current,
            table: table || 'غير محدد',
            note: note.trim(),
            lines: lines.map((line) => ({ name: line.name, qty: line.qty, price: line.price })),
            total,
            at: Date.now(),
        });
        setSend(result.ok ? { phase: 'ok', id: result.id } : { phase: 'fail', reason: result.reason, status: result.status });
    };

    /* لو العميل عدّل السلة أو الترابيزة، الحالة القديمة مالهاش لازمة. */
    const cartKey = `${table}|${note}|${lines.map((line) => `${line.name}×${line.qty}`).join('|')}`;
    React.useEffect(() => {
        if (send.phase === 'ok' || send.phase === 'fail') {
            orderId.current = '';
            setSend({ phase: 'idle' });
        }
    }, [cartKey]);

    const start = (id: string) => {
        setOpen(id);
        setPortion('one');
        setQty(1);
        setBoxOpen(false);
    };

    const confirm = () => {
        if (!active) return;
        const price = Math.round(active.price * mult);
        setLines((current) => {
            const at = current.findIndex((line) => line.name === active.name && line.portion === portionLabel);
            if (at >= 0) {
                const next = current.slice();
                next[at] = { ...next[at], qty: next[at].qty + qty };
                return next;
            }
            return [...current, { name: active.name, portion: portionLabel, price, qty }];
        });
        setOpen('');
    };

    return <FileCard lang="ar" dir="rtl">
        <div className="sk">
            <header className="sk-mast">
                <p className="sk-date">مخبوز النهاردة · الزمالك · من ٢٠١٩</p>
                <h1>سكر زيادة</h1>
                <div className="sk-rule" aria-hidden="true"><span /></div>
                <p className="sk-line">حلويات بالحبة، وكريمة بالراحة. اختار من الفترينة، وإحنا نجهز العلبة.</p>
            </header>

            <div className="sk-tabs" role="tablist" aria-label="أقسام">
                {groups.map((row) => (
                    <button key={row.id} type="button" role="tab" aria-selected={group === row.id}
                        className={group === row.id ? 'sk-tab is-on' : 'sk-tab'}
                        onClick={() => setGroup(row.id)}>{row.label}</button>
                ))}
            </div>

            {active ? (
                <section className="sk-item" aria-label={active.name}>
                    <div className="sk-item-art">
                        {active.photo ? <img src={active.photo} alt={active.name} /> : <span>{active.glyph}</span>}
                    </div>
                    <div className="sk-item-body">
                        <div className="sk-item-top">
                            <h2>{active.name}</h2>
                            <button type="button" className="sk-x" onClick={() => setOpen('')} aria-label="اقفل">×</button>
                        </div>
                        <p className="sk-item-desc">{active.desc}</p>
                        <div className="sk-portions" role="radiogroup" aria-label="الحجم">
                            {portions.map((row) => (
                                <button key={row.id} type="button" role="radio" aria-checked={portion === row.id}
                                    className={portion === row.id ? 'sk-portion is-on' : 'sk-portion'}
                                    onClick={() => setPortion(row.id)}>
                                    <b>{row.label}</b>
                                    <small>{money(Math.round(active.price * row.mult))} ج.م</small>
                                </button>
                            ))}
                        </div>
                        <div className="sk-qty">
                            <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="أقل">−</button>
                            <b>{qty}</b>
                            <button type="button" onClick={() => setQty((value) => value + 1)} aria-label="أكتر">+</button>
                            <button type="button" className="sk-add" onClick={confirm}>
                                حطها في العلبة · {money(Math.round(active.price * mult) * qty)} ج.م
                            </button>
                        </div>
                    </div>
                </section>
            ) : null}

            <section className="sk-gallery" aria-label="الفترينة">
                {shown.map((item, index) => (
                    <button key={item.id} type="button" className={item.photo ? 'sk-tile has-photo' : 'sk-tile'}
                        style={{ animationDelay: `${index * 45}ms` }} onClick={() => start(item.id)}>
                        <div className="sk-tile-art">
                            {item.photo ? <img src={item.photo} alt={item.name} loading="lazy" /> : <span aria-hidden="true">{item.glyph}</span>}
                        </div>
                        <div className="sk-tile-body">
                            <h3>{item.name}</h3>
                            <p>{item.unit}</p>
                            <b>{money(item.price)} <small>ج.م</small></b>
                        </div>
                    </button>
                ))}
            </section>

            {count ? (
                <section className={boxOpen ? 'sk-box is-open' : 'sk-box'} aria-label="العلبة">
                    <button type="button" className="sk-box-head" onClick={() => setBoxOpen((value) => !value)}>
                        <span className="sk-ribbon" aria-hidden="true">🎀</span>
                        <b>العلبة</b>
                        <span>{count} حاجة · {money(total)} ج.م</span>
                        <i aria-hidden="true">{boxOpen ? '▲' : '▼'}</i>
                    </button>
                    {boxOpen ? (
                        <div className="sk-box-body">
                            <ul>
                                {lines.map((line, index) => (
                                    <li key={index}>
                                        <span>{line.name} <small>{line.portion}</small> × {line.qty}</span>
                                        <b>{money(line.price * line.qty)}</b>
                                        <button type="button" onClick={() => setLines((current) => current.filter((_, i) => i !== index))} aria-label="شيل">×</button>
                                    </li>
                                ))}
                            </ul>
                            <div className="sk-box-total"><span>الإجمالي</span><b>{money(total)} ج.م</b></div>
                            <label className="sk-field"><span>رقم الترابيزة</span>
                                <input inputMode="numeric" value={table} placeholder="مثلاً ١٢" onChange={(event) => setTable(event.target.value)} />
                            </label>
                            <label className="sk-field"><span>حاجة تحب تكتبها على التورتة؟</span>
                                <input value={note} placeholder="اكتب اللي تحبه" onChange={(event) => setNote(event.target.value)} />
                            </label>
                            <button type="button" className="sk-send" onClick={sendOrder} disabled={send.phase === 'sending'}>{send.phase === 'sending' ? 'بنبعت…' : 'اقفل العلبة وابعت للكاشير'}</button>
                            <OrderPanel state={send} waHref={waLink} onRetry={sendOrder} />
                            <p className="sk-hint">{`بيروح للكاشير على طول: ${CASHIER_URL.replace('https://', '')}`}</p>
                        </div>
                    ) : null}
                </section>
            ) : null}

            <footer className="sk-foot">
                <div className="sk-foot-art" aria-hidden="true">
                    <img src={heroPhoto} alt="" />
                </div>
                <b>{SHOP_NAME}</b>
                <p>١ شارع البرازيل · الزمالك · من ٩ الصبح لـ ١٢ بالليل</p>
                <p className="sk-demo">صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
