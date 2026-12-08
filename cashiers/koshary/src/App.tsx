import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileCard } from '@instinct/files';
import { ORDER_CHANNEL } from './channel';
import { startFeed, type FeedStatus } from './feed';

const TOPIC = ORDER_CHANNEL;
const SHOP = 'كشري الحاج سيد';
/* الطلبات اللي على الشاشة بتتخزن في المتصفح، عشان الـ reload مايضيّعش
   الشاشة: اللي اتقبل يفضل مقبول، والعدادات والخزنة مايبدأوش من الصفر. */
const ORDERS_KEY = `qrmenu-orders-${TOPIC}`;
/* الطلبات اللي الكاشير مسحها، بالـ id. ntfy بيحفظ الرسائل ١٢ ساعة، فالقناة
   بترجّع نفس الطلب كل ما الشاشة تتفتح — اللي في اللستة دي مابيتعرضش تاني. */
const CLEARED_KEY = `qrmenu-cleared-${TOPIC}`;
const KEEP_ORDERS = 100;
const KEEP_CLEARED = 400;

type Line = { name: string; qty: number; price: number };
type Order = {
    id: string;
    table: string;
    note: string;
    lines: Line[];
    total: number;
    at: number;
    state: 'new' | 'ok' | 'no';
};

const money = (n: number) => n.toLocaleString('en-US');

const STATUS: Record<FeedStatus, string> = {
    on: 'متصل',
    wait: 'بيحاول يتصل',
    busy: 'السيرفر مزنوق — بنهدي',
    paused: 'موقوف مؤقتًا',
};

/* التخزين المحلي ممكن يكون مقفول في المتصفح — ساعتها الشاشة بتشتغل عادي،
   بس من غير ما تفتكر حاجة بعد الـ reload. */
const readList = (key: string): any[] => {
    try {
        const raw = window.localStorage.getItem(key);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
};

const writeList = (key: string, value: unknown) => {
    try {
        window.localStorage.setItem(key, JSON.stringify(value));
    } catch { /* مش مشكلة */ }
};

const asOrder = (value: any): Order | null => {
    if (!value || typeof value.id !== 'string' || !Array.isArray(value.lines)) return null;
    return {
        id: value.id,
        table: String(value.table || '—'),
        note: String(value.note || ''),
        lines: value.lines,
        total: Number(value.total) || 0,
        at: Number(value.at) || Date.now(),
        state: value.state === 'ok' || value.state === 'no' ? value.state : 'new',
    };
};

const loadOrders = (): Order[] =>
    readList(ORDERS_KEY).map(asOrder).filter((order): order is Order => order !== null);

const loadCleared = (): string[] =>
    readList(CLEARED_KEY).filter((id) => typeof id === 'string');

const initialOrders = loadOrders();

const barStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
    background: '#1a1614',
    border: '1px solid #332b27',
    borderRadius: 14,
    padding: '10px 12px',
};

const btnStyle: React.CSSProperties = {
    border: '1px solid #3a2f28',
    background: '#241f1c',
    color: '#f7efe6',
    borderRadius: 10,
    padding: '8px 14px',
    fontFamily: 'inherit',
    fontSize: 13,
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
};

const btnDangerStyle: React.CSSProperties = {
    ...btnStyle,
    background: '#7a2b22',
    borderColor: '#7a2b22',
    color: '#ffeae6',
};

const barTextStyle: React.CSSProperties = { fontSize: 12.5, color: '#a99c92', lineHeight: 1.6 };

