/**
 * قراءة الطلبات من القناة (ntfy.sh) من غير ما الشاشة تضرب حد الطلبات.
 *
 * ntfy بيحدد عدد الطلبات لكل IP (حوالي ٦٠ طلب في ٥ دقايق). شاشة كاشير بتسأل
 * كل ٥ ثواني لوحدها بتاكل الحد كله، فلو في المحل كذا شاشة — أو العميل على
 * نفس شبكة المحل — السيرفر يرد 429 على الكاشير والمنيو مع بعض، والطلب يضيع.
 *
 * الحل هنا:
 *
 *   1. الشاشة بتفتح اتصال واحد طويل (SSE) والسيرفر يدفع الطلبات عليه أول
 *      ما تيجي. اتصال واحد = طلب واحد في الحد، مهما قعدت الشاشة مفتوحة،
 *      والطلب بيظهر في نفس اللحظة بدل ما نستنى دورة سؤال.
 *   2. لو الاتصال الطويل مااشتغلش (شبكة بتمنع الاتصالات الطويلة) بنرجع
 *      لسؤال عادي، مع الهدوء المطلوب: سؤال كل ٨ ثواني وقت الحركة، وبهدوء
 *      بالتدريج لحد ٢٠ ثانية لو مفيش طلبات جديدة، ورجّة عشوائية صغيرة عشان
 *      كذا شاشة في نفس المحل ما تسألوش في نفس اللحظة.
 *   3. التاب في الخلفية = مفيش اتصال ولا سؤال خالص. أول ما ترجع للشاشة
 *      بيفتح تاني ويجيب اللي فاته.
 *   4. 429: بنحترم Retry-After لو موجود، وبنهدي (١٥ → ٣٠ → ٦٠ → ١٢٠ ثانية)
 *      بدل ما نفضل نخبط. أول ما السيرفر يرد تاني بنرجع للسرعة العادية.
 *   5. الاتصال الطويل لو قطع، بنعيد نوصله بفترة متزايدة (٣ → ٦ → ١٥ → ٣٠
 *      → ٦٠ ثانية). EventSource بيعيد المحاولة كل ثانية لوحده، فبنقفلها
 *      وبنعيد نحن على مهلنا.
 *
 * الملف ده متكرر بنفس المحتوى في الخمس شاشات كاشير، لأن كل كاشير لازم يفضل
 * قائم بذاته عشان scripts/new-instance.mjs. build/build.mjs بيتأكد إن
 * النسخ متطابقة.
 */

export type FeedStatus = 'on' | 'wait' | 'busy' | 'paused';

export type FeedOptions = {
    topic: string;
    onMessage: (data: any) => void;
    onStatus: (status: FeedStatus, nextInMs: number) => void;
};

const NTFY = 'https://ntfy.sh';
const REQUEST_TIMEOUT_MS = 12000;

/* سؤال احتياطي: بسرعة وقت الحركة، وبهدوء وقت الفراغ. */
const POLL_LADDER = [8000, 8000, 10000, 13000, 16000, 20000];
/* أخطاء شبكة عادية. */
const ERROR_LADDER = [5000, 10000, 20000, 40000];
/* السيرفر رافض (429) — هدوء أكبر. */
const BUSY_LADDER = [15000, 30000, 60000, 120000];
/* إعادة فتح الاتصال الطويل. */
const STREAM_LADDER = [3000, 6000, 15000, 30000, 60000];
/* بعد كام محاولة فاشلة نسيب الاتصال الطويل ونرجع للسؤال. */
const STREAM_FAILS_BEFORE_POLL = 3;

const jitter = (ms: number) => Math.round(ms * (0.85 + Math.random() * 0.3));
const step = (ladder: number[], index: number) => ladder[Math.min(index, ladder.length - 1)];

