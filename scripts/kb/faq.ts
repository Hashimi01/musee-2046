/**
 * Informations pratiques du musée, écrites à la main dans les trois langues.
 * Uniquement des faits déjà présents sur le site (rien d'inventé : pas d'horaires, pas de prix).
 * Port Musée 2046 : mêmes entrées que vallomar ; textes de fiction, accessibilité, hors ligne, frise (→ le chemin)
 * et musée corrigés pour décrire NOTRE musée (5 salles, 25 œuvres, interface en français).
 */
export interface FaqEntry {
  id: string;
  url: string;
  /** mots-clés (FR normalisables) qui aident la recherche, quelle que soit la langue de la question */
  keywords: string;
  fr: [string, string];
  en: [string, string];
  ar: [string, string];
}

export const faq: FaqEntry[] = [
  {
    id: 'faq-reserver',
    url: '/reservations',
    keywords: 'reserver reservation reserve billet place creneau visite guidee inscrire prenom gratuit',
    fr: ['Réserver une visite guidée', "Les visites guidées se réservent sur la page Réservations : choisissez un créneau, indiquez un prénom ou un pseudonyme et le nombre de places (6 au maximum par réservation). Aucun paiement, aucun compte. La réservation a besoin d'Internet."],
    en: ['Booking a guided tour', 'Guided tours are booked on the Bookings page: pick a slot, give a first name or nickname and the number of places (6 at most per booking). No payment, no account. Booking needs an Internet connection.'],
    ar: ['حجز جولة مصحوبة', 'تُحجز الجولات المصحوبة من صفحة الحجوزات: اختر موعدًا واكتب اسمًا أولًا أو اسمًا مستعارًا وعدد الأماكن (6 على الأكثر في الحجز الواحد). لا دفع ولا حساب. الحجز يحتاج إلى الإنترنت.'],
  },
  {
    id: 'faq-verifier',
    url: '/reservations/S-2030-SAM-14/verifier',
    keywords: 'verifier verification places libres chiffre confiance data detective doublon anomalie calcul',
    fr: ['Vérifier le nombre de places libres (Data Detective)', "Chaque nombre de places libres peut être vérifié : on voit les réservations utilisées, la règle de calcul, et on peut rejouer une anomalie (une réservation comptée deux fois)."],
    en: ['Checking the number of free places (Data Detective)', 'Every free-places number can be checked: you see the bookings used, the calculation rule, and you can replay an anomaly (a booking counted twice).'],
    ar: ['التحقق من عدد الأماكن الشاغرة (Data Detective)', 'يمكن التحقق من كل رقم للأماكن الشاغرة: ترى الحجوزات المستعملة وقاعدة الحساب، ويمكنك إعادة عرض خلل (حجز محسوب مرتين).'],
  },
  {
    id: 'faq-fiction',
    url: '/',
    keywords: 'vrai faux reel fiction imagine invente futur imagine fait reel 2026 speculatif',
    fr: ["Ce qui est vrai, ce qui est imaginé","Les œuvres datées jusqu'en 2023 racontent des faits réels, sourcés sur leur cartel. Les œuvres de 2034 à 2046 sont des futurs imaginés : leur cartel commence par « Nous imaginons » et elles portent l'étiquette « Futur imaginé »."],
    en: ["What is real, what is imagined","Exhibits dated up to 2023 tell real, sourced facts. Exhibits from 2034 to 2046 are imagined futures: their label starts with “We imagine” and they are tagged “Futur imaginé”."],
    ar: ["ما هو حقيقي وما هو متخيَّل","المعروضات المؤرخة حتى 2023 تروي وقائع حقيقية موثقة على بطاقتها. أما معروضات 2034 إلى 2046 فهي مستقبل متخيَّل: تبدأ بطاقتها بعبارة «نتخيل» وتحمل وسم «Futur imaginé»."],
  },
  {
    id: 'faq-accessibilite',
    url: '/copilote',
    keywords: 'accessibilite handicap clavier contraste animation lecteur ecran voix malvoyant',
    fr: ["Accessibilité du musée","Le musée se visite entièrement au clavier, le focus est toujours visible, et un bouton coupe les animations. Les réponses des guides sont annoncées aux lecteurs d'écran. Ce guide peut lire ses réponses à voix haute avec la synthèse vocale du navigateur."],
    en: ["Museum accessibility","The museum can be visited entirely with the keyboard, focus is always visible, and a button turns animations off. The guides' answers are announced to screen readers. This guide can read its answers aloud with the browser's speech synthesis."],
    ar: ["سهولة الوصول في المتحف","يمكن زيارة المتحف كاملًا بلوحة المفاتيح، والتركيز ظاهر دائمًا، وزر يوقف الحركة. تُعلَن إجابات المرشدين لقارئات الشاشة، ويستطيع هذا المرشد قراءة إجاباته بصوت عالٍ عبر قارئ المتصفح."],
  },
  {
    id: 'faq-donnees',
    url: '/assistant',
    keywords: 'donnees personnelles vie privee confidentialite traceur compte publicite question stocke',
    fr: ['Données personnelles', "Le musée ne demande aucun compte et n'a ni publicité ni traceur. Les questions posées au guide restent sur votre appareil : elles ne sont ni envoyées, ni enregistrées."],
    en: ['Personal data', 'The museum needs no account and has no ads or trackers. Questions asked to the guide stay on your device: they are neither sent nor stored.'],
    ar: ['البيانات الشخصية', 'لا يطلب المتحف أي حساب، ولا إعلانات ولا متتبعات. الأسئلة التي تطرحها على المرشد تبقى على جهازك: لا تُرسل ولا تُحفظ.'],
  },
  {
    id: 'faq-hors-ligne',
    url: '/assistant',
    keywords: 'hors ligne internet connexion reseau sans mode avion offline guide assistant fonctionne',
    fr: ["Utiliser le guide sans Internet","Après une première visite en ligne de cette page, le guide fonctionne sans connexion : la base locale et la page sont gardées sur l'appareil. La réservation et le Concierge IA ont besoin du réseau."],
    en: ["Using the guide without Internet","After one online visit to this page, the guide works without a connection: the local base and the page are kept on the device. Booking and the AI Concierge need the network."],
    ar: ["استعمال المرشد دون إنترنت","بعد زيارة أولى متصلة لهذه الصفحة، يعمل المرشد دون اتصال: تُحفظ القاعدة المحلية والصفحة على الجهاز. الحجز ومرشد الذكاء الاصطناعي يحتاجان إلى الشبكة."],
  },
  {
    id: 'faq-concierge',
    url: '/mcp',
    keywords: 'concierge ia mcp serveur claude chatgpt agent outil intelligence artificielle',
    fr: ['Le Concierge IA (serveur MCP)', "Le musée expose un serveur MCP : un assistant comme Claude ou ChatGPT peut chercher des œuvres, lister les visites et réserver avec confirmation. Il a besoin d'Internet."],
    en: ['The AI Concierge (MCP server)', 'The museum exposes an MCP server: an assistant such as Claude or ChatGPT can search exhibits, list tours and book with confirmation. It needs the Internet.'],
    ar: ['مرشد الذكاء الاصطناعي (خادم MCP)', 'يوفر المتحف خادم MCP: يستطيع مساعد مثل Claude أو ChatGPT البحث في المعروضات وعرض الجولات والحجز مع تأكيد. يحتاج إلى الإنترنت.'],
  },
  {
    id: 'faq-frise',
    url: '/',
    keywords: 'frise chronologique annee date quand chronologie periode epoque chemin ordre parcours',
    fr: ["Le chemin, de 2006 à 2046","Sur l'accueil, un chemin lumineux traverse les cinq salles dans l'ordre des années, de 2006 à 2046."],
    en: ["The path, from 2006 to 2046","On the home page, a glowing path crosses the five rooms in order of years, from 2006 to 2046."],
    ar: ["المسار من 2006 إلى 2046","في الصفحة الرئيسية يعبر مسار مضيء القاعات الخمس بترتيب السنوات، من 2006 إلى 2046."],
  },
  {
    id: 'faq-musee',
    url: '/',
    keywords: 'musee virtuel ouvert horaire adresse ou entrer visiter acces nuit info maurinight',
    fr: ["Le musée","C'est un musée virtuel : il se visite depuis un navigateur, à tout moment, sans billet. Cinq salles (Soigner, Explorer, Préserver, Comprendre, Partager), 25 œuvres de 2006 à 2046."],
    en: ["The museum","It is a virtual museum: you visit it in a browser, at any time, without a ticket. Five rooms (Healing, Exploring, Preserving, Understanding, Sharing), 25 exhibits from 2006 to 2046."],
    ar: ["المتحف","إنه متحف افتراضي: يُزار من المتصفح في أي وقت ودون تذكرة. خمس قاعات (العلاج، الاستكشاف، الحفاظ، الفهم، المشاركة) و25 معروضًا من 2006 إلى 2046."],
  },
];
