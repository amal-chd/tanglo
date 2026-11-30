import { asset } from '../lib/format';
import type { Banner, Category, CategoryId, Country, CountryCode, Coupon, Product, Review, Bi } from '../lib/types';

const img = (n: number) => asset(`images/p${n}.jpg`);

export const COUNTRIES: Record<CountryCode, Country> = {
  AE: {
    code: 'AE', name: { en: 'United Arab Emirates', ar: 'الإمارات' }, currency: 'AED', fx: 1, tax: 0.05, taxName: { en: 'VAT 5%', ar: 'ضريبة 5%' },
    cod: true, codMax: 1500, ship: { standard: 25, express: 60 }, freeOver: 150,
    delivery: { standard: { en: '1–3 days', ar: '1 – 3 أيام' }, express: { en: 'Today or tomorrow', ar: 'اليوم أو غدًا' } },
    warehouse: 'Dubai warehouse', flag: '🇦🇪',
  },
  SA: {
    code: 'SA', name: { en: 'Saudi Arabia', ar: 'السعودية' }, currency: 'SAR', fx: 1.02, tax: 0.15, taxName: { en: 'VAT 15%', ar: 'ضريبة 15%' },
    cod: true, codMax: 1500, ship: { standard: 30, express: 70 }, freeOver: 180,
    delivery: { standard: { en: '2–4 days', ar: '2 – 4 أيام' }, express: { en: '1–2 days', ar: '1 – 2 يوم' } },
    warehouse: 'Riyadh warehouse', flag: '🇸🇦',
  },
  IN: {
    code: 'IN', name: { en: 'India', ar: 'الهند' }, currency: 'INR', fx: 22.7, tax: 0.18, taxName: { en: 'GST 18%', ar: 'ضريبة 18%' },
    cod: false, codMax: 0, ship: { standard: 12, express: 30 }, freeOver: 250,
    delivery: { standard: { en: '3–6 days', ar: '3 – 6 أيام' }, express: { en: '2–3 days', ar: '2 – 3 أيام' } },
    warehouse: 'Mumbai warehouse', flag: '🇮🇳',
  },
};

export const CATEGORIES: Category[] = [
  { id: 'home', name: { en: 'Home', ar: 'المنزل' }, blurb: { en: 'Lighting, textiles, decor', ar: 'إضاءة ومفروشات وديكور' }, image: img(3) },
  { id: 'kitchen', name: { en: 'Kitchen', ar: 'المطبخ' }, blurb: { en: 'Coffee, bottles, pantry', ar: 'قهوة وقوارير ومؤن' }, image: img(1) },
  { id: 'wellness', name: { en: 'Wellness', ar: 'العناية' }, blurb: { en: 'Candles, sleep, health', ar: 'شموع ونوم وصحة' }, image: img(5) },
  { id: 'tech', name: { en: 'Tech', ar: 'التقنية' }, blurb: { en: 'Audio and smart devices', ar: 'صوتيات وأجهزة ذكية' }, image: img(4) },
  { id: 'accessories', name: { en: 'Accessories', ar: 'الإكسسوارات' }, blurb: { en: 'Leather and desk goods', ar: 'جلديات ومستلزمات مكتب' }, image: img(7) },
];

const v = (en: string, ar: string, swatch: string) => ({ label: { en, ar }, swatch });
const s = (ke: string, ka: string, ve: string, va: string) => ({ k: { en: ke, ar: ka }, v: { en: ve, ar: va } });

