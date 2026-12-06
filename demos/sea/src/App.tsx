import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/bhr-hero.jpg';
import fishPhoto from './photos/bhr-fish.jpg';
import shrimpPhoto from './photos/bhr-shrimp.jpg';
import { CASHIER_URL, ORDER_CHANNEL, SHOP_WHATSAPP } from './channel';
import { deliverOrder, OrderPanel, type SendState } from './order';

const SHOP_NAME = 'بحر';

type Item = { id: string; name: string; desc: string; price: number; perKilo?: boolean; photo?: string; group: 'grill' | 'fried' | 'cold' };

const items: Item[] = [
    { id: 'bass', name: 'قاروص', desc: 'بيتشوى على الفحم بقشره. اللي بيسأل «فيها شوك؟» بياخدها من غير قشر.', price: 320, perKilo: true, photo: fishPhoto, group: 'grill' },
    { id: 'shrimp', name: 'جمبري جامبو', desc: 'مشوي بالليمون والزيت. بيخلص قبل ما الطبق التاني يوصل.', price: 480, perKilo: true, photo: shrimpPhoto, group: 'grill' },
    { id: 'calamari', name: 'كاليماري', desc: 'مقرمش من بره وطري من جوه.', price: 240, perKilo: true, group: 'fried' },
    { id: 'bolti', name: 'بلطي', desc: 'محشية رز وشبت، وبتضحك وهي في الطبق.', price: 180, perKilo: true, group: 'grill' },
    { id: 'sardine', name: 'سردين', desc: 'صغير ومملح صح. بيتاكل بالعيش البلدي في ثانية.', price: 160, perKilo: true, group: 'grill' },
    { id: 'ring', name: 'حلقات كاليماري', desc: 'مقلي ومغطى، وبيتبعت مع طرطور.', price: 210, group: 'fried' },
    { id: 'soup', name: 'شوربة سيفود', desc: 'شوربة سمك بالكريمة، بتدفّي وبتخلي القعدة تبدأ صح.', price: 90, group: 'cold' },
    { id: 'salad', name: 'سلطة بحر', desc: 'جمبري وكاليماري على خس وليمون.', price: 150, group: 'cold' },
    { id: 'rice', name: 'رز صيادية', desc: 'رز بالبصل المكرمل، لونه بني وطعمه اللي الناس بتفتكره من البيت.', price: 70, group: 'cold' },
    { id: 'tahina', name: 'طحينة سيفود', desc: 'طحينة بليمون زيادة. بتنزل مع العيش قبل أي حاجة.', price: 45, group: 'cold' },
];

const weights = [
    { id: 'q', label: 'ربع كيلو', short: '¼', factor: 0.25 },
    { id: 'h', label: 'نص كيلو', short: '½', factor: 0.5 },
    { id: 'k', label: 'كيلو', short: '١', factor: 1 },
];

const groups = [
    { id: 'grill', label: 'على الفحم' },
    { id: 'fried', label: 'من المقلاة' },
    { id: 'cold', label: 'بارد وإضافات' },
];

const money = (value: number) => Math.round(value).toLocaleString('en-US');

type Line = { name: string; weight: string; price: number; qty: number };

