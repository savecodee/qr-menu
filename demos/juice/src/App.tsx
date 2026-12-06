import React from 'react';
import { FileCard } from '@instinct/files';

import mangoPhoto from './photos/js-mango.jpg';
import berryPhoto from './photos/js-berry.jpg';
import { CASHIER_URL, ORDER_CHANNEL, SHOP_WHATSAPP } from './channel';
import { deliverOrder, OrderPanel, type SendState } from './order';

const SHOP_NAME = 'شربات';

type Item = { id: string; name: string; desc: string; price: number; unit: string; photo?: string; emoji: string; group: 'juice' | 'smoothie' | 'hot' };

const items: Item[] = [
    { id: 'mango', name: 'مانجو', desc: 'مانجو عويس، تتقل في إيدك. بنعصرها قدامك ومش بنسألها رأيها.', price: 45, unit: 'كوباية كبيرة', photo: mangoPhoto, emoji: '🥭', group: 'smoothie' },
    { id: 'berry', name: 'فراولة باللبن', desc: 'فراولة بلدي ولبن ساقع. طعم الطفولة بس من غير مذاكرة.', price: 50, unit: 'كوباية كبيرة', photo: berryPhoto, emoji: '🍓', group: 'smoothie' },
    { id: 'orange', name: 'برتقال', desc: 'برتقال بلدي، بيتعصر وما بيتحلاش.', price: 35, unit: 'كوباية', emoji: '🍊', group: 'juice' },
    { id: 'lemon', name: 'ليمون بالنعناع', desc: 'ساقع بيصحّي. لو نايم من الصبح، ده المنبّه اللي مش هيقفلك.', price: 30, unit: 'كوباية', emoji: '🍋', group: 'juice' },
    { id: 'guava', name: 'جوافة', desc: 'جوافة بيضا بتلزق في الحلق، وده أحلى حاجة فيها.', price: 40, unit: 'كوباية', emoji: '🍐', group: 'juice' },
    { id: 'sugarcane', name: 'قصب', desc: 'قصب ساقع من الماكينة. صوت العصر لوحده بيروّق اليوم.', price: 25, unit: 'كوباية', emoji: '🎋', group: 'juice' },
    { id: 'cocktail', name: 'كوكتيل شربات', desc: 'خمس فواكه فوق بعض، وكل واحدة بتزق التانية عشان تطلع.', price: 55, unit: 'كوباية كبيرة', emoji: '🥤', group: 'smoothie' },
    { id: 'avocado', name: 'أفوكادو بالعسل', desc: 'تقيل ومخمخ. للناس اللي بتفطر الساعة ٣ العصر.', price: 65, unit: 'كوباية كبيرة', emoji: '🥑', group: 'smoothie' },
    { id: 'date', name: 'تمر باللبن', desc: 'تمر رمضان في أي يوم من السنة.', price: 40, unit: 'كوباية', emoji: '🌴', group: 'smoothie' },
    { id: 'carrot', name: 'جزر بالبرتقال', desc: 'بتشربه وانت حاسس إنك بتعمل حاجة مفيدة. وده كفاية.', price: 35, unit: 'كوباية', emoji: '🥕', group: 'juice' },
    { id: 'watermelon', name: 'بطيخ', desc: 'موسم بس. لو خلص، متزعلش، تعالى السنة الجاية.', price: 30, unit: 'كوباية', emoji: '🍉', group: 'juice' },
    { id: 'tea', name: 'كركديه ساقع', desc: 'أحمر، وبيصبغ لسانك.', price: 25, unit: 'كوباية', emoji: '🌺', group: 'hot' },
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

const groups = [
    { id: 'all', label: 'الكل' },
    { id: 'juice', label: 'عصاير' },
    { id: 'smoothie', label: 'سموذي' },
    { id: 'hot', label: 'ساقع' },
];

const money = (value: number) => value.toLocaleString('en-US');

type Line = { id: string; name: string; price: number; qty: number; size: string; extras: string[] };

export function App() {
    const [query, setQuery] = React.useState('');
    const [group, setGroup] = React.useState('all');
    const [open, setOpen] = React.useState<string>('');
    const [size, setSize] = React.useState('m');
    const [picked, setPicked] = React.useState<string[]>(['ice']);
    const [qty, setQty] = React.useState(1);
    const [lines, setLines] = React.useState<Line[]>([]);
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [stage, setStage] = React.useState<'browse' | 'order'>('browse');
    const [send, setSend] = React.useState<SendState>({ phase: 'idle' });
    const orderId = React.useRef('');

    const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);

    const message = [
        `طلب من ${SHOP_NAME}`,
        `الترابيزة: ${table || 'غير محدد'}`,
        '',
        ...lines.map((line) => `• ${line.name} (${line.size}) × ${line.qty} — ${money(line.price * line.qty)} ج.م`),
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
        if (!orderId.current) orderId.current = `juice-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

    const sizeAdd = sizes.find((row) => row.id === size)?.add ?? 0;
    const extrasPrice = picked.reduce((sum, id) => sum + (extras.find((row) => row.id === id)?.price ?? 0), 0);
    const shown = items.filter((item) => {
        const inGroup = group === 'all' || item.group === group;
        const q = query.trim();
        const hit = !q || item.name.includes(q) || item.desc.includes(q);
        return inGroup && hit;
    });
    const active = items.find((item) => item.id === open);

    const startItem = (id: string) => {
        setOpen(id);
        setSize('m');
        setPicked(['ice']);
        setQty(1);
        setStage('browse');
    };

    const confirmItem = () => {
        if (!active) return;
        const sizeLabel = sizes.find((row) => row.id === size)?.label ?? 'وسط';
        const unitPrice = active.price + sizeAdd + extrasPrice;
        setLines((current) => {
            const key = `${active.id}-${size}-${picked.slice().sort().join('+')}`;
            const found = current.findIndex((line) => `${line.id}-${line.size}-${line.extras.slice().sort().join('+')}` === key);
            if (found >= 0) {
                const next = current.slice();
                next[found] = { ...next[found], qty: next[found].qty + qty };
                return next;
            }
            return [...current, { id: active.id, name: active.name, price: unitPrice, qty, size: sizeLabel, extras: picked.slice() }];
        });
        setOpen('');
    };

    return <FileCard lang="ar" dir="rtl">
        <div className="jq">
            <header className="jq-bar">
                <div className="jq-brand">شربات<span>.</span></div>
                <span className="jq-open"><i />بنعصر لحد ٢ بالليل</span>
            </header>

            <div className="jq-search">
                <span aria-hidden="true">⌕</span>
                <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="دوّر على عصيرك… مانجو، ليمون، قصب"
                    aria-label="ابحث في المنيو"
                />
                {query ? <button type="button" onClick={() => setQuery('')} aria-label="امسح">×</button> : null}
            </div>

            <div className="jq-chips" role="tablist" aria-label="أقسام">
                {groups.map((row) => (
                    <button key={row.id} type="button" role="tab" aria-selected={group === row.id}
                        className={group === row.id ? 'jq-chip is-on' : 'jq-chip'}
                        onClick={() => setGroup(row.id)}>{row.label}</button>
                ))}
            </div>

            {active ? (
                <section className="jq-sheet" aria-label={active.name}>
                    <div className="jq-sheet-head">
                        <div className="jq-sheet-art">
                            {active.photo ? <img src={active.photo} alt={active.name} /> : <span>{active.emoji}</span>}
                        </div>
                        <div>
                            <h2>{active.name}</h2>
                            <p>{active.desc}</p>
                        </div>
                        <button type="button" className="jq-x" onClick={() => setOpen('')} aria-label="اقفل">×</button>
                    </div>

                    <div className="jq-sizes" role="radiogroup" aria-label="الحجم">
                        {sizes.map((row) => (
                            <button key={row.id} type="button" role="radio" aria-checked={size === row.id}
                                className={size === row.id ? 'jq-size is-on' : 'jq-size'}
                                onClick={() => setSize(row.id)}>
                                {row.label}{row.add ? <small>+{row.add}</small> : null}
                            </button>
                        ))}
                    </div>

                    <div className="jq-extras">
                        {extras.map((row) => {
                            const on = picked.includes(row.id);
                            return <button key={row.id} type="button"
                                className={on ? 'jq-extra is-on' : 'jq-extra'}
                                onClick={() => setPicked((current) => on ? current.filter((id) => id !== row.id) : [...current, row.id])}>
                                {row.name}{row.price ? <small>+{row.price}</small> : null}
                            </button>;
                        })}
                    </div>

                    <div className="jq-qty">
                        <span>الكمية</span>
                        <div>
                            <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="أقل">−</button>
                            <b>{qty}</b>
                            <button type="button" onClick={() => setQty((value) => value + 1)} aria-label="أكتر">+</button>
                        </div>
                    </div>

                    <button type="button" className="jq-add" onClick={confirmItem}>
                        ضيف للسلة · {money((active.price + sizeAdd + extrasPrice) * qty)} ج.م
                    </button>
                </section>
            ) : null}

            {stage === 'order' ? (
                <section className="jq-order" aria-label="مراجعة الطلب">
                    <div className="jq-order-head">
                        <h2>الطلب</h2>
                        <button type="button" className="jq-x" onClick={() => setStage('browse')} aria-label="اقفل">×</button>
                    </div>
                    <ul className="jq-lines">
                        {lines.map((line, index) => (
                            <li key={index}>
                                <span>{line.name} <small>{line.size}</small> × {line.qty}</span>
                                <b>{money(line.price * line.qty)}</b>
                                <button type="button" onClick={() => setLines((current) => current.filter((_, i) => i !== index))} aria-label="شيل">×</button>
                            </li>
                        ))}
                    </ul>
                    <div className="jq-total"><span>الإجمالي</span><b>{money(total)} ج.م</b></div>
                    <label className="jq-field"><span>رقم الترابيزة</span>
                        <input inputMode="numeric" value={table} placeholder="مثلاً ٤" onChange={(event) => setTable(event.target.value)} />
                    </label>
                    <label className="jq-field"><span>ملاحظات</span>
                        <input value={note} placeholder="سكر زيادة؟ تلج أقل؟" onChange={(event) => setNote(event.target.value)} />
                    </label>
                    <button type="button" className="jq-send" onClick={sendOrder} disabled={send.phase === 'sending'}>{send.phase === 'sending' ? 'بنبعت…' : 'ابعت الطلب للكاشير'}</button>
                    <OrderPanel state={send} waHref={waLink} onRetry={sendOrder} />
                    <p className="jq-hint">{`بيروح للكاشير على طول: ${CASHIER_URL.replace('https://', '')}`}</p>
                </section>
            ) : null}

            <p className="jq-count">{query ? `${shown.length} نتيجة لـ «${query}»` : `${shown.length} صنف`}</p>

            <ul className="jq-list">
                {shown.map((item, index) => (
                    <li key={item.id} className="jq-row" style={{ animationDelay: `${index * 35}ms` }}>
                        <button type="button" className="jq-row-main" onClick={() => startItem(item.id)}>
                            <span className="jq-emoji" aria-hidden="true">{item.emoji}</span>
                            <span className="jq-row-text">
                                <b>{item.name}</b>
                                <small>{item.unit}</small>
                            </span>
                            <span className="jq-price">{money(item.price)} <small>ج.م</small></span>
                        </button>
                        <button type="button" className="jq-plus" onClick={() => startItem(item.id)} aria-label={`اختار ${item.name}`}>+</button>
                    </li>
                ))}
                {shown.length === 0 ? <li className="jq-empty">مفيش حاجة بالاسم ده. جرّب «مانجو» أو «قصب».</li> : null}
            </ul>

            {count && stage === 'browse' ? (
                <div className="jq-cartbar">
                    <span>{count} كوباية · {money(total)} ج.م</span>
                    <button type="button" onClick={() => { setSend({ phase: 'idle' }); orderId.current = ''; setStage('order'); }}>راجع الطلب</button>
                </div>
            ) : null}

            <footer className="jq-foot">
                <b>{SHOP_NAME}</b>
                <p>شارع شهاب · المهندسين · من ١٠ الصبح لـ ٢ بعد نص الليل</p>
                <p className="jq-demo">صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
