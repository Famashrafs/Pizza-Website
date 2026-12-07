import { buildContactMailto, buildTelHref } from './contactMailto';

describe('buildContactMailto', () => {
  const restaurant = 'orders@pizza.example';

  it('addresses the restaurant and keeps the visitor subject and message', () => {
    const href = buildContactMailto(
      { name: 'Sara', email: 'sara@example.com', subject: 'Cold pizza', message: 'It arrived cold.' },
      restaurant
    );

    expect(href.startsWith(`mailto:${restaurant}?`)).toBe(true);
    expect(href).toContain('subject=Cold%20pizza');
    // The body carries the reply-to details, a blank line, then the message.
    expect(href).toContain(encodeURIComponent('Name: Sara\nEmail: sara@example.com\n\nIt arrived cold.'));
  });

  it('encodes characters that would otherwise break the link', () => {
    const href = buildContactMailto(
      { name: 'A & B', email: 'a@b.co', subject: 'Question? #1 & more', message: 'Line one\nLine two — ok' },
      restaurant
    );

    expect(href).not.toContain(' ');
    expect(href).not.toContain('#');
    expect(href).toContain('subject=Question%3F%20%231%20%26%20more');
    expect(href).toContain(encodeURIComponent('A & B'));
  });

  it('trims surrounding whitespace and tolerates missing fields', () => {
    const href = buildContactMailto({ name: '  Sam  ', email: ' sam@example.com ' }, restaurant);
    const body = decodeURIComponent(href.split('&body=')[1]);

    expect(body.startsWith('Name: Sam\nEmail: sam@example.com')).toBe(true);
    expect(decodeURIComponent(href.split('subject=')[1].split('&')[0])).toBe('');
  });
});

describe('buildTelHref', () => {
  it('drops spaces and punctuation but keeps the leading plus', () => {
    expect(buildTelHref('+1 (555) 012-3456')).toBe('tel:+15550123456');
  });

  it('keeps a number without a country code dialable as written', () => {
    expect(buildTelHref('0101 014 5972')).toBe('tel:01010145972');
  });
});