export function App() {
    const [orders, setOrders] = useState<Order[]>(initialOrders);
    const [flash, setFlash] = useState('');
    const [status, setStatus] = useState<FeedStatus>('wait');
    const [confirming, setConfirming] = useState(false);
    const [undo, setUndo] = useState<Order[] | null>(null);
    const cleared = useRef<Set<string>>(new Set(loadCleared()));
    const known = useRef<Set<string>>(new Set(initialOrders.map((order) => order.id)));

    /* أي تغيير في الشاشة بيتحفظ على طول. */
    useEffect(() => {
        writeList(ORDERS_KEY, orders.slice(0, KEEP_ORDERS));
    }, [orders]);

    useEffect(() => {
        const stop = startFeed({
            topic: TOPIC,
            onStatus: (next) => setStatus(next),
            onMessage: (data) => {
                const id = String(data.id);
                /* اللي اتمسح مابيرجعش، واللي على الشاشة مابيتكررش. */
                if (cleared.current.has(id) || known.current.has(id)) return;
                known.current.add(id);

                const order: Order = {
                    id,
                    table: String(data.table || '—'),
                    note: String(data.note || ''),
                    lines: Array.isArray(data.lines) ? data.lines : [],
                    total: Number(data.total) || 0,
                    at: Number(data.at) || Date.now(),
                    state: 'new',
                };
                setOrders((current) => [order, ...current].slice(0, KEEP_ORDERS));
                setFlash(order.id);
                window.setTimeout(() => setFlash(''), 900);
            },
        });
        return stop;
    }, []);

    const setState = (id: string, state: Order['state']) =>
        setOrders((current) => current.map((order) => (order.id === id ? { ...order, state } : order)));

    const clearAll = () => {
        const removed = orders;
        setConfirming(false);
        if (removed.length === 0) return;
        removed.forEach((order) => cleared.current.add(order.id));
        writeList(CLEARED_KEY, Array.from(cleared.current).slice(-KEEP_CLEARED));
        setOrders([]);
        setUndo(removed);
        window.setTimeout(() => {
            setUndo((current) => (current === removed ? null : current));
        }, 20000);
    };

    const undoClear = () => {
        const back = undo;
        if (!back) return;
        back.forEach((order) => cleared.current.delete(order.id));
        writeList(CLEARED_KEY, Array.from(cleared.current));
        setOrders(back);
        setUndo(null);
    };

    const box = useMemo(() => {
        const ok = orders.filter((order) => order.state === 'ok');
        return {
            newCount: orders.filter((order) => order.state === 'new').length,
            okCount: ok.length,
            noCount: orders.filter((order) => order.state === 'no').length,
            cash: ok.reduce((sum, order) => sum + order.total, 0),
        };
    }, [orders]);

    const liveClass = status === 'on' ? 'cs-live' : status === 'paused' ? 'cs-live is-paused' : status === 'busy' ? 'cs-live is-busy' : 'cs-live is-wait';

    return <FileCard lang="ar" dir="rtl">
        <div className="cs">
            <header className="cs-top">
                <div>
                    <p className="cs-kicker">كاشير {SHOP}</p>
                    <h1>الطلبات اللي جاية</h1>
                </div>
                <span className={liveClass}>
                    <i />{STATUS[status]}
                </span>
            </header>

            <section className="cs-box" aria-label="الخزنة">
                <div className="cs-money">
                    <span>الخزنة النهاردة</span>
                    <b>{money(box.cash)} <small>ج.م</small></b>
                </div>
                <div className="cs-counters">
                    <div className="cs-count is-new"><span>جديد</span><b key={box.newCount}>{box.newCount}</b></div>
                    <div className="cs-count is-ok"><span>اتقبل</span><b key={`ok${box.okCount}`}>{box.okCount}</b></div>
                    <div className="cs-count is-no"><span>اترفض</span><b key={`no${box.noCount}`}>{box.noCount}</b></div>
                </div>
            </section>

            {orders.length > 0 ? (
                <div style={barStyle}>
                    {confirming ? (
                        <>
                            <span style={barTextStyle}>
                                هتمسح {orders.length} طلب من الشاشة، والعدادات والخزنة هتبقى صفر. الطلبات دي مش هترجع تاني.
                            </span>
                            <span style={{ display: 'flex', gap: 8 }}>
                                <button type="button" style={btnDangerStyle} onClick={clearAll}>امسح الطلبات</button>
                                <button type="button" style={btnStyle} onClick={() => setConfirming(false)}>إلغاء</button>
                            </span>
                        </>
                    ) : (
                        <>
                            <span style={barTextStyle}>الشاشة بتنضف من نفسها؟ امسح الطلبات اللي خلصت.</span>
                            <button type="button" style={btnStyle} onClick={() => setConfirming(true)}>مسح الطلبات</button>
                        </>
                    )}
                </div>
            ) : null}

            {undo ? (
                <div style={barStyle}>
                    <span style={barTextStyle}>اتمسح {undo.length} طلب من الشاشة.</span>
                    <button type="button" style={btnStyle} onClick={undoClear}>رجّعهم</button>
                </div>
            ) : null}

            {orders.length === 0 ? (
                <div className="cs-empty">
                    <p>مفيش طلبات لسه.</p>
                    <span>افتح منيو QR من تليفون تاني وابعت طلب، هيظهر هنا في ثانية.</span>
                </div>
            ) : (
                <ul className="cs-list">
                    {orders.map((order) => (
                        <li key={order.id} className={`cs-order is-${order.state}${flash === order.id ? ' is-flash' : ''}`}>
                            <div className="cs-order-head">
                                <span className="cs-table">ترابيزة {order.table}</span>
                                <span className="cs-time">{new Date(order.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <ul className="cs-lines">
                                {order.lines.map((line, i) => (
                                    <li key={i}><span>{line.name} × {line.qty}</span><b>{money(line.price * line.qty)}</b></li>
                                ))}
                            </ul>
                            {order.note ? <p className="cs-note">ملاحظات: {order.note}</p> : null}
                            <div className="cs-order-foot">
                                <span className="cs-total">{money(order.total)} <small>ج.م</small></span>
                                {order.state === 'new' ? (
                                    <div className="cs-actions">
                                        <button type="button" className="cs-ok" onClick={() => setState(order.id, 'ok')}>اقبل</button>
                                        <button type="button" className="cs-no" onClick={() => setState(order.id, 'no')}>ارفض</button>
                                    </div>
                                ) : (
                                    <span className={order.state === 'ok' ? 'cs-stamp is-ok' : 'cs-stamp is-no'}>
                                        {order.state === 'ok' ? 'اتقبل' : 'اترفض'}
                                    </span>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <footer className="cs-foot">
                <p>الدفع في المطعم بس. الكاشير بيسجل الطلب، والفلوس بتتحصل على الترابيزة.</p>
                <p>الشاشة بتسأل القناة كل ٥ ثواني وقت الحركة، وبتهدي لحد ٢٠ ثانية وقت الهدوء، وبتوقف خالص لو التاب في الخلفية.</p>
                <p className="cs-demo">نسخة تجريبية لـ {SHOP} — الأرقام والأصناف تجريبية.</p>
            </footer>
        </div>
    </FileCard>;
}