export const PRODUCTS: Product[] = [
  {
    id: 'p1', sku: 'KT-101', brand: 'Northfield', cat: 'kitchen', price: 189, was: 240, cost: 82, image: img(1),
    name: { en: 'Ceramic pour-over coffee set', ar: 'طقم تقطير القهوة الخزفي' },
    desc: { en: 'A complete pour-over kit: ceramic dripper, glass server and hand grinder. Brews two to four cups with a clean, bright cup every time.', ar: 'طقم تقطير متكامل: مقطّر خزفي وإبريق زجاجي ومطحنة يدوية. يحضّر من فنجانين إلى أربعة بمذاق نقي في كل مرة.' },
    bullets: { en: ['Glazed ceramic dripper keeps heat steady', '600 ml borosilicate glass server', 'Adjustable stainless-steel burr grinder', 'Dishwasher safe except the grinder'], ar: ['مقطّر خزفي مطلي يحافظ على ثبات الحرارة', 'إبريق زجاجي مقاوم للحرارة سعة 600 مل', 'مطحنة فولاذية بدرجات طحن قابلة للتعديل', 'آمن للغسالة باستثناء المطحنة'] },
    specs: [s('Material', 'المادة', 'Ceramic, glass, steel', 'سيراميك، زجاج، فولاذ'), s('Capacity', 'السعة', '600 ml', '600 مل'), s('Weight', 'الوزن', '1.1 kg', '1.1 كغ')],
    stock: { AE: 12, SA: 4, IN: 0 }, countries: ['AE', 'SA', 'IN'], rating: 4.7, reviews: 128, sold: 14, dealCap: 20, best: true, express: true,
    variants: [v('White', 'أبيض', '#F2F2EE'), v('Sand', 'رملي', '#D8C7A8')], status: 'Published',
  },
  {
    id: 'p2', sku: 'HM-102', brand: 'Harbor & Co', cat: 'home', price: 349, was: 0, cost: 150, image: img(2),
    name: { en: 'Brass desk lamp', ar: 'مصباح مكتب نحاسي' },
    desc: { en: 'A solid brass lamp with a warm, low-glare light for reading and late work.', ar: 'مصباح من النحاس الصلب بإضاءة دافئة ومريحة للعين للقراءة والعمل ليلًا.' },
    bullets: { en: ['Solid brass body and weighted base', 'Warm 2700K LED bulb included', 'Inline switch on a 1.8 m cord'], ar: ['هيكل نحاسي صلب وقاعدة ثقيلة', 'مصباح LED دافئ 2700 كلفن مرفق', 'مفتاح على سلك بطول 1.8 متر'] },
    specs: [s('Height', 'الارتفاع', '52 cm', '52 سم'), s('Bulb', 'المصباح', '6 W LED, E27', 'LED 6 واط، E27'), s('Finish', 'التشطيب', 'Brushed brass', 'نحاس مصقول')],
    stock: { AE: 5, SA: 2, IN: 3 }, countries: ['AE', 'SA', 'IN'], rating: 4.5, reviews: 64, sold: 9, dealCap: 15, best: true, express: true,
    variants: [v('Brass', 'نحاسي', '#B8964E'), v('Black', 'أسود', '#1F2937')], status: 'Published',
  },
  {
    id: 'p3', sku: 'HM-103', brand: 'Loom House', cat: 'home', price: 219, was: 279, cost: 94, image: img(3),
    name: { en: 'Stonewashed linen throw, 130 × 170 cm', ar: 'بطانية كتان مغسولة 130 × 170 سم' },
    desc: { en: 'European flax linen, stonewashed for a soft, lived-in feel from day one.', ar: 'كتان أوروبي مغسول بالحجارة لملمس ناعم ومريح من أول يوم.' },
    bullets: { en: ['100% European flax linen', 'Gets softer with every wash', 'Breathable in summer, cosy in winter'], ar: ['كتان أوروبي 100%', 'يزداد نعومة مع كل غسلة', 'منعش صيفًا ودافئ شتاءً'] },
    specs: [s('Size', 'المقاس', '130 × 170 cm', '130 × 170 سم'), s('Fibre', 'الألياف', '100% linen', 'كتان 100%'), s('Care', 'العناية', 'Machine wash 40°C', 'غسيل آلي 40°')],
    stock: { AE: 20, SA: 9, IN: 14 }, countries: ['AE', 'SA', 'IN'], rating: 4.8, reviews: 210, sold: 17, dealCap: 25, best: true,
    variants: [v('Oat', 'شوفاني', '#E7DDCB'), v('Slate', 'رمادي', '#7A8494')], status: 'Published',
  },
  {
    id: 'p4', sku: 'TC-201', brand: 'Pulse', cat: 'tech', price: 299, was: 399, cost: 130, image: img(4),
    name: { en: 'Pulse wireless earbuds with ANC', ar: 'سماعات Pulse لاسلكية بعزل الضوضاء' },
    desc: { en: 'Active noise cancelling, 28 hours of battery with the case and splash resistance for the gym.', ar: 'عزل نشط للضوضاء، و28 ساعة من البطارية مع العلبة، ومقاومة للرذاذ للتمارين.' },
    bullets: { en: ['Active noise cancelling with transparency mode', '28 h total battery, 10 min charge = 2 h play', 'IPX4 sweat and splash resistant', 'Bluetooth 5.3 multipoint'], ar: ['عزل نشط للضوضاء مع وضع الشفافية', '28 ساعة إجمالية، شحن 10 دقائق = ساعتان', 'مقاومة للعرق والرذاذ IPX4', 'بلوتوث 5.3 متعدد الأجهزة'] },
    specs: [s('Battery', 'البطارية', '28 h with case', '28 ساعة مع العلبة'), s('Connectivity', 'الاتصال', 'Bluetooth 5.3', 'بلوتوث 5.3'), s('Water rating', 'مقاومة الماء', 'IPX4', 'IPX4')],
    stock: { AE: 30, SA: 0, IN: 25 }, countries: ['AE', 'SA', 'IN'], rating: 4.3, reviews: 412, sold: 18, dealCap: 20, best: true, express: true,
    variants: [v('Black', 'أسود', '#111827'), v('White', 'أبيض', '#F3F4F6')], status: 'Published',
  },
  {
    id: 'p5', sku: 'WL-301', brand: 'Amber Room', cat: 'wellness', price: 129, was: 0, cost: 38, image: img(5),
    name: { en: 'Oud and amber scented candle', ar: 'شمعة بعطر العود والعنبر' },
    desc: { en: 'Hand-poured soy wax with oud, cedar and white amber. About 50 hours of clean burn.', ar: 'شمع صويا مصبوب يدويًا بعطر العود والأرز والعنبر الأبيض. نحو 50 ساعة من الاحتراق النظيف.' },
    bullets: { en: ['Soy and coconut wax blend', 'Cotton wick, clean and even burn', 'Reusable glass vessel'], ar: ['خليط شمع الصويا وجوز الهند', 'فتيل قطني لاحتراق نظيف ومتساوٍ', 'وعاء زجاجي قابل لإعادة الاستخدام'] },
    specs: [s('Burn time', 'مدة الاحتراق', '~50 h', 'نحو 50 ساعة'), s('Weight', 'الوزن', '300 g', '300 غرام'), s('Notes', 'النفحات', 'Oud, cedar, amber', 'عود، أرز، عنبر')],
    stock: { AE: 40, SA: 22, IN: 0 }, countries: ['AE', 'SA'], rating: 4.9, reviews: 89, sold: 6, dealCap: 20, isNew: true, express: true,
    variants: [v('Small', 'صغير', '#C2410C'), v('Large', 'كبير', '#9A3412')], status: 'Published',
  },
  {
    id: 'p6', sku: 'KT-104', brand: 'Trailhead', cat: 'kitchen', price: 95, was: 129, cost: 41, image: img(6),
    name: { en: 'Insulated steel bottle, 750 ml', ar: 'قارورة فولاذ معزولة 750 مل' },
    desc: { en: 'Double-wall vacuum steel keeps drinks cold for 24 hours or hot for 12.', ar: 'جدار مزدوج مفرغ من الفولاذ يحفظ البرودة 24 ساعة أو الحرارة 12 ساعة.' },
    bullets: { en: ['Cold 24 h, hot 12 h', 'Leak-proof screw cap', 'BPA-free, no metallic taste'], ar: ['بارد 24 ساعة وساخن 12 ساعة', 'غطاء محكم مانع للتسرب', 'خالٍ من BPA بدون طعم معدني'] },
    specs: [s('Capacity', 'السعة', '750 ml', '750 مل'), s('Material', 'المادة', '18/8 stainless steel', 'فولاذ 18/8'), s('Weight', 'الوزن', '340 g', '340 غرام')],
    stock: { AE: 0, SA: 18, IN: 40 }, countries: ['AE', 'SA', 'IN'], rating: 4.4, reviews: 301, sold: 11, dealCap: 20,
    variants: [v('Steel', 'فضي', '#C9CDD2'), v('Graphite', 'جرافيت', '#3F4651')], status: 'Published',
  },
  {
    id: 'p7', sku: 'AC-101', brand: 'Mason Row', cat: 'accessories', price: 149, was: 0, cost: 61, image: img(7),
    name: { en: 'Full-grain leather wallet', ar: 'محفظة جلد طبيعي' },
    desc: { en: 'Slim full-grain leather wallet with six card slots and a notes pocket. Ages beautifully.', ar: 'محفظة نحيفة من الجلد الطبيعي بست فتحات للبطاقات وجيب للنقود. تزداد جمالًا مع الوقت.' },
    bullets: { en: ['Vegetable-tanned full-grain leather', 'Six card slots and a notes pocket', 'Hand-stitched edges'], ar: ['جلد طبيعي مدبوغ نباتيًا', 'ست فتحات للبطاقات وجيب للنقود', 'حواف مخيطة يدويًا'] },
    specs: [s('Size', 'المقاس', '11 × 9 cm', '11 × 9 سم'), s('Leather', 'الجلد', 'Full grain', 'حبة كاملة'), s('Slots', 'الفتحات', '6 cards', '6 بطاقات')],
    stock: { AE: 8, SA: 6, IN: 12 }, countries: ['AE', 'SA', 'IN'], rating: 4.6, reviews: 77, sold: 4, dealCap: 15, isNew: true,
    variants: [v('Tan', 'بني فاتح', '#8B5A2B'), v('Black', 'أسود', '#1F2937')], status: 'Published',
  },
  {
    id: 'p8', sku: 'WL-302', brand: 'Pulse', cat: 'wellness', price: 179, was: 229, cost: 88, image: img(8),
    name: { en: 'Smart bathroom scale', ar: 'ميزان حمام ذكي' },
    desc: { en: 'Tracks weight and body composition and syncs to the companion app over Bluetooth.', ar: 'يتابع الوزن وتركيب الجسم ويتزامن مع التطبيق المرافق عبر بلوتوث.' },
    bullets: { en: ['13 body metrics', 'Auto-recognises up to 8 users', 'Tempered glass platform'], ar: ['13 مقياسًا للجسم', 'يتعرف تلقائيًا على 8 مستخدمين', 'سطح من الزجاج المقسّى'] },
    specs: [s('Max load', 'أقصى حمل', '180 kg', '180 كغ'), s('Connectivity', 'الاتصال', 'Bluetooth LE', 'بلوتوث منخفض الطاقة'), s('Power', 'الطاقة', '3 × AAA', '3 × AAA')],
    stock: { AE: 7, SA: 3, IN: 0 }, countries: ['AE', 'SA'], rating: 4.2, reviews: 56, sold: 12, dealCap: 20, express: true,
    variants: [v('Pink', 'وردي', '#F4B6C2'), v('White', 'أبيض', '#F3F4F6')], status: 'Published',
  },
  {
    id: 'p9', sku: 'KT-105', brand: 'Olea', cat: 'kitchen', price: 245, was: 0, cost: 120, image: img(9),
    name: { en: 'Extra virgin olive oil gift set', ar: 'طقم هدايا زيت زيتون بكر ممتاز' },
    desc: { en: 'Two cold-pressed oils in hand-blown glass cruets, infused with thyme and rosemary.', ar: 'زيتان معصوران على البارد في أباريق زجاجية منفوخة يدويًا، منقوعان بالزعتر وإكليل الجبل.' },
    bullets: { en: ['Single-estate harvest', 'Hand-blown glass cruets with cork stoppers', 'Gift box included'], ar: ['محصول مزرعة واحدة', 'أباريق زجاجية منفوخة يدويًا بسدادات فلين', 'علبة هدايا مرفقة'] },
    specs: [s('Volume', 'الحجم', '2 × 250 ml', '2 × 250 مل'), s('Acidity', 'الحموضة', '< 0.3%', 'أقل من 0.3%'), s('Origin', 'المنشأ', 'Mediterranean', 'البحر المتوسط')],
    stock: { AE: 14, SA: 10, IN: 0 }, countries: ['AE', 'SA'], rating: 4.8, reviews: 42, sold: 5, dealCap: 15, isNew: true,
    variants: [v('Standard', 'قياسي', '#A3A34A')], status: 'Published',
  },
  {
    id: 'p10', sku: 'AC-102', brand: 'Grove', cat: 'accessories', price: 115, was: 139, cost: 48, image: img(10),
    name: { en: 'Desk pen holder set', ar: 'طقم حامل أقلام للمكتب' },
    desc: { en: 'A frosted glass pen cup with six gold-trim pens for a tidy, calm desk.', ar: 'كوب أقلام من الزجاج المصنفر مع ستة أقلام بلمسة ذهبية لمكتب مرتب وهادئ.' },
    bullets: { en: ['Frosted glass pen cup', 'Six gold-trim ballpoint pens', 'Weighted base, will not tip'], ar: ['كوب أقلام من الزجاج المصنفر', 'ستة أقلام حبر بلمسة ذهبية', 'قاعدة ثقيلة لا تنقلب'] },
    specs: [s('Size', 'المقاس', '8 × 8 × 10 cm', '8 × 8 × 10 سم'), s('Material', 'المادة', 'Glass, brass', 'زجاج، نحاس'), s('Pens', 'الأقلام', '6 included', '6 مرفقة')],
    stock: { AE: 25, SA: 12, IN: 30 }, countries: ['AE', 'SA', 'IN'], rating: 4.5, reviews: 98, sold: 8, dealCap: 20, express: true,
    variants: [v('Emerald', 'زمردي', '#0F766E'), v('Smoke', 'دخاني', '#6B7280')], status: 'Published',
  },
  {
    id: 'p11', sku: 'HM-105', brand: 'Northfield', cat: 'home', price: 85, was: 0, cost: 30, image: img(11),
    name: { en: 'White ceramic plant pot, 20 cm', ar: 'أصيص خزفي أبيض 20 سم' },
    desc: { en: 'Matte glazed pot with drainage hole and saucer. Suits most indoor plants.', ar: 'أصيص مطلي مطفي بفتحة تصريف وصحن. يناسب معظم النباتات الداخلية.' },
    bullets: { en: ['Matte white glaze', 'Drainage hole with saucer', 'Frost resistant'], ar: ['طلاء أبيض مطفي', 'فتحة تصريف مع صحن', 'مقاوم للصقيع'] },
    specs: [s('Diameter', 'القطر', '20 cm', '20 سم'), s('Height', 'الارتفاع', '18 cm', '18 سم'), s('Material', 'المادة', 'Stoneware', 'سيراميك')],
    stock: { AE: 0, SA: 9, IN: 16 }, countries: ['AE', 'SA', 'IN'], rating: 4.6, reviews: 35, sold: 3, dealCap: 15,
    variants: [v('White', 'أبيض', '#F5F5F4'), v('Clay', 'طيني', '#C08457')], status: 'Published',
  },
  {
    id: 'p12', sku: 'WL-303', brand: 'Trailhead', cat: 'wellness', price: 99, was: 149, cost: 40, image: img(12),
    name: { en: 'Memory-foam travel pillow', ar: 'وسادة سفر من الذاكرة' },
    desc: { en: 'Contoured memory foam that supports your neck on long flights. Packs into its own bag.', ar: 'رغوة ذاكرة منحنية تدعم رقبتك في الرحلات الطويلة. تُطوى داخل حقيبتها.' },
    bullets: { en: ['Slow-rebound memory foam', 'Removable, washable cover', 'Compresses to half size'], ar: ['رغوة ذاكرة بطيئة الارتداد', 'غطاء قابل للإزالة والغسل', 'ينضغط إلى نصف حجمه'] },
    specs: [s('Foam', 'الرغوة', 'Memory foam', 'رغوة ذاكرة'), s('Cover', 'الغطاء', 'Cotton blend', 'خليط قطني'), s('Weight', 'الوزن', '290 g', '290 غرام')],
    stock: { AE: 16, SA: 0, IN: 20 }, countries: ['AE', 'SA', 'IN'], rating: 4.1, reviews: 190, sold: 16, dealCap: 20, express: true,
    variants: [v('Paisley', 'نقشة', '#1D4ED8'), v('Grey', 'رمادي', '#9CA3AF')], status: 'Published',
  },
];

