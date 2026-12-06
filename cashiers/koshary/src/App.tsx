import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileCard } from '@instinct/files';
import { ORDER_CHANNEL } from './channel';
import { startFeed, type FeedStatus } from './feed';

const TOPIC = ORDER_CHANNEL;
const SHOP = 'كشري الحاج سيد';
const SEEN_KEY = `qrmenu-seen-${TOPIC}`;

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

/* الطلبات اللي الشاشة شافتها قبل كده، عشان لو الصفحة اتعملها reload
   مايتعرضش نفس الطلب مرتين. */
const loadSeen = (): string[] => {
    try {
        const raw = window.localStorage.getItem(SEEN_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
    } catch {
        return [];
    }
};

export function App() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [flash, setFlash] = useState('');
    const [status, setStatus] = useState<FeedStatus>('wait');
    const seen = useRef<Set<string>>(new Set(loadSeen()));

    useEffect(() => {
        const stop = startFeed({
            topic: TOPIC,
            onStatus: (next) => setStatus(next),
            onMessage: (data) => {
                const id = String(data.id);
                if (seen.current.has(id)) return;
                seen.current.add(id);
                try {
                    window.localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(seen.current).slice(-300)));
                } catch { /* التخزين المحلي ممكن يكون مقفول — مش مشكلة */ }

                const order: Order = {
                    id,
                    table: String(data.table || '—'),
                    note: String(data.note || ''),
                    lines: Array.isArray(data.lines) ? data.lines : [],
                    total: Number(data.total) || 0,
                    at: Number(data.at) || Date.now(),
                    state: 'new',
                };
                setOrders((current) => [order, ...current]);
                setFlash(order.id);
                window.setTimeout(() => setFlash(''), 900);
            },
        });
        return stop;
    }, []);

    const setState = (id: string, state: Order['state']) =>
        setOrders((current) => current.map((order) => (order.id === id ? { ...order, state } : order)));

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
