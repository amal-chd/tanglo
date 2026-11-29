import { useShop } from '../store/shop';
import type { Lang } from './types';

const en = {
  // chrome
  home: 'Home', all: 'All', categories: 'Categories', shopByDept: 'Shop by department', wishlist: 'Wishlist', cart: 'Cart', account: 'Account',
  search: 'Search products and brands', searchBtn: 'Search', allCategories: 'All categories', trackOrder: 'Track order', help: 'Help',
  deliverTo: 'Deliver to', signedIn: 'Hello, Demo', freeShipBar: 'Free delivery over {f} · 14-day returns · Cash on delivery available',
  deals: 'Deals', newIn: 'New arrivals', bestsellers: 'Bestsellers', shopNow: 'Shop now', seeAll: 'See all', viewAll: 'View all',
  // home
  heroKicker1: 'New season', hero1: 'Brew better mornings', hero1sub: 'Pour-over sets and kitchen essentials from {p}',
  heroKicker2: 'Home textiles', hero2: 'Linen for slow Sundays', hero2sub: 'Stonewashed throws, up to 22% off this week',
  heroKicker3: 'Wellness', hero3: 'Calm, bottled', hero3sub: 'Oud and amber candles that burn for 50 hours',
  todayDeals: "Today's featured deals", endsIn: 'Ends in', soldOf: 'Sold {a}/{b}', trending: 'Trending this week',
  tabBest: 'Best seller', tabNew: 'New products', tabSale: 'On sale', promoA: 'Get rewarded', promoAt: 'Save up to 34% on travel comfort',
  promoB: 'New arrivals', promoBt: 'Desk sets for focused work', promoC: 'Top seller', promoCt: 'Linen that softens every wash',
  collection: 'New collection', bigPromo: 'Up to 30% off', bigPromo2: 'Instant discount', bigPromoSub: 'Use code WELCOME10 at checkout. Valid in UAE, KSA and India.',
  newsletter: 'Get offers before everyone else', newsletterSub: 'Weekly deals and new arrivals. Unsubscribe any time.', emailPh: 'Your email address', subscribe: 'Subscribe', subscribed: 'Subscribed. Check your inbox (demo).',
  trust1: 'Free delivery', trust1s: 'On orders over {f}', trust2: 'Easy returns', trust2s: '14 days, no questions', trust3: 'Secure payment', trust3s: 'Card or cash on delivery', trust4: 'Live support', trust4s: 'Chat, email and WhatsApp',
  reviewsTitle: 'What customers say',
  // product
  add: 'Add', addToCart: 'Add to cart', buyNow: 'Buy now', inStock: 'In stock', outStock: 'Not available in your country', onlyLeft: 'Only {n} left',
  youSave: 'You save {a} ({p}%)', taxNote: '{t} added at checkout', color: 'Option', qty: 'Quantity', orderBy: 'Order now to get it by {d}',
  description: 'Product description', specs: 'Specifications', inBox: "What's in the box", inBoxText: 'Product, quick-start guide, warranty card',
  customerReviews: 'Customer reviews', basedOn: 'Based on {n} reviews', faq: 'Frequently asked questions', related: 'Related products',
  verified: 'Verified purchase', writeReview: 'Write a review', moderated: 'Reviews are published after moderation.',
  express: 'Express', freeDelivery: 'Free delivery', newTag: 'NEW', ratings: 'ratings', sku: 'SKU', share: 'Share',
  faqQ1: 'How long does delivery take?', faqA1: 'Standard delivery takes {d}. Express delivery is shown at checkout when available.',
  faqQ2: 'Can I return this item?', faqA2: 'Yes. Unused items in original packaging can be returned within 14 days from My orders.',
  faqQ3: 'Can I pay cash on delivery?', faqA3: 'Cash on delivery is available in the UAE and Saudi Arabia for orders up to {m}.',
  // listing
  results: '{n} results', filters: 'Filters', sort: 'Sort by', popular: 'Most popular', latest: 'Newest', plow: 'Price: low to high', phigh: 'Price: high to low', rating: 'Top rated',
  price: 'Price', maxPrice: 'Up to {p}', availability: 'Availability', inStockOnly: 'In stock only', brands: 'Brands', clear: 'Clear all', showResults: 'Show {n} results', noResults: 'No products match these filters in your country.',
  // cart & checkout
  yourCart: 'Your cart', emptyCart: 'Your cart is empty', emptyCartSub: 'Browse deals and add something you love.', continue: 'Continue shopping', remove: 'Remove', saveLater: 'Move to wishlist',
  coupon: 'Coupon code', apply: 'Apply', couponHint: 'Try WELCOME10, FLAT50 (orders over 300) or FREESHIP.', couponBad: 'This code is not recognised.', couponCountry: 'This code is not valid in your country.', couponMin: 'Add items worth {m} to use this code.',
  orderSummary: 'Order summary', subtotal: 'Subtotal', discount: 'Discount', delivery: 'Delivery', tax: 'Tax', total: 'Total', free: 'Free', checkout: 'Checkout', secureCheckout: 'Secure checkout',
  deliveryOption: 'Delivery option', standard: 'Standard', expressDelivery: 'Express', freeOver: 'Free over {f}',
  stepAddress: 'Address', stepDelivery: 'Delivery', stepPayment: 'Payment', contactDetails: 'Contact and delivery address', guest: 'Checking out as guest', signInFaster: 'Sign in for faster checkout',
  fullName: 'Full name', phone: 'Mobile number', email: 'Email', city: 'City', area: 'Area', street: 'Street, building and flat', payment: 'Payment method',
  card: 'Credit or debit card', cardNote: 'Processed by Stripe (test mode). Use 4242 4242 4242 4242. No real charge.', cod: 'Cash on delivery', codNote: 'Pay the courier in cash when your order arrives.', codNo: 'Not available for this country or order value.',
  placeOrder: 'Place order', required: 'Please complete: {f}', stockChanged: 'Quantity for {p} is no longer available.',
  thanks: 'Thank you, your order is confirmed', orderNo: 'Order number', confirmEmail: 'We sent a confirmation to {e} (demo).', trackYour: 'Track your order', viewOrders: 'View my orders',
  pricesUpdated: 'Prices updated for {c}', pricesUpdatedSub: 'Prices, tax and delivery were recalculated. Items not sold in this country were removed from your cart.', reviewCart: 'Review cart', gotIt: 'Got it',
  // account
  myOrders: 'My orders', invoices: 'Invoices', returns: 'Returns and refunds', addresses: 'Addresses', profile: 'Profile', privacy: 'Privacy and data', signOut: 'Sign out',
  requestReturn: 'Request return', returnRequested: 'Return requested. We will confirm the pickup by message.', viewInvoice: 'View invoice', noReturns: 'You have no return or refund requests.',
  marketing: 'Offers and news', marketingSub: 'Email and WhatsApp. Off unless you opt in.', analytics: 'Usage analytics', analyticsSub: 'Helps us improve the store. Switch off any time.',
  exportData: 'Export my data', deleteAccount: 'Delete my account', requestLogged: 'Request logged (demo).', save: 'Save changes', saved: 'Saved', defaultAddress: 'Default address', addAddress: 'Add address',
  // help
  helpCentre: 'Help centre', contactUs: 'Contact us', message: 'How can we help?', send: 'Send message', ticketSent: 'Message received. Your ticket number is {t}.', policies: 'Policies',
  // footer
  company: 'Company', about: 'About Tanglo', careers: 'Careers', customerService: 'Customer service', shipping: 'Shipping policy', returnsPolicy: 'Return and refund policy', terms: 'Terms and conditions', privacyPolicy: 'Privacy policy',
  demoNote: 'Demo preview with sample data. No real orders or payments.', photos: 'Product photos from Pexels (free to use).', rights: '© 2026 Tanglo. All rights reserved.',
  added: 'Added to cart', wishAdded: 'Saved to wishlist', wishRemoved: 'Removed from wishlist', exceeds: 'That quantity is more than we have in stock.',
  admin: 'Admin panel',
  reviewThanks: 'Thanks! Your review will appear after moderation.', yourRating: 'Your rating', reviewTitlePh: 'Sum it up in a few words', reviewTextPh: 'What did you like or dislike?', submitReview: 'Submit review', cancel: 'Cancel',
  allProducts: 'All products', shopByCategory: 'Shop by category', soldOut: 'Out of stock', notSold: 'Not sold here', returnReason: 'Reason for return', subject: 'Subject',
  rDamaged: 'Arrived damaged', rWrong: 'Wrong item sent', rChanged: 'Changed my mind', rNotDesc: 'Not as described', sendRequest: 'Send request', returnStatus: 'Under review',
};