export const COUPONS: Record<string, Coupon> = {
  WELCOME10: { code: 'WELCOME10', type: 'pct', value: 10, min: 0, countries: ['AE', 'SA', 'IN'], label: { en: '10% off your order', ar: 'خصم 10% على طلبك' } },
  FLAT50: { code: 'FLAT50', type: 'fix', value: 50, min: 300, countries: ['AE', 'SA'], label: { en: '50 off orders over 300', ar: 'خصم 50 للطلبات فوق 300' } },
  FREESHIP: { code: 'FREESHIP', type: 'ship', value: 0, min: 0, countries: ['AE', 'SA', 'IN'], label: { en: 'Free standard delivery', ar: 'توصيل عادي مجاني' } },
};

const r = (productId: string, ae: string, aa: string, stars: number, te: string, ta: string, xe: string, xa: string, date: string, approved = true): Review =>
  ({ productId, author: { en: ae, ar: aa }, stars, title: { en: te, ar: ta }, text: { en: xe, ar: xa }, date, approved });

export const REVIEWS: Review[] = [
  r('p1', 'Sara K.', 'سارة ك.', 5, 'My morning ritual now', 'أصبح طقسي الصباحي', 'The dripper holds heat well and the grinder is easy to adjust. Coffee tastes cleaner than my machine.', 'المقطّر يحافظ على الحرارة والمطحنة سهلة الضبط. القهوة أنقى من آلتي.', '21 Nov 2026'),
  r('p1', 'Omar A.', 'عمر أ.', 4, 'Great kit, grinder is slow', 'طقم رائع والمطحنة بطيئة', 'Everything is well made. Hand grinding takes a minute but the result is worth it.', 'كل شيء متقن الصنع. الطحن اليدوي يأخذ دقيقة لكن النتيجة تستحق.', '14 Nov 2026'),
  r('p3', 'Layla M.', 'ليلى م.', 5, 'Softer after every wash', 'أنعم بعد كل غسلة', 'Exactly what we wanted for the sofa. The oat colour is warm and neutral.', 'تمامًا ما أردناه للكنبة. اللون الشوفاني دافئ ومحايد.', '18 Nov 2026'),
  r('p5', 'Hessa R.', 'حصة ر.', 5, 'Lasts ages', 'تدوم طويلًا', 'The scent fills the room without being overwhelming. Burned evenly to the end.', 'العطر يملأ الغرفة دون مبالغة. احترقت بشكل متساوٍ حتى النهاية.', '10 Nov 2026'),
  r('p4', 'Arjun P.', 'أرجون ب.', 4, 'Good ANC for the price', 'عزل جيد مقابل السعر', 'Noise cancelling works well on the metro. Case is compact.', 'العزل يعمل جيدًا في المترو. العلبة صغيرة.', '8 Nov 2026'),
  r('p4', 'Anonymous', 'مجهول', 2, 'Held for moderation', 'معلّق للمراجعة', 'This review is waiting for moderation and is not shown publicly.', 'هذا التقييم بانتظار المراجعة ولا يظهر للعامة.', '28 Nov 2026', false),
  r('p12', 'Fatima Z.', 'فاطمة ز.', 4, 'Saved my neck on a 14 h flight', 'أنقذت رقبتي في رحلة 14 ساعة', 'Firm but comfortable. Packs small into its bag.', 'متماسكة ومريحة. تُطوى صغيرة في حقيبتها.', '2 Nov 2026'),
];

