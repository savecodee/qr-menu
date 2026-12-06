/**
 * إرسال الطلب للكاشير — مع تأكيد إن الطلب وصل فعلًا.
 *
 * المشكلة اللي الملف ده بيحلها: القناة (ntfy.sh) بتحدد عدد الطلبات لكل IP،
 * فلو كذا شاشة كاشير بتسأل من نفس شبكة المحل ممكن تاخد 429، أو النت بتاع
 * العميل يقطع. الكود القديم كان بيعلّم "اتبعت" أول ما ينادي fetch من غير
 * ما يبص على الرد، فالعميل كان بيشوف رسالة نجاح وأوردره ضايع.
 *
 * دلوقتي مفيش نجاح غير لما يحصل حاجتين:
 *   1. السيرفر يقبل الطلب (رد 2xx) — يعني الطلب اتخزن على القناة.
 *   2. نقرا القناة نفسها تاني ونلاقي الطلب فيها — يعني أي شاشة كاشير بتقرا
 *      القناة هتشوفه، مش مجرد إن الطلب "اتبعت".
 *
 * لو أي واحدة فيهم فشلت، بترجع نتيجة فشل بسبب واضح، والمنيو بيعرض للعميل
 * إن الطلب ماوصلش + زرار "جرّب تاني" + واتساب المحل بالطلب جاهز.
 *
 * الملف ده متكرر بنفس المحتوى في الخمس منيوهات، لأن كل منيو لازم يفضل قائم
 * بذاته عشان scripts/new-instance.mjs ينسخه لوحده. build/build.mjs بيتأكد
 * إن النسخ الخمسة متطابقة وبيقف لو واحدة اتعدلت لوحدها.
 */
import React from 'react';

export type OrderLine = { name: string; qty: number; price: number };

export type OrderPayload = {
    id: string;
    table: string;
    note: string;
    lines: OrderLine[];
    total: number;
    at: number;
};

export type FailReason = 'busy' | 'network' | 'timeout' | 'rejected' | 'unconfirmed';

export type SendResult =
    | { ok: true; id: string }
    | { ok: false; id: string; reason: FailReason; status?: number };

export type SendState =
    | { phase: 'idle' }
    | { phase: 'sending' }
    | { phase: 'ok'; id: string }
    | { phase: 'fail'; reason: FailReason; status?: number };

const NTFY = 'https://ntfy.sh';
const PUBLISH_TIMEOUT_MS = 10000;
const CONFIRM_TIMEOUT_MS = 7000;
const CONFIRM_TRIES = 3;

const sleep = (ms: number) => new Promise<void>((resolve) => { window.setTimeout(resolve, ms); });

const retryAfterMs = (res: Response): number => {
    const raw = res.headers.get('Retry-After');
    const secs = Number(raw);
    return Number.isFinite(secs) && secs > 0 ? Math.min(secs, 60) * 1000 : 0;
};

async function fetchWithTimeout(url: string, init: RequestInit, ms: number): Promise<Response> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), ms);
    try {
        return await fetch(url, { ...init, cache: 'no-store', signal: controller.signal });
    } finally {
        window.clearTimeout(timer);
    }
}

/* بتقرا القناة وبتدور على الطلب نفسه. true = الطلب موجود ومتاح للكاشير. */
async function readBack(topic: string, orderId: string, since: number): Promise<boolean> {
    const res = await fetchWithTimeout(`${NTFY}/${topic}/json?poll=1&since=${since}`, { method: 'GET' }, CONFIRM_TIMEOUT_MS);
    if (!res.ok) throw Object.assign(new Error('readback'), { status: res.status });
    const text = await res.text();
    return text.split('\n').some((line) => {
        if (!line.trim()) return false;
        try {
            const row = JSON.parse(line);
            if (!row || row.event !== 'message' || typeof row.message !== 'string') return false;
            const data = JSON.parse(row.message);
            return Boolean(data) && data.id === orderId;
        } catch {
            return false;
        }
    });
}

