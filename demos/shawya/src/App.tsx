import React from 'react';
import { FileCard } from '@instinct/files';

import heroPhoto from './photos/gr-hero.jpg';
import koftaPhoto from './photos/gr-kofta.jpg';
import tawookPhoto from './photos/gr-tawook.jpg';
import mixPhoto from './photos/gr-mix.jpg';
import lambPhoto from './photos/gr-lamb.jpg';
import { CASHIER_URL, ORDER_CHANNEL, SHOP_WHATSAPP } from './channel';
import { deliverOrder, OrderPanel, type SendState } from './order';

const SHOP_NAME = 'شويّة';

type Item = { id: string; name: string; desc: string; price: number; unit?: string; photo?: string; num: string; hot?: boolean };

const boards: { id: string; title: string; note: string; items: Item[] }[] = [
    {
        id: 'grill',
        title: 'على الفحم',
        note: 'اللي بيتقلب على النار لحد ما يزعق',
        items: [
            { id: 'kofta', name: 'كفتة مشوية', desc: 'الكفتة بتتقلب على الفحم لحد ما تزعق. إحنا بنسمعها.', price: 120, unit: 'نص كيلو', photo: koftaPhoto, num: '٠١', hot: true },
            { id: 'lamb', name: 'ريش ضاني', desc: 'الريش للناس اللي فاهمة.', price: 260, unit: '٤ قطع', photo: lambPhoto, num: '٠٢' },
            { id: 'mix', name: 'مشكل شويّة', desc: 'كل حاجة على الفحم في طبق واحد.', price: 320, unit: 'يكفي اتنين', photo: mixPhoto, num: '٠٣', hot: true },
            { id: 'pigeon', name: 'حمام محشي', desc: 'محشي رز وكبدة، وواخد راحته.', price: 220, unit: 'واحدة', num: '٠٤' },
            { id: 'sausage', name: 'سجق بلدي', desc: 'حرّاق شوية، بيخليك تفتكر أيام الثانوية.', price: 110, unit: 'طبق', num: '٠٥' },
            { id: 'liver', name: 'كبدة إسكندراني', desc: 'سريعة زي كل حاجة حلوة في البلد دي.', price: 130, unit: 'طبق', num: '٠٦' },
        ],
    },
    {
        id: 'chicken',
        title: 'فراخ',
        note: 'متبلة ليلة كاملة، ومفيش استعجال',
        items: [
            { id: 'tawook', name: 'شيش طاووق', desc: 'فراخ متبلة ليلة كاملة.', price: 140, unit: 'سيخين', photo: tawookPhoto, num: '٠٧', hot: true },
            { id: 'halfchick', name: 'فرخة مشوية', desc: 'نص فرخة، جلدها مقرمش والقصة كلها في الجلد.', price: 150, unit: 'نص فرخة', num: '٠٨' },
        ],
    },
    {
        id: 'side',
        title: 'على الجنب',
        note: 'بتخلص قبل الطلب، وده طبيعي',
        items: [
            { id: 'bread', name: 'عيش بلدي', desc: 'سخن، بيوصل قبل الكلام.', price: 10, unit: 'رغيف', num: '٠٩' },
            { id: 'salad', name: 'سلطة بلدي', desc: 'طماطم وخيار وبقدونس.', price: 35, unit: 'طبق', num: '١٠' },
            { id: 'tahina', name: 'طحينة', desc: 'بتتخلط قدامك.', price: 25, unit: 'طبق', num: '١١' },
            { id: 'fries', name: 'بطاطس مقلية', desc: 'مقرمشة، وبتخلص قبل ما الطلب يخلص.', price: 45, unit: 'طبق', num: '١٢' },
        ],
    },
];

const all = boards.flatMap((board) => board.items);
const money = (value: number) => value.toLocaleString('en-US');

type Line = { name: string; price: number; qty: number };

