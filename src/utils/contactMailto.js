// Builds the mailto: link the contact form hands to the visitor's mail app.
//
// The site has no backend for contact messages, so the form cannot send
// anything itself. Instead of pretending it did, it opens the visitor's mail
// app with the message already written and says so on screen.
export const CONTACT_BODY_HEADERS = {
  name: 'Name',
  email: 'Email',
};

export function buildContactMailto(form, restaurantEmail) {
  const name = (form.name || '').trim();
  const email = (form.email || '').trim();
  const subject = (form.subject || '').trim();
  const message = (form.message || '').trim();

  const body = [
    `${CONTACT_BODY_HEADERS.name}: ${name}`,
    `${CONTACT_BODY_HEADERS.email}: ${email}`,
    '',
    message,
  ].join('\n');

  return `mailto:${restaurantEmail}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

// tel: links must not carry spaces or punctuation, but the leading + has to
// survive or the dialler treats the number as local.
export function buildTelHref(phone) {
  const trimmed = (phone || '').trim();
  const plus = trimmed.startsWith('+') ? '+' : '';
  return `tel:${plus}${trimmed.replace(/[^\d]/g, '')}`;
}
