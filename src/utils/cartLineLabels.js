// Display labels for a cart line, translated where the item still carries the
// option ids.
//
// A cart line keeps the option text it was created with ("Large", "Classic",
// "Extra cheese") because that is what the order payload and the order history
// expect. The ids are stored next to them (sizeId, config.crustId,
// config.toppingIds), so the storefront can show the same line in the visitor's
// language without touching the payload or the order documents.
//
// Anything without an id - a line restored from an older saved cart, or a line
// rebuilt from an order - falls back to the text it was created with.

import { staticOptionLabel } from '../i18n/contentLabels';

export function cartLineOptionLabels(item, language) {
  const translate = (id, fallback) => staticOptionLabel(id, language) || String(fallback || '');

  const size = translate(item?.sizeId, item?.size);
  const crust = translate(item?.config?.crustId, item?.crust);

  const names = Array.isArray(item?.toppings) ? item.toppings : [];
  const ids = Array.isArray(item?.config?.toppingIds) ? item.config.toppingIds : [];
  const toppings = names.map((name, index) =>
    // Both lists are built from the same id-sorted topping list, so they line up
    // index for index; when they do not, keep the stored text rather than guess.
    ids.length === names.length ? translate(ids[index], name) : name
  );

  return { size, crust, toppings };
}

// The bare product name for a line. Items created before this existed (and
// lines rebuilt by the order service) only have `name`, which already has the
// option list in it.
export function cartLineName(item) {
  return String(item?.productName || item?.name || '');
}
