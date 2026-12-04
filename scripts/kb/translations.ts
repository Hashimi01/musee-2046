/**
 * Traductions courtes (EN / AR) utilisées par le guide hors ligne.
 * Les textes complets des œuvres restent en français (comme sur le site) ;
 * le guide compose ses réponses anglaises et arabes avec ces titres et résumés.
 * Écrites à la main, une fois, au moment du build : aucune traduction automatique à l'exécution.
 * Port Musée 2046 : même format que vallomar/scripts/kb/translations.ts, réécrit pour NOS 25 œuvres
 * (src/data/exhibits.json), nos 5 salles et nos visites (src/lib/legacy.ts).
 */
export const exhibitI18n: Record<string, { en: [string, string]; ar: [string, string] }> = {
  'vaccin-hpv': {
    en: ['A vaccine against a cancer', 'In 2006 the first vaccine against the human papillomavirus is approved. It protects against the viruses behind most cervical cancers.'],
    ar: ['لقاح ضد سرطان', 'في 2006 يُعتمد أول لقاح ضد فيروس الورم الحليمي البشري، ويحمي من الفيروسات المسببة لمعظم سرطانات عنق الرحم.'],
  },
  crispr: {
    en: ['CRISPR gene scissors', 'Emmanuelle Charpentier and Jennifer Doudna show that CRISPR-Cas9 can cut DNA at a chosen place. They win the 2020 Nobel Prize in Chemistry.'],
    ar: ['المقص الجيني كريسبر', 'إيمانويل شاربنتييه وجنيفر داودنا تثبتان أن كريسبر-كاس9 يقص الحمض النووي في موضع محدد، وتنالان جائزة نوبل في الكيمياء 2020.'],
  },
  'vaccins-arn': {
    en: ['Vaccines in less than a year', 'Against Covid-19, the first messenger RNA vaccines are approved less than a year after the virus was identified, thanks to decades of quiet research.'],
    ar: ['لقاحات في أقل من سنة', 'في مواجهة كوفيد-19 تُعتمد أولى لقاحات الحمض النووي الريبي المرسال بعد أقل من سنة من تحديد الفيروس، بفضل عقود من البحث.'],
  },
  'vaccin-paludisme': {
    en: ['The first malaria vaccine', 'In 2021 the World Health Organization recommends a malaria vaccine for children for the first time. The disease still kills hundreds of thousands of children each year.'],
    ar: ['أول لقاح ضد الملاريا', 'في 2021 توصي منظمة الصحة العالمية لأول مرة بلقاح ضد الملاريا للأطفال. ما يزال المرض يقتل مئات الآلاف من الأطفال كل سنة.'],
  },
  'paludisme-recul': {
    en: ['Malaria in retreat', 'We imagine that by 2038 vaccines, bed nets and rapid tests have pushed malaria back in many countries.'],
    ar: ['تراجع الملاريا', 'نتخيل أنه في 2038 دفعت اللقاحات والناموسيات والفحوص السريعة الملاريا إلى التراجع في بلدان كثيرة.'],
  },
  curiosity: {
    en: ['A laboratory on wheels on Mars', 'The Curiosity rover lands on Mars in August 2012 and finds traces of ancient lakes where life could have existed.'],
    ar: ['مختبر يسير على المريخ', 'تهبط المركبة كيوريوسيتي على المريخ في أغسطس 2012 وتجد آثار بحيرات قديمة ربما وُجدت فيها حياة.'],
  },
  'ondes-gravitationnelles': {
    en: ['Hearing the Universe vibrate', 'In September 2015 the LIGO detectors catch gravitational waves for the first time, born from the merger of two black holes, as Einstein predicted.'],
    ar: ['سماع اهتزاز الكون', 'في سبتمبر 2015 تلتقط كاشفات ليغو موجات الجاذبية لأول مرة، ناتجة عن اندماج ثقبين أسودين، كما توقع أينشتاين.'],
  },
  'trou-noir': {
    en: ['The first image of a black hole', 'In 2019 the Event Horizon Telescope publishes the image of the black hole at the heart of galaxy M87, using radio telescopes worldwide as one eye.'],
    ar: ['أول صورة لثقب أسود', 'في 2019 ينشر تلسكوب أفق الحدث صورة الثقب الأسود في قلب مجرة M87، بتلسكوبات راديوية من العالم كله تعمل كعين واحدة.'],
  },
  'james-webb': {
    en: ['A golden mirror towards the dawn of time', 'The James Webb Space Telescope is launched on 25 December 2021. It observes galaxies born a few hundred million years after the Big Bang.'],
    ar: ['مرآة ذهبية نحو فجر الزمن', 'أُطلق تلسكوب جيمس ويب الفضائي في 25 ديسمبر 2021، ويرصد مجرات وُلدت بعد الانفجار العظيم ببضع مئات ملايين السنين.'],
  },
  'pas-sur-mars': {
    en: ['Human footsteps on Mars', 'We imagine that in 2044 an international crew walks on Mars and sets up a first research base.'],
    ar: ['خطوات بشرية على المريخ', 'نتخيل أنه في 2044 يطأ طاقم دولي أرض المريخ ويقيم أول قاعدة بحث.'],
  },
  'grande-muraille-verte': {
    en: ['A green wall across Africa', 'In 2007 the Sahel countries launch the Great Green Wall, a belt of restored land from Dakar to Djibouti. Its pan-African agency is based in Nouakchott.'],
    ar: ['سور أخضر عبر إفريقيا', 'في 2007 تطلق دول الساحل السور الأخضر العظيم، حزام من الأراضي المستصلحة من داكار إلى جيبوتي، ومقر وكالته في نواكشوط.'],
  },
  'accord-paris': {
    en: ['The world signs for the climate', 'In December 2015 almost every country adopts the Paris Agreement and commits to keep warming well below 2 °C.'],
    ar: ['العالم يوقع من أجل المناخ', 'في ديسمبر 2015 تعتمد كل دول العالم تقريبًا اتفاق باريس وتلتزم بإبقاء الاحترار دون درجتين مئويتين.'],
  },
  'solaire-abordable': {
    en: ['Sunlight becomes cheap', 'Between 2010 and 2020 the cost of solar photovoltaic electricity falls by about 85 %, making it one of the cheapest sources of power.'],
    ar: ['الشمس تصبح رخيصة', 'بين 2010 و2020 تنخفض كلفة الكهرباء الشمسية الكهروضوئية بنحو 85 %، فتصبح من أرخص مصادر الكهرباء.'],
  },
  'couche-ozone': {
    en: ['The ozone layer is healing', 'In 2023 the United Nations confirm that the ozone layer is recovering, thanks to the worldwide ban on certain gases.'],
    ar: ['طبقة الأوزون تتعافى', 'في 2023 تؤكد الأمم المتحدة أن طبقة الأوزون في طريقها إلى التعافي بفضل الحظر العالمي لبعض الغازات.'],
  },
  'sahel-reverdi': {
    en: ['The Sahel turns green again', 'We imagine that by 2040 millions of hectares restored along the Great Green Wall feed their people again.'],
    ar: ['الساحل يخضر من جديد', 'نتخيل أنه في 2040 تعود ملايين الهكتارات المستصلحة على طول السور الأخضر لتطعم سكانها.'],
  },
  'boson-higgs': {
    en: ['The particle that gives mass', 'In July 2012 CERN announces the discovery of the Higgs boson, predicted almost fifty years earlier.'],
    ar: ['الجسيم الذي يمنح الكتلة', 'في يوليو 2012 يعلن سيرن اكتشاف بوزون هيغز الذي تُنبئ به قبل نحو خمسين سنة.'],
  },
  alphafold: {
    en: ['The shape of proteins revealed', 'In 2021 the AlphaFold program predicts the 3D shape of proteins with high accuracy; hundreds of millions of structures are then published openly.'],
    ar: ['كشف شكل البروتينات', 'في 2021 يتنبأ برنامج ألفافولد بالشكل الثلاثي الأبعاد للبروتينات بدقة عالية، ثم تُنشر مئات ملايين البنى مجانًا.'],
  },
  'fusion-ignition': {
    en: ['Lighting a small star', 'In December 2022 the US NIF laboratory gets more energy from a fusion reaction than the laser energy sent to the target, for the first time.'],
    ar: ['إشعال نجم صغير', 'في ديسمبر 2022 يحصل مختبر NIF الأمريكي لأول مرة على طاقة من تفاعل اندماج أكبر من طاقة الليزر المرسلة إلى الهدف.'],
  },
  'moitie-connectee': {
    en: ['Half of humanity online', 'By the end of 2018, according to the International Telecommunication Union, more than half of the world uses the Internet.'],
    ar: ['نصف البشرية متصل', 'في نهاية 2018، وفق الاتحاد الدولي للاتصالات، يستخدم أكثر من نصف سكان العالم الإنترنت.'],
  },
  'savoir-langues': {
    en: ['Learning in your own language', 'We imagine that by 2034 every child can follow a good lesson in their mother tongue, including Hassaniya or Pulaar.'],
    ar: ['التعلم بلغتك الأم', 'نتخيل أنه في 2034 يستطيع كل طفل متابعة درس جيد بلغته الأم، ومنها الحسانية أو البولارية.'],
  },
  microcredit: {
    en: ['Lending to the unseen', 'In 2006 Muhammad Yunus and the Grameen Bank win the Nobel Peace Prize for microcredit: small loans that let millions of women start a business.'],
    ar: ['إقراض من لا يراهم أحد', 'في 2006 ينال محمد يونس وبنك غرامين جائزة نوبل للسلام بفضل القروض الصغيرة التي سمحت لملايين النساء ببدء نشاط.'],
  },
  'droit-eau': {
    en: ['Water becomes a right', 'In July 2010 the UN General Assembly recognises access to safe drinking water and sanitation as a human right.'],
    ar: ['الماء يصبح حقًا', 'في يوليو 2010 تعترف الجمعية العامة للأمم المتحدة بالحصول على ماء الشرب والصرف الصحي حقًا من حقوق الإنسان.'],
  },
  malala: {
    en: ['A voice for girls at school', 'In 2014 Malala Yousafzai, aged 17, wins the Nobel Peace Prize for her fight for girls’ education, the youngest laureate ever.'],
    ar: ['صوت من أجل مدرسة البنات', 'في 2014 تنال ملالا يوسفزاي، 17 سنة، جائزة نوبل للسلام لنضالها من أجل تعليم البنات، وهي أصغر فائزة في التاريخ.'],
  },
  'objectifs-2030': {
    en: ['Seventeen goals for everyone', 'In September 2015 the 193 UN member states adopt the Sustainable Development Goals: end poverty and hunger and protect the planet by 2030.'],
    ar: ['سبعة عشر هدفًا للجميع', 'في سبتمبر 2015 تعتمد الدول الأعضاء الـ193 في الأمم المتحدة أهداف التنمية المستدامة: القضاء على الفقر والجوع وحماية الكوكب بحلول 2030.'],
  },
  'faim-zero': {
    en: ['No one is hungry any more', 'We imagine that in 2046 humanity celebrates a year without famine anywhere on Earth.'],
    ar: ['لم يعد أحد جائعًا', 'نتخيل أنه في 2046 تحتفل البشرية بسنة بلا مجاعة في أي مكان على الأرض.'],
  },
};

