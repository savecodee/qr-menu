/**
 * إعدادات النسخة (instance) — الملف ده هو اللي بيتغير لكل محل.
 *
 * اللي تحت ده بتاع الديمو: بيانات وهمية، وقناة تجريبية عامة اسمها بيبدأ
 * بـ qrmenu-demo، فلو حد لقيها مش هيلاقي غير أوردرات وهمية.
 *
 * لمحل حقيقي: متعدلش هنا بإيدك. شغّل
 *   node scripts/new-instance.mjs <اسم-المحل>
 * وهو بيولّد قناة عشوائية طويلة خاصة بالمحل، ويكتبها في نسخة لوحدها
 * في instances/ — مجلد متجاهَل في git، فالقناة مش بتتعمل commit
 * ومش بتظهر في README ولا في أي صورة.
 */
export const ORDER_CHANNEL = 'qrmenu-demo-koshary-fake-data';

/* لينك شاشة الكاشير. اللي تحت بتاع الديمو، وبيتبدل بلينك كاشير المحل في نسخته. */
export const CASHIER_URL = 'https://savecodee.github.io/qr-menu/cashier/koshary/';

/* رقم وهمي — بيتغير لرقم المحل. */
export const SHOP_WHATSAPP = '201000000000';
