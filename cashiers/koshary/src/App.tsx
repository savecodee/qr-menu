import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileCard } from '@instinct/files';

/** توبيك الطلبات — خاص بالمطعم ده لوحده. */
const TOPIC = 'qrq-koshary-6n8v2y';
const SHOP = 'كشري الحاج سيد';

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

export function App() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [flash, setFlash] = useState('');
    const [conn, setConn] = useState<'on' | 'wait'>('wait');
    const seen = useRef<Set<string>>(new Set());
    const last = useRef<number>(Math.floor(Date.now() / 1000) - 3600);

    useEffect(() => {
        let alive = true;
        const pull = async () => {
            try {
                const res = await fetch(`https://ntfy.sh/${TOPIC}/json?poll=1&since=${last.current}`);
                if (!res.ok) throw new Error('bad');
                const text = await res.text();
                const rows = text.split('\n').filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } });
                rows.forEach((row: any) => {
                    if (!row || row.event !== 'message' || !row.message) return;
                    if (row.time) last.current = Math.max(last.current, row.time);
                    let data: any = null;
                    try { data = JSON.parse(row.message); } catch { return; }
                    if (!data || !data.id || seen.current.has(data.id)) return;
                    seen.current.add(data.id);
                    const order: Order = {
                        id: String(data.id),
                        table: String(data.table || '—'),
                        note: String(data.note || ''),
                        lines: Array.isArray(data.lines) ? data.lines : [],
                        total: Number(data.total) || 0,
                        at: Number(data.at) || (row.time || 0) * 1000,
                        state: 'new',
                    };
                    if (alive) {
                        setOrders((current) => [order, ...current]);
                        setFlash(order.id);
                        window.setTimeout(() => setFlash(''), 900);
                    }
                });
                if (alive) setConn('on');
            } catch {
                if (alive) setConn('wait');
            }
        };
        pull();
        const timer = window.setInterval(pull, 5000);
        return () => { alive = false; window.clearInterval(timer); };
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

    return <FileCard lang="ar" dir="rtl">
        <div className="cs">
            <header className="cs-top">
                <div>
                    <p className="cs-kicker">كاشير {SHOP}</p>
                    <h1>الطلبات اللي جاية</h1>
                </div>
                <span className={conn === 'on' ? 'cs-live' : 'cs-live is-wait'}>
                    <i />{conn === 'on' ? 'متصل' : 'بيحاول يتصل'}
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
                <p className="cs-demo">نسخة تجريبية لـ {SHOP} — الأرقام والأصناف تجريبية.</p>
            </footer>
        </div>
    </FileCard>;
}
