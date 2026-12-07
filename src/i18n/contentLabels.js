// Static display translations for content that is not stored per document.
//
// Product names and descriptions are translated per document in Firestore (see
// utils/menuTranslations.js), but two kinds of text never have a document to
// hang a translation on:
//
//   * category names, which are a fixed, denormalized set (Pizza, Burger, ...)
//   * the size / crust / topping labels the seed data defines by stable id
//     (size-small, crust-thin, topping-cheese, ...)
//
// Those are translated here, by name or id, and only as a fallback: a real
// translation stored on the document always wins. Unknown ids and names fall
// through to whatever the document says, so a new category added in admin shows
// its own name instead of a blank.

const CATEGORY_LABELS = {
  ar: {
    pizza: 'بيتزا',
    burger: 'برجر',
    pasta: 'باستا',
    appetizers: 'مقبلات',
    drinks: 'مشروبات',
    desserts: 'حلويات',
  },
  it: {
    appetizers: 'Antipasti',
    drinks: 'Bevande',
    desserts: 'Dolci',
  },
};

const OPTION_LABELS = {
  ar: {
    'size-small': 'صغير',
    'size-medium': 'وسط',
    'size-large': 'كبير',
    'crust-classic': 'كلاسيك',
    'crust-thin': 'رقيق ومقرمش',
    'crust-stuffed': 'محشي',
    'crust-glutenfree': 'خالي من الجلوتين',
    'topping-cheese': 'جبنة إضافية',
    'topping-pepperoni': 'بيبروني',
    'topping-mushroom': 'مشروم',
    'topping-onions': 'بصل أحمر',
    'topping-olives': 'زيتون أسود',
    'topping-peppers': 'فلفل أخضر',
    'topping-jalapenos': 'هالبينو',
    'topping-anchovies': 'أنشوجة',
  },
  it: {
    'size-small': 'Piccola',
    'size-medium': 'Media',
    'size-large': 'Grande',
    'crust-classic': 'Classica',
    'crust-thin': 'Sottile e croccante',
    'crust-stuffed': 'Cornice ripiena',
    'crust-glutenfree': 'Senza glutine',
    'topping-cheese': 'Formaggio in più',
    'topping-pepperoni': 'Pepperoni',
    'topping-mushroom': 'Funghi',
    'topping-onions': 'Cipolla rossa',
    'topping-olives': 'Olive nere',
    'topping-peppers': 'Peperoni verdi',
    'topping-jalapenos': 'Jalapeños',
    'topping-anchovies': 'Acciughe',
  },
};

const localeOf = (language) => String(language || 'en').split('-')[0].toLowerCase();

// Category names arrive as the denormalized display value ("Appetizers"), so
// the lookup key is normalized: lowercase, no surrounding spaces.
export function staticCategoryLabel(name, language) {
  const locale = localeOf(language);
  const table = CATEGORY_LABELS[locale];
  if (!table) return '';
  return table[String(name || '').trim().toLowerCase()] || '';
}

export function staticOptionLabel(id, language) {
  const locale = localeOf(language);
  const table = OPTION_LABELS[locale];
  if (!table || !id) return '';
  return table[id] || '';
}