export const ORDER_STEPS: Bi[] = [
  { en: 'Order placed', ar: 'تم الطلب' }, { en: 'Payment confirmed', ar: 'تم تأكيد الدفع' }, { en: 'Accepted', ar: 'تم القبول' }, { en: 'Packed', ar: 'تم التغليف' },
  { en: 'Dispatched', ar: 'تم الشحن' }, { en: 'On the way', ar: 'في الطريق' }, { en: 'Delivered', ar: 'تم التسليم' }, { en: 'Completed', ar: 'مكتمل' },
];

export const POLICIES: { title: Bi; body: Bi }[] = [
  { title: { en: 'About Tanglo', ar: 'عن تانجلو' }, body: { en: 'Tanglo is a single-brand store selling curated everyday objects in English and Arabic across the UAE, Saudi Arabia and India.', ar: 'تانجلو متجر بعلامة واحدة يبيع أشياء يومية مختارة بالعربية والإنجليزية في الإمارات والسعودية والهند.' } },
  { title: { en: 'Shipping policy', ar: 'سياسة الشحن' }, body: { en: 'Delivery times and charges are shown per country at checkout. Free standard delivery applies above each country threshold.', ar: 'تظهر مواعيد التوصيل ورسومه لكل دولة عند الدفع. يُطبّق التوصيل العادي المجاني فوق حد كل دولة.' } },
  { title: { en: 'Cancellation policy', ar: 'سياسة الإلغاء' }, body: { en: 'Orders can be cancelled before dispatch. Cash-on-delivery orders can be cancelled before the courier collects them.', ar: 'يمكن إلغاء الطلبات قبل شحنها. طلبات الدفع عند الاستلام يمكن إلغاؤها قبل أن يستلمها المندوب.' } },
  { title: { en: 'Return and refund policy', ar: 'سياسة الإرجاع والاسترداد' }, body: { en: 'Unused items can be returned within 14 days in original packaging. Refunds go back to the original payment method.', ar: 'يمكن إرجاع المنتجات غير المستخدمة خلال 14 يومًا بعبوتها الأصلية. تُعاد المبالغ إلى وسيلة الدفع الأصلية.' } },
  { title: { en: 'Warranty', ar: 'الضمان' }, body: { en: 'Electrical items carry the manufacturer warranty stated on the product page.', ar: 'تحمل المنتجات الكهربائية ضمان الشركة المصنّعة المذكور في صفحة المنتج.' } },
  { title: { en: 'Privacy policy', ar: 'سياسة الخصوصية' }, body: { en: 'We collect only what we need for orders, delivery and support. Marketing messages are sent only with your consent.', ar: 'نجمع فقط ما نحتاجه للطلبات والتوصيل والدعم. لا نرسل الرسائل التسويقية إلا بموافقتك.' } },
  { title: { en: 'Terms and conditions', ar: 'الشروط والأحكام' }, body: { en: 'Placeholder text. Final terms will be supplied by the client and reviewed by legal advisors.', ar: 'نص مؤقت. الشروط النهائية يوفرها العميل ويراجعها المستشارون القانونيون.' } },
];

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const productBySku = (sku: string) => PRODUCTS.find((p) => p.sku.toUpperCase() === sku.trim().toUpperCase());

