import { Locale } from "../strings";
export type Article = {
  id: string;
  category: "food" | "education";
  version: number;
  sources: string[];
  publisher: string;
  sourceTitle: string;
  checkedAt: string;
  publication: {
    basis: "published-guidance";
    version: number;
    enabled: boolean;
  };
  translations: Record<Locale, { title: string; body: string }>;
};
export const articles: Article[] = [
  {
    id: "shared-meals",
    publisher: "Diabetes UK",
    sourceTitle: "Meal planning for diabetes",
    category: "food",
    version: 2,
    sources: [
      "https://www.diabetes.org.uk/living-with-diabetes/eating/meal-plans/meal-planning-for-diabetes",
    ],
    publication: { basis: "published-guidance", version: 2, enabled: true },
    checkedAt: "2026-12-02",
    translations: {
      en: {
        title: "Planning shared meals",
        body: "Plan meals with your family and include familiar healthy favourites. Check what is already at home, plan the week, and shop with a list. A shared plan can make shopping and cooking easier. Ask your care team how it fits your treatment.",
      },
      ur: {
        title: "مشترکہ کھانے کی منصوبہ بندی",
        body: "گھر والوں کے ساتھ کھانوں کا منصوبہ بنائیں اور پسندیدہ صحت بخش کھانے شامل کریں۔ پہلے گھر میں موجود چیزیں دیکھیں، ہفتے کا منصوبہ بنائیں اور فہرست کے ساتھ خریداری کریں۔ مشترکہ منصوبہ خریداری اور پکانے میں آسانی پیدا کرتا ہے۔ اپنی طبی ٹیم سے علاج کے مطابق رہنمائی لیں۔",
      },
      sd: {
        title: "گڏيل کاڌن جي رٿابندي",
        body: "گهر وارن سان کاڌن جي رٿ ٺاهيو ۽ پسنديده صحتمند کاڌا شامل ڪريو. پهرين گهر ۾ موجود شيون ڏسو، هفتي جي رٿ ٺاهيو ۽ فهرست سان خريداري ڪريو. گڏيل رٿ خريداري ۽ پچائڻ کي آسان ڪري ٿي. پنهنجي طبي ٽيم کان علاج مطابق رهنمائي وٺو.",
      },
    },
  },
  {
    id: "familiar-affordable",
    publisher: "CDC",
    sourceTitle: "Diabetes Meal Planning",
    category: "food",
    version: 2,
    sources: [
      "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
    ],
    publication: { basis: "published-guidance", version: 2, enabled: true },
    checkedAt: "2026-12-02",
    translations: {
      en: {
        title: "Familiar foods and affordable choices",
        body: "A meal plan should fit your tastes, budget, routine and medicines. Choose a variety of vegetables, protein and carbohydrate foods, and water or an unsweetened drink. Ask a dietitian about portions and affordable substitutions for your usual meals. This app does not prescribe portions.",
      },
      ur: {
        title: "مانوس اور کم خرچ کھانے",
        body: "کھانے کا منصوبہ آپ کی پسند، بجٹ، معمول اور دواؤں کے مطابق ہونا چاہیے۔ مختلف سبزیاں، پروٹین اور کاربوہائیڈریٹ والے کھانے منتخب کریں، ساتھ پانی یا بغیر شکر کا مشروب لیں۔ ماہر غذائیت سے مقدار اور کم خرچ متبادل پوچھیں۔ یہ ایپ مقدار تجویز نہیں کرتی۔",
      },
      sd: {
        title: "واقف ۽ گهٽ خرچ وارا کاڌا",
        body: "کاڌي جي رٿ توهان جي پسند، بجيٽ، معمول ۽ دوائن مطابق هئڻ گهرجي. مختلف ڀاڄيون، پروٽين ۽ ڪاربوهائيڊريٽ وارا کاڌا چونڊيو، گڏ پاڻي يا بنا کنڊ وارو مشروب وٺو. غذائيت جي ماهر کان مقدار ۽ گهٽ خرچ متبادل پڇو. هي ايپ مقدار تجويز نٿي ڪري.",
      },
    },
  },
  {
    id: "meter-records",
    publisher: "FDA",
    sourceTitle:
      "How to Safely Use Glucose Meters and Test Strips for Diabetes",
    category: "education",
    version: 2,
    sources: [
      "https://www.fda.gov/consumers/consumer-updates/how-safely-use-glucose-meters-and-test-strips-diabetes",
    ],
    publication: { basis: "published-guidance", version: 2, enabled: true },
    checkedAt: "2026-12-02",
    translations: {
      en: {
        title: "Recording readings for a consultation",
        body: "Use the strips specified for your meter, within their expiry date and stored as directed. Buy new, unopened strips. Follow the device instructions, including control-solution checks. Ask a healthcare professional to check your technique. Record the displayed value and unit; the app cannot verify meter accuracy.",
      },
      ur: {
        title: "مشورے کے لیے ریڈنگز درج کرنا",
        body: "میٹر کے لیے تجویز کردہ، مدت کے اندر اور ہدایات کے مطابق محفوظ پٹیاں استعمال کریں۔ نئی، بند پیکنگ خریدیں۔ آلے کی ہدایات اور کنٹرول محلول کی جانچ پر عمل کریں۔ طبی ماہر سے اپنا طریقہ چیک کروائیں۔ دکھائی گئی ریڈنگ اور اکائی درج کریں؛ ایپ میٹر کی درستگی کی تصدیق نہیں کرتی۔",
      },
      sd: {
        title: "مشوري لاءِ ريڊنگون درج ڪرڻ",
        body: "ميٽر لاءِ تجويز ڪيل، مدي اندر ۽ هدايتن مطابق محفوظ پٽيون استعمال ڪريو. نئين، بند پيڪنگ خريد ڪريو. آلي جي هدايتن ۽ ڪنٽرول محلول جي جاچ تي عمل ڪريو. طبي ماهر کان پنهنجو طريقو چيڪ ڪرايو. ڏيکاريل ريڊنگ ۽ ايڪو داخل ڪريو؛ ايپ ميٽر جي درستگي جي تصديق نٿي ڪري.",
      },
    },
  },
];
export function publishedArticles(locale: Locale) {
  return articles.filter(
    (a) =>
      a.publication.enabled &&
      a.publication.basis === "published-guidance" &&
      a.publication.version === a.version &&
      !!a.translations[locale]?.body.trim() &&
      !!a.translations[locale]?.title.trim() &&
      !!a.publisher.trim() &&
      !!a.sourceTitle.trim() &&
      /^\d{4}-\d{2}-\d{2}$/.test(a.checkedAt) &&
      Number.isFinite(Date.parse(a.checkedAt)) &&
      a.sources.length > 0 &&
      a.sources.every((url) => url.startsWith("https://")),
  );
}
export const resources = [
  {
    id: "aku",
    category: "support",
    provider: "Aga Khan University Hospital",
    url: "https://hospitals.aku.edu/pakistan/others/akuh-tele-clinics",
    checked: "2026-12-02",
    languages: "Service languages: confirm with provider",
    title: {
      en: "AKUH Tele-Clinics",
      ur: "آغا خان ہسپتال ٹیلی کلینکس",
      sd: "آغا خان اسپتال ٽيلي ڪلينڪس",
    },
    description: {
      en: "Information on remote consultations and requesting an appointment. Website: English. Confirm consultation language with the provider.",
      ur: "دور سے مشورے اور اپائنٹمنٹ کی درخواست کی معلومات۔ ویب سائٹ انگریزی میں ہے۔ مشورے کی زبان فراہم کنندہ سے معلوم کریں۔",
      sd: "پري کان مشوري ۽ اپائنٽمينٽ جي درخواست جي ڄاڻ. ويب سائيٽ انگريزي ۾ آهي. مشوري جي ٻولي فراهم ڪندڙ کان پڇو.",
    },
  },
  {
    id: "niddk",
    category: "education",
    provider: "NIDDK",
    url: "https://www.niddk.nih.gov/health-information/diabetes/overview/healthy-living-with-diabetes",
    checked: "2026-12-02",
    languages: "English",
    title: {
      en: "Healthy living with diabetes",
      ur: "ذیابیطس کے ساتھ صحت مند زندگی",
      sd: "ذيابيطس سان صحتمند زندگي",
    },
    description: {
      en: "General diabetes education. External resource in English.",
      ur: "ذیابیطس کی عمومی معلومات۔ بیرونی ذریعہ انگریزی میں۔",
      sd: "ذيابيطس جي عام ڄاڻ. ٻاهريون ذريعو انگريزي ۾.",
    },
  },
  {
    id: "fda",
    category: "education",
    provider: "FDA",
    url: "https://www.fda.gov/consumers/consumer-updates/how-safely-use-glucose-meters-and-test-strips-diabetes",
    checked: "2026-12-02",
    languages: "English",
    title: {
      en: "Using meters and strips safely",
      ur: "میٹر اور پٹیوں کا محفوظ استعمال",
      sd: "ميٽر ۽ پٽين جو محفوظ استعمال",
    },
    description: {
      en: "Device and test-strip information. External resource in English.",
      ur: "میٹر اور پٹیوں کی معلومات۔ بیرونی ذریعہ انگریزی میں۔",
      sd: "ميٽر ۽ پٽين جي ڄاڻ. ٻاهريون ذريعو انگريزي ۾.",
    },
  },
] as const;