type Dict = typeof en;

const ar: Dict = {
  home: 'الرئيسية', all: 'الكل', categories: 'الفئات', shopByDept: 'تسوق حسب القسم', wishlist: 'المفضلة', cart: 'السلة', account: 'حسابي',
  search: 'ابحث عن منتجات وعلامات', searchBtn: 'بحث', allCategories: 'كل الفئات', trackOrder: 'تتبع الطلب', help: 'المساعدة',
  deliverTo: 'التوصيل إلى', signedIn: 'مرحبًا، ضيف', freeShipBar: 'توصيل مجاني فوق {f} · إرجاع خلال 14 يومًا · الدفع عند الاستلام متاح',
  deals: 'العروض', newIn: 'وصل حديثًا', bestsellers: 'الأكثر مبيعًا', shopNow: 'تسوق الآن', seeAll: 'عرض الكل', viewAll: 'عرض الكل',
  heroKicker1: 'موسم جديد', hero1: 'صباحات أجمل بقهوة أفضل', hero1sub: 'أطقم التقطير ومستلزمات المطبخ ابتداءً من {p}',
  heroKicker2: 'مفروشات المنزل', hero2: 'كتان لأيام الأحد الهادئة', hero2sub: 'بطانيات كتان مغسولة بخصم يصل إلى 22% هذا الأسبوع',
  heroKicker3: 'العناية', hero3: 'هدوء في زجاجة', hero3sub: 'شموع العود والعنبر تدوم 50 ساعة',
  todayDeals: 'عروض اليوم المميزة', endsIn: 'تنتهي خلال', soldOf: 'بيع {a}/{b}', trending: 'الأكثر رواجًا هذا الأسبوع',
  tabBest: 'الأكثر مبيعًا', tabNew: 'منتجات جديدة', tabSale: 'عليها خصم', promoA: 'وفّر أكثر', promoAt: 'خصم يصل إلى 34% على راحة السفر',
  promoB: 'وصل حديثًا', promoBt: 'أطقم مكتب لعمل أكثر تركيزًا', promoC: 'الأعلى مبيعًا', promoCt: 'كتان يزداد نعومة مع كل غسلة',
  collection: 'مجموعة جديدة', bigPromo: 'خصم حتى 30%', bigPromo2: 'خصم فوري', bigPromoSub: 'استخدم الكود WELCOME10 عند الدفع. صالح في الإمارات والسعودية والهند.',
  newsletter: 'احصل على العروض قبل الجميع', newsletterSub: 'عروض أسبوعية ومنتجات جديدة. يمكنك إلغاء الاشتراك في أي وقت.', emailPh: 'بريدك الإلكتروني', subscribe: 'اشترك', subscribed: 'تم الاشتراك. تحقق من بريدك (تجريبي).',
  trust1: 'توصيل مجاني', trust1s: 'للطلبات فوق {f}', trust2: 'إرجاع سهل', trust2s: 'خلال 14 يومًا', trust3: 'دفع آمن', trust3s: 'بطاقة أو الدفع عند الاستلام', trust4: 'دعم مباشر', trust4s: 'دردشة وبريد وواتساب',
  reviewsTitle: 'ماذا يقول العملاء',
  add: 'أضف', addToCart: 'أضف إلى السلة', buyNow: 'اشترِ الآن', inStock: 'متوفر', outStock: 'غير متوفر في دولتك', onlyLeft: 'بقي {n} فقط',
  youSave: 'وفّرت {a} ({p}%)', taxNote: '{t} تُضاف عند الدفع', color: 'الخيار', qty: 'الكمية', orderBy: 'اطلب الآن ليصلك بحلول {d}',
  description: 'وصف المنتج', specs: 'المواصفات', inBox: 'محتويات العلبة', inBoxText: 'المنتج، دليل البدء السريع، بطاقة الضمان',
  customerReviews: 'تقييمات العملاء', basedOn: 'بناءً على {n} تقييم', faq: 'الأسئلة الشائعة', related: 'منتجات ذات صلة',
  verified: 'شراء موثّق', writeReview: 'اكتب تقييمًا', moderated: 'تُنشر التقييمات بعد المراجعة.',
  express: 'سريع', freeDelivery: 'توصيل مجاني', newTag: 'جديد', ratings: 'تقييم', sku: 'رمز المنتج', share: 'مشاركة',
  faqQ1: 'كم يستغرق التوصيل؟', faqA1: 'يستغرق التوصيل العادي {d}. يظهر التوصيل السريع عند الدفع إذا كان متاحًا.',
  faqQ2: 'هل يمكنني إرجاع هذا المنتج؟', faqA2: 'نعم. يمكن إرجاع المنتجات غير المستخدمة بعبوتها الأصلية خلال 14 يومًا من طلباتي.',
  faqQ3: 'هل يمكنني الدفع عند الاستلام؟', faqA3: 'الدفع عند الاستلام متاح في الإمارات والسعودية للطلبات حتى {m}.',
  results: '{n} نتيجة', filters: 'الفلاتر', sort: 'ترتيب حسب', popular: 'الأكثر شيوعًا', latest: 'الأحدث', plow: 'السعر: من الأقل', phigh: 'السعر: من الأعلى', rating: 'الأعلى تقييمًا',
  price: 'السعر', maxPrice: 'حتى {p}', availability: 'التوفر', inStockOnly: 'المتوفر فقط', brands: 'العلامات', clear: 'مسح الكل', showResults: 'عرض {n} نتيجة', noResults: 'لا توجد منتجات تطابق هذه الفلاتر في دولتك.',
  yourCart: 'سلتك', emptyCart: 'سلتك فارغة', emptyCartSub: 'تصفح العروض وأضف ما يعجبك.', continue: 'متابعة التسوق', remove: 'إزالة', saveLater: 'نقل إلى المفضلة',
  coupon: 'كود الخصم', apply: 'تطبيق', couponHint: 'جرّب WELCOME10 أو FLAT50 (للطلبات فوق 300) أو FREESHIP.', couponBad: 'هذا الكود غير معروف.', couponCountry: 'هذا الكود غير صالح في دولتك.', couponMin: 'أضف منتجات بقيمة {m} لاستخدام هذا الكود.',
  orderSummary: 'ملخص الطلب', subtotal: 'المجموع الفرعي', discount: 'الخصم', delivery: 'التوصيل', tax: 'الضريبة', total: 'الإجمالي', free: 'مجاني', checkout: 'إتمام الشراء', secureCheckout: 'دفع آمن',
  deliveryOption: 'خيار التوصيل', standard: 'عادي', expressDelivery: 'سريع', freeOver: 'مجاني فوق {f}',
  stepAddress: 'العنوان', stepDelivery: 'التوصيل', stepPayment: 'الدفع', contactDetails: 'بيانات التواصل وعنوان التوصيل', guest: 'الشراء كضيف', signInFaster: 'سجّل الدخول لإتمام أسرع',
  fullName: 'الاسم الكامل', phone: 'رقم الجوال', email: 'البريد الإلكتروني', city: 'المدينة', area: 'المنطقة', street: 'الشارع والمبنى والشقة', payment: 'طريقة الدفع',
  card: 'بطاقة ائتمان أو خصم', cardNote: 'تتم المعالجة عبر Stripe (وضع الاختبار). استخدم 4242 4242 4242 4242. لا يتم خصم أي مبلغ.', cod: 'الدفع عند الاستلام', codNote: 'ادفع للمندوب نقدًا عند وصول طلبك.', codNo: 'غير متاح لهذه الدولة أو قيمة الطلب.',
  placeOrder: 'تأكيد الطلب', required: 'يرجى تعبئة: {f}', stockChanged: 'الكمية المطلوبة من {p} لم تعد متوفرة.',
  thanks: 'شكرًا لك، تم تأكيد طلبك', orderNo: 'رقم الطلب', confirmEmail: 'أرسلنا تأكيدًا إلى {e} (تجريبي).', trackYour: 'تتبع طلبك', viewOrders: 'عرض طلباتي',
  pricesUpdated: 'تم تحديث الأسعار لـ {c}', pricesUpdatedSub: 'أُعيد حساب الأسعار والضريبة والتوصيل. أُزيلت من سلتك المنتجات غير المتوفرة في هذه الدولة.', reviewCart: 'مراجعة السلة', gotIt: 'حسنًا',
  myOrders: 'طلباتي', invoices: 'الفواتير', returns: 'الإرجاع والاسترداد', addresses: 'العناوين', profile: 'الملف الشخصي', privacy: 'الخصوصية والبيانات', signOut: 'تسجيل الخروج',
  requestReturn: 'طلب إرجاع', returnRequested: 'تم طلب الإرجاع. سنؤكد موعد الاستلام برسالة.', viewInvoice: 'عرض الفاتورة', noReturns: 'لا توجد لديك طلبات إرجاع أو استرداد.',
  marketing: 'العروض والأخبار', marketingSub: 'بريد وواتساب. معطّل ما لم توافق.', analytics: 'تحليلات الاستخدام', analyticsSub: 'يساعدنا على تحسين المتجر. يمكنك إيقافه في أي وقت.',
  exportData: 'تصدير بياناتي', deleteAccount: 'حذف حسابي', requestLogged: 'تم تسجيل الطلب (تجريبي).', save: 'حفظ التغييرات', saved: 'تم الحفظ', defaultAddress: 'العنوان الافتراضي', addAddress: 'إضافة عنوان',
  helpCentre: 'مركز المساعدة', contactUs: 'تواصل معنا', message: 'كيف يمكننا مساعدتك؟', send: 'إرسال الرسالة', ticketSent: 'تم استلام رسالتك. رقم التذكرة {t}.', policies: 'السياسات',
  company: 'الشركة', about: 'عن تانجلو', careers: 'الوظائف', customerService: 'خدمة العملاء', shipping: 'سياسة الشحن', returnsPolicy: 'سياسة الإرجاع والاسترداد', terms: 'الشروط والأحكام', privacyPolicy: 'سياسة الخصوصية',
  demoNote: 'نسخة تجريبية ببيانات نموذجية. لا توجد طلبات أو مدفوعات حقيقية.', photos: 'صور المنتجات من Pexels (مجانية الاستخدام).', rights: '© 2026 تانجلو. جميع الحقوق محفوظة.',
  added: 'أُضيف إلى السلة', wishAdded: 'أُضيف إلى المفضلة', wishRemoved: 'أُزيل من المفضلة', exceeds: 'هذه الكمية أكبر من المتوفر في المخزون.',
  admin: 'لوحة الإدارة',
  reviewThanks: 'شكرًا! سيظهر تقييمك بعد المراجعة.', yourRating: 'تقييمك', reviewTitlePh: 'لخّص رأيك في كلمات', reviewTextPh: 'ما الذي أعجبك أو لم يعجبك؟', submitReview: 'إرسال التقييم', cancel: 'إلغاء',
  allProducts: 'كل المنتجات', shopByCategory: 'تسوق حسب الفئة', soldOut: 'نفد المخزون', notSold: 'غير متاح هنا', returnReason: 'سبب الإرجاع', subject: 'الموضوع',
  rDamaged: 'وصل تالفًا', rWrong: 'منتج خاطئ', rChanged: 'غيّرت رأيي', rNotDesc: 'لا يطابق الوصف', sendRequest: 'إرسال الطلب', returnStatus: 'قيد المراجعة',
};

export const dict: Record<Lang, Dict> = { en, ar };
export type TKey = keyof Dict;

export function translate(lang: Lang, key: TKey, vars?: Record<string, string | number>) {
  let s: string = dict[lang][key] ?? dict.en[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}

/** Hook: translation function bound to the current storefront language. */
export function useT() {
  const lang = useShop((s) => s.lang);
  return (key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars);
}