/** Short SKUs: two-letter category code + running number, e.g. KT-101. */
export const SKU_PREFIX: Record<CategoryId, string> = { kitchen: 'KT', home: 'HM', tech: 'TC', wellness: 'WL', accessories: 'AC' };
export function nextSku(cat: CategoryId, taken: string[] = PRODUCTS.map((p) => p.sku)) {
  const pre = SKU_PREFIX[cat];
  const used = taken.filter((s) => s.startsWith(pre + '-')).map((s) => parseInt(s.slice(pre.length + 1), 10)).filter(Number.isFinite);
  let n = Math.max(100, ...used) + 1;
  while (taken.includes(`${pre}-${n}`)) n++;
  return `${pre}-${n}`;
}
/** Unit price in AED for a country, honouring the country price list set in the admin. */
export const unitAed = (p: Product, cc: CountryCode) => (p.priceBy?.[cc] ? p.priceBy[cc]! / COUNTRIES[cc].fx : p.price);
/** Countries switched on in the admin (Countries & tax). */
export const liveCountries = () => Object.values(COUNTRIES).filter((c) => c.enabled !== false);

export const BANNERS: Banner[] = [
  { id: 'b1', kicker: { en: 'New season', ar: 'موسم جديد' }, title: { en: 'Brew better mornings', ar: 'صباحات أجمل مع كل فنجان' }, sub: { en: 'Pour-over sets and kitchen essentials, up to 21% off', ar: 'أطقم التقطير ومستلزمات المطبخ بخصم حتى 21%' }, image: img(1), to: '/shop?cat=kitchen', bg: '#2453E0', dark: true, countries: ['AE', 'SA', 'IN'], starts: '1 Nov', ends: '31 Dec', status: 'Live', clicks: 4210 },
  { id: 'b2', kicker: { en: 'Home textiles', ar: 'مفروشات المنزل' }, title: { en: 'Linen for slow Sundays', ar: 'كتان لأيام الراحة' }, sub: { en: 'Stonewashed throws, up to 22% off this week', ar: 'بطانيات كتان مغسولة بخصم حتى 22% هذا الأسبوع' }, image: img(3), to: '/shop?cat=home', bg: '#EEE8DF', dark: false, countries: ['AE', 'SA'], starts: '20 Nov', ends: '10 Dec', status: 'Live', clicks: 2875 },
  { id: 'b3', kicker: { en: 'Wellness', ar: 'العناية' }, title: { en: 'Calm, bottled', ar: 'هدوء في عبوة' }, sub: { en: 'Oud and amber candles that burn for 50 hours', ar: 'شموع العود والعنبر تدوم 50 ساعة' }, image: img(5), to: '/shop?cat=wellness', bg: '#2B1B17', dark: true, countries: ['AE', 'SA', 'IN'], starts: '1 Nov', ends: '20 Dec', status: 'Live', clicks: 1934 },
  { id: 'b4', kicker: { en: 'Coming soon', ar: 'قريبًا' }, title: { en: 'Gifts for Eid', ar: 'هدايا العيد' }, sub: { en: 'Curated gift sets, wrapped and ready', ar: 'أطقم هدايا مختارة ومغلفة وجاهزة' }, image: img(11), to: '/shop', bg: '#4C1D95', dark: true, countries: ['AE'], starts: '6 Dec', ends: '20 Dec', status: 'Scheduled', clicks: 0 },
];
/** Products visible on the storefront (drafts and scheduled items stay hidden). */
export const live = () => PRODUCTS.filter((p) => p.status === 'Published');