export const roomI18n: Record<string, { en: string; ar: string }> = {
  sante: { en: 'Healing', ar: 'العلاج' },
  espace: { en: 'Exploring', ar: 'الاستكشاف' },
  climat: { en: 'Preserving', ar: 'الحفاظ' },
  savoir: { en: 'Understanding', ar: 'الفهم' },
  humain: { en: 'Sharing', ar: 'المشاركة' },
};

export const tourI18n: Record<string, { en: [string, string]; ar: [string, string] }> = {
  'le-chemin': {
    en: ['The path: the whole visit', 'The five rooms in museum order, from 2006 to 2046.'],
    ar: ['المسار: الزيارة كاملة', 'القاعات الخمس بترتيب المتحف، من 2006 إلى 2046.'],
  },
  'salle-sante': { en: ['Healing', 'When science gave back years of life.'], ar: ['العلاج', 'حين أعاد العلم سنوات من الحياة.'] },
  'salle-espace': { en: ['Exploring', 'Looking further than our eyes can.'], ar: ['الاستكشاف', 'النظر أبعد مما تستطيع أعيننا.'] },
  'salle-climat': { en: ['Preserving', 'Repairing our common home.'], ar: ['الحفاظ', 'إصلاح بيتنا المشترك.'] },
  'salle-savoir': { en: ['Understanding', 'The ideas that changed what is possible.'], ar: ['الفهم', 'الأفكار التي غيّرت حدود الممكن.'] },
  'salle-humain': { en: ['Sharing', 'Progress measured in lives, not machines.'], ar: ['المشاركة', 'تقدم يُقاس بالأرواح لا بالآلات.'] },
};