export function App() {
    const [cart, setCart] = React.useState<Record<string, number>>({});
    const [table, setTable] = React.useState('');
    const [note, setNote] = React.useState('');
    const [receipt, setReceipt] = React.useState(false);
    const [send, setSend] = React.useState<SendState>({ phase: 'idle' });
    const orderId = React.useRef('');

    const lines: Line[] = all.filter((item) => cart[item.id]).map((item) => ({ name: item.name, price: item.price, qty: cart[item.id] }));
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

    /* مفيش "تم" غير لما نتأكد. الكود القديم كان بيفتح واتساب ويعلّم
       "اتبعت" قبل ما يعرف إذا كان الطلب وصل، فكان ممكن يضيع في صمت.
       دلوقتي: بنبعت، وبنقرا القناة تاني نتأكد إن الطلب محفوظ فيها، وبعدها
       بس بنقول للعميل إنه وصل. لو فشل، السلة بتفضل زي ما هي والزرار
       بيبقى فيه "جرّب تاني" + واتساب المحل. */
    const sendOrder = async () => {
        if (send.phase === 'sending') return;
        /* نفس الـ id لو العميل جرّب تاني، عشان الكاشير مايعرضش الطلب مرتين. */
        if (!orderId.current) orderId.current = `shawya-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

    const bump = (id: string, delta: number) => {
        setCart((current) => {
            const next = { ...current };
            const value = (next[id] ?? 0) + delta;
            if (value <= 0) delete next[id];
            else next[id] = value;
            return next;
        });
    };

    return <FileCard lang="ar" dir="rtl">
        <div className="sp">
            <header className="sp-poster">
                <img className="sp-poster-img" src={heroPhoto} alt="مشويات على الفحم" />
                <div className="sp-poster-veil" />
                <div className="sp-poster-top">
                    <span>فحم بلدي · من ٢٠١٤</span>
                    <span className="sp-live"><i />مفتوح لحد ٢</span>
                </div>
                <div className="sp-poster-type">
                    <span className="sp-word">شويّة</span>
                    <span className="sp-side">مشويات على الفحم · المعادي</span>
                </div>
                <div className="sp-poster-foot">
                    <p>لحمة على الفحم، ومفيش كلام كتير. اطلب من ترابيزتك والطلب يوصلك وانت قاعد.</p>
                </div>
            </header>

            {boards.map((board) => (
                <section className="sp-board" key={board.id} aria-label={board.title}>
                    <div className="sp-board-head">
                        <h2>{board.title}</h2>
                        <p>{board.note}</p>
                    </div>
                    <ul className="sp-board-list">
                        {board.items.map((item) => {
                            const qty = cart[item.id] ?? 0;
                            return <li key={item.id} className={qty ? 'sp-line is-on' : 'sp-line'}>
                                <span className="sp-num" aria-hidden="true">{item.num}</span>
                                <div className="sp-line-body">
                                    <div className="sp-line-top">
                                        <b>{item.name}</b>
                                        {item.hot ? <i className="sp-hot">الأكثر طلبًا</i> : null}
                                    </div>
                                    <p>{item.desc}</p>
                                    <span className="sp-unit">{item.unit}</span>
                                </div>
                                <div className="sp-line-end">
                                    <b>{money(item.price)} <small>ج.م</small></b>
                                    {qty ? (
                                        <div className="sp-stepper">
                                            <button type="button" onClick={() => bump(item.id, -1)} aria-label={`أقل ${item.name}`}>−</button>
                                            <span>{qty}</span>
                                            <button type="button" onClick={() => bump(item.id, 1)} aria-label={`أكتر ${item.name}`}>+</button>
                                        </div>
                                    ) : (
                                        <button type="button" className="sp-add" onClick={() => bump(item.id, 1)} aria-label={`ضيف ${item.name}`}>+</button>
                                    )}
                                </div>
                            </li>;
                        })}
                    </ul>
                </section>
            ))}

            {count ? (
                <section className={receipt ? 'sp-receipt is-open' : 'sp-receipt'} aria-label="الفاتورة">
                    <button type="button" className="sp-receipt-head" onClick={() => setReceipt((value) => !value)}>
                        <b>فاتورة</b>
                        <span>{count} صنف · {money(total)} ج.م</span>
                        <i aria-hidden="true">{receipt ? '▲' : '▼'}</i>
                    </button>
                    {receipt ? (
                        <div className="sp-receipt-body">
                            <ul>
                                {lines.map((line, index) => (
                                    <li key={index}><span>{line.name} × {line.qty}</span><b>{money(line.price * line.qty)}</b></li>
                                ))}
                            </ul>
                            <div className="sp-total"><span>الإجمالي</span><b>{money(total)} ج.م</b></div>
                            <label className="sp-field"><span>رقم الترابيزة</span>
                                <input inputMode="numeric" value={table} placeholder="مثلاً ٨" onChange={(event) => setTable(event.target.value)} />
                            </label>
                            <label className="sp-field"><span>ملاحظات</span>
                                <input value={note} placeholder="مستوي إيه؟ شطة؟" onChange={(event) => setNote(event.target.value)} />
                            </label>
                            <button type="button" className="sp-send" onClick={sendOrder} disabled={send.phase === 'sending'}>{send.phase === 'sending' ? 'بنبعت…' : 'ابعت الفاتورة للكاشير'}</button>
                            <OrderPanel state={send} waHref={waLink} onRetry={sendOrder} />
                            <p className="sp-hint">{`بيروح للكاشير على طول: ${CASHIER_URL.replace('https://', '')}`}</p>
                        </div>
                    ) : null}
                </section>
            ) : null}

            <footer className="sp-foot">
                <b>{SHOP_NAME}</b>
                <p>شارع ٩ · المعادي · من ٢ الضهر لـ ٢ بعد نص الليل</p>
                <p className="sp-demo">صفحة تجريبية للعرض · الأسعار والأصناف للتوضيح فقط</p>
            </footer>
        </div>
    </FileCard>;
}