export function App() {
    const [group, setGroup] = React.useState('grill');
    const [chosen, setChosen] = React.useState<Record<string, string>>({});
    const [lines, setLines] = React.useState<Line[]>([]);
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [slip, setSlip] = React.useState(false);
    const [send, setSend] = React.useState<SendState>({ phase: 'idle' });
    const orderId = React.useRef('');

    const shown = items.filter((item) => item.group === group);
    const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);

    const message = [
        `طلب من ${SHOP_NAME}`,
        `الترابيزة: ${table || 'غير محدد'}`,
        '',
        ...lines.map((line) => `• ${line.name}${line.weight ? ` (${line.weight})` : ''} × ${line.qty} — ${money(line.price * line.qty)} ج.م`),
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
        if (!orderId.current) orderId.current = `sea-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

    const addToSlip = (item: Item) => {
        const weightId = chosen[item.id] ?? (item.perKilo ? 'h' : '');
        const weight = weights.find((row) => row.id === weightId);
        const price = item.perKilo && weight ? Math.round(item.price * weight.factor) : item.price;
        const label = weight ? weight.label : '';
        setLines((current) => {
            const at = current.findIndex((line) => line.name === item.name && line.weight === label);
            if (at >= 0) {
                const next = current.slice();
                next[at] = { ...next[at], qty: next[at].qty + 1 };
                return next;
            }
            return [...current, { name: item.name, weight: label, price, qty: 1 }];
        });
    };

    return <FileCard lang="ar" dir="rtl">
        <div className="bh">
            <header className="bh-board">
                <div className="bh-top">
                    <span className="bh-mark">بحر<span>.</span></span>
                    <span className="bh-today"><i />صيد النهاردة · واصل ٦ الصبح</span>
                </div>
                <h1>بورد الصيد</h1>
                <p className="bh-sub">الأسعار بالكيلو، وانت بتختار الوزن. بنشيل لك السمكة قدام عينك.</p>
                <div className="bh-strip">
                    <div className="bh-strip-art"><img src={fishPhoto} alt="قاروص" /></div>
                    <div className="bh-strip-art"><img src={shrimpPhoto} alt="جمبري" /></div>
                    <div className="bh-strip-art"><img src={heroPhoto} alt="سفرة بحر" /></div>
                </div>
            </header>

            <div className="bh-tabs" role="tablist" aria-label="أقسام">
                {groups.map((row) => (
                    <button key={row.id} type="button" role="tab" aria-selected={group === row.id}
                        className={group === row.id ? 'bh-tab is-on' : 'bh-tab'}
                        onClick={() => setGroup(row.id)}>{row.label}</button>
                ))}
            </div>

            <ul className="bh-rows">
                {shown.map((item, index) => {
                    const weightId = chosen[item.id] ?? (item.perKilo ? 'h' : '');
                    const weight = weights.find((row) => row.id === weightId);
                    const price = item.perKilo && weight ? Math.round(item.price * weight.factor) : item.price;
                    return <li key={item.id} className="bh-row" style={{ animationDelay: `${index * 40}ms` }}>
                        <div className="bh-row-top">
                            <b>{item.name}</b>
                            <span className="bh-price">{money(price)} <small>ج.م</small></span>
                        </div>
                        <p className="bh-desc">{item.desc}</p>
                        <div className="bh-row-foot">
                            {item.perKilo ? (
                                <div className="bh-weights" role="radiogroup" aria-label={`وزن ${item.name}`}>
                                    {weights.map((row) => (
                                        <button key={row.id} type="button" role="radio" aria-checked={weightId === row.id}
                                            className={weightId === row.id ? 'bh-weight is-on' : 'bh-weight'}
                                            onClick={() => setChosen((current) => ({ ...current, [item.id]: row.id }))}>
                                            {row.short}
                                        </button>
                                    ))}
                                    <span className="bh-perkilo">{money(item.price)} / كيلو</span>
                                </div>
                            ) : <span className="bh-perkilo">بالطبق</span>}
                            <button type="button" className="bh-add" onClick={() => addToSlip(item)}>حط في الميزان</button>
                        </div>
                    </li>;
                })}
            </ul>

            {count ? (
                <section className={slip ? 'bh-slip is-open' : 'bh-slip'} aria-label="الميزان">
                    <button type="button" className="bh-slip-head" onClick={() => setSlip((value) => !value)}>
                        <b>الميزان</b>
                        <span>{count} حاجة · {money(total)} ج.م</span>
                        <i aria-hidden="true">{slip ? '▲' : '▼'}</i>
                    </button>
                    {slip ? (
                        <div className="bh-slip-body">
                            <ul>
                                {lines.map((line, index) => (
                                    <li key={index}>
                                        <span>{line.name}{line.weight ? <small> {line.weight}</small> : null} × {line.qty}</span>
                                        <b>{money(line.price * line.qty)}</b>
                                        <button type="button" onClick={() => setLines((current) => current.filter((_, i) => i !== index))} aria-label="شيل">×</button>
                                    </li>
                                ))}
                            </ul>
                            <div className="bh-total"><span>الإجمالي</span><b>{money(total)} ج.م</b></div>
                            <label className="bh-field"><span>رقم الترابيزة</span>
                                <input inputMode="numeric" value={table} placeholder="مثلاً ٢" onChange={(event) => setTable(event.target.value)} />
                            </label>
                            <label className="bh-field"><span>ملاحظات</span>
                                <input value={note} placeholder="من غير شطة؟ زيادة ليمون؟" onChange={(event) => setNote(event.target.value)} />
                            </label>
                            <button type="button" className="bh-send" onClick={sendOrder} disabled={send.phase === 'sending'}>{send.phase === 'sending' ? 'بنبعت…' : 'ابعت الفاتورة للكاشير'}</button>
                            <OrderPanel state={send} waHref={waLink} onRetry={sendOrder} />
                            <p className="bh-hint">{`بيروح للكاشير على طول: ${CASHIER_URL.replace('https://', '')}`}</p>
                        </div>
                    ) : null}
                </section>
            ) : null}

            <footer className="bh-foot">
                <b>{SHOP_NAME}</b>
                <p>كورنيش المعادي · من ١٢ الضهر لـ ١ بعد نص الليل</p>
                <p className="bh-demo">صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