export function startFeed({ topic, onMessage, onStatus }: FeedOptions): () => void {
    /* بنبدأ من آخر ساعة، عشان لو الشاشة اتفتحت بعد ما الطلب اتبعت بلحظة
       يبقى الطلب ظاهر. التكرار بعد كده بيتحسب من وقت الرسائل نفسها. */
    let since = Math.floor(Date.now() / 1000) - 3600;
    let stopped = false;
    let timer = 0;
    let source: EventSource | null = null;
    let mode: 'stream' | 'poll' = 'stream';
    let streamFails = 0;
    /* آخر مرة حاولنا فيها الاتصال الطويل — عشان لو رجعنا للتاب بعد فترة
       نجرّبه تاني مرة واحدة، من غير ما نفضل نجرّب كل شوية. */
    let streamTriedAt = 0;
    let inFlight: AbortController | null = null;
    let idleStep = 0;
    let errorStep = 0;
    let busyStep = 0;

    const handle = (raw: string) => {
        let row: any = null;
        try { row = JSON.parse(raw); } catch { return; }
        if (!row || row.event !== 'message') return;
        if (row.time) since = Math.max(since, Number(row.time));
        if (typeof row.message !== 'string') return;
        let data: any = null;
        try { data = JSON.parse(row.message); } catch { return; }
        if (!data || !data.id) return;
        onMessage(data);
    };

    const closeStream = () => {
        if (!source) return;
        source.onopen = null;
        source.onmessage = null;
        source.onerror = null;
        source.close();
        source = null;
    };

    const openStream = () => {
        timer = 0;
        if (stopped || document.visibilityState === 'hidden') return;
        closeStream();
        streamTriedAt = Date.now();
        const es = new EventSource(`${NTFY}/${topic}/sse?since=${since}`);
        source = es;
        es.onopen = () => {
            if (source !== es) return;
            streamFails = 0;
            onStatus('on', 0);
        };
        es.onmessage = (event: MessageEvent) => {
            if (source !== es) return;
            handle(String(event.data));
        };
        es.onerror = () => {
            if (source !== es) return;
            closeStream();
            streamFails += 1;
            if (streamFails >= STREAM_FAILS_BEFORE_POLL) {
                /* الشبكة مش مسامحة للاتصال الطويل — بنكمل بالسؤال. */
                mode = 'poll';
                idleStep = 0;
                errorStep = 0;
                onStatus('wait', 0);
                void poll();
                return;
            }
            const wait = jitter(step(STREAM_LADDER, streamFails - 1));
            onStatus('wait', wait);
            timer = window.setTimeout(openStream, wait);
        };
    };

    const poll = async (): Promise<void> => {
        timer = 0;
        if (stopped || document.visibilityState === 'hidden') return;

        let next = step(POLL_LADDER, idleStep);
        const controller = new AbortController();
        inFlight = controller;
        const cutoff = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        try {
            const res = await fetch(`${NTFY}/${topic}/json?poll=1&since=${since}`, {
                cache: 'no-store',
                signal: controller.signal,
            });

            if (res.status === 429) {
                const header = Number(res.headers.get('Retry-After'));
                const wait = Number.isFinite(header) && header > 0 ? Math.min(header, 300) * 1000 : step(BUSY_LADDER, busyStep);
                busyStep += 1;
                next = jitter(wait);
                onStatus('busy', next);
            } else if (!res.ok) {
                next = jitter(step(ERROR_LADDER, errorStep));
                errorStep += 1;
                onStatus('wait', next);
            } else {
                const text = await res.text();
                let before = since;
                text.split('\n').forEach((line) => {
                    if (line.trim()) handle(line);
                });
                const fresh = since > before;

                busyStep = 0;
                errorStep = 0;
                /* طلبات جديدة = نرجع للسرعة. فاضي = نهدي درجة. */
                idleStep = fresh ? 0 : Math.min(idleStep + 1, POLL_LADDER.length - 1);
                next = jitter(step(POLL_LADDER, idleStep));
                onStatus('on', next);
            }
        } catch {
            next = jitter(step(ERROR_LADDER, errorStep));
            errorStep += 1;
            onStatus('wait', next);
        } finally {
            window.clearTimeout(cutoff);
            inFlight = null;
        }

        if (!stopped && mode === 'poll') timer = window.setTimeout(() => { void poll(); }, next);
    };

    /* رجوع للتاب، نت رجع، أو ضغط على الشاشة = اتصال جديد فورًا. */
    const wake = () => {
        if (stopped || document.visibilityState === 'hidden') return;
        if (timer) { window.clearTimeout(timer); timer = 0; }
        if (inFlight) return;
        idleStep = 0;
        errorStep = 0;
        if (mode === 'stream') { openStream(); return; }
        /* لو بقالنا فترة على السؤال، بنجرّب الاتصال الطويل مرة كمان. */
        if (Date.now() - streamTriedAt > 300000) {
            mode = 'stream';
            streamFails = STREAM_FAILS_BEFORE_POLL - 1;
            openStream();
            return;
        }
        void poll();
    };

    const onVisibility = () => {
        if (document.visibilityState === 'visible') { wake(); return; }
        /* التاب مستخبي: بنقفل الاتصال ونوقف السؤال لحد ما يرجع. */
        closeStream();
        if (timer) { window.clearTimeout(timer); timer = 0; }
        onStatus('paused', 0);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', wake);
    window.addEventListener('online', wake);
    wake();

    return () => {
        stopped = true;
        closeStream();
        if (timer) window.clearTimeout(timer);
        if (inFlight) inFlight.abort();
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('focus', wake);
        window.removeEventListener('online', wake);
    };
}