export async function deliverOrder(topic: string, order: OrderPayload): Promise<SendResult> {
    let publishedAt = Math.floor(Date.now() / 1000);
    try {
        const res = await fetchWithTimeout(`${NTFY}/${topic}`, {
            method: 'POST',
            keepalive: true,
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(order),
        }, PUBLISH_TIMEOUT_MS);
        if (!res.ok) {
            return {
                ok: false,
                id: order.id,
                reason: res.status === 429 ? 'busy' : 'rejected',
                status: res.status,
            };
        }
        /* وقت السيرفر مش وقت الموبايل: ساعة الجهاز ممكن تكون مظبوطة غلط،
           ولو حسبنا since من ساعة العميل التأكيد ممكن يفشل من غير سبب. */
        try {
            const body = JSON.parse(await res.text());
            const serverTime = Number(body && body.time);
            if (Number.isFinite(serverTime) && serverTime > 0) publishedAt = serverTime;
        } catch { /* الرد مش JSON — بنكمل عادي */ }
    } catch (error) {
        const aborted = error instanceof Error && error.name === 'AbortError';
        return { ok: false, id: order.id, reason: aborted ? 'timeout' : 'network' };
    }

    const since = Math.max(0, publishedAt - 120);
    for (let attempt = 0; attempt < CONFIRM_TRIES; attempt += 1) {
        if (attempt > 0) await sleep(1200 * attempt);
        try {
            if (await readBack(topic, order.id, since)) return { ok: true, id: order.id };
        } catch (error) {
            const status = (error as { status?: number }).status;
            if (status === 429) await sleep(2500 * (attempt + 1));
        }
    }
    return { ok: false, id: order.id, reason: 'unconfirmed' };
}

const WHY: Record<FailReason, string> = {
    busy: 'السيرفر رفض الطلب دلوقتي (زحمة على الخط).',
    network: 'النت فصل قبل ما الطلب يوصل.',
    timeout: 'السيرفر أخد وقت طويل وماوصلش منه رد.',
    rejected: 'السيرفر رفض الطلب.',
    unconfirmed: 'الطلب اتبعت، بس مقدرناش نتأكد إنه وصل للكاشير.',
};

type PanelProps = {
    state: SendState;
    waHref: string;
    onRetry: () => void;
};

/* الحالة اللي العميل بيشوفها بعد ما يدوس "ابعت": بنستنى، وصل، أو فشل. */
export function OrderPanel({ state, waHref, onRetry }: PanelProps) {
    if (state.phase === 'idle') return null;

    if (state.phase === 'sending') {
        return <div className="ord ord-wait" role="status" aria-live="polite">
            <span className="ord-dot" aria-hidden="true" />
            <div>
                <b>بنبعت الطلب للكاشير…</b>
                <p>بنتأكد إنه وصل فعلًا، ثانية واحدة.</p>
            </div>
        </div>;
    }

    if (state.phase === 'ok') {
        return <div className="ord ord-ok" role="status" aria-live="polite">
            <b>وصل الطلب للكاشير ✓</b>
            <p>هتلاقيه على شاشة الكاشير. لو محتاج تعدّل حاجة كلّم الكاشير.</p>
            <a className="ord-link" href={waHref} target="_blank" rel="noopener">نسخة على واتساب المحل</a>
        </div>;
    }

    const uncertain = state.reason === 'unconfirmed';
    return <div className="ord ord-bad" role="alert">
        <b>{uncertain ? 'مش متأكدين إن الطلب وصل' : 'الطلب ماوصلش للكاشير'}</b>
        <p>طلبك لسه محفوظ هنا زي ما هو. جرّب تبعته تاني، أو ابعته على واتساب المحل في ثانية.</p>
        <span className="ord-why">{WHY[state.reason]}{state.status ? ` (${state.status})` : ''}</span>
        <div className="ord-actions">
            <button type="button" className="ord-retry" onClick={onRetry}>جرّب تاني</button>
            <a className="ord-wa" href={waHref} target="_blank" rel="noopener">ابعته على واتساب</a>
        </div>
    </div>;
}
