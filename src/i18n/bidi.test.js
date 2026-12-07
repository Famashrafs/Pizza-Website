import { formatMoney, formatMinuteRange, isolateDirection } from './format';

// Bidi isolation. These are display helpers: they must not change any value,
// only wrap it so a right-to-left paragraph cannot reorder it.

const LRI = '\u2066';
const PDI = '\u2069';

describe('isolateDirection', () => {
  it('wraps a run in isolate marks', () => {
    expect(isolateDirection('$11.99')).toBe(`${LRI}$11.99${PDI}`);
  });

  it('leaves empty values empty (no stray isolate marks)', () => {
    expect(isolateDirection('')).toBe('');
    expect(isolateDirection(null)).toBe('');
    expect(isolateDirection(undefined)).toBe('');
  });

  it('keeps the value itself untouched', () => {
    const money = formatMoney(11.99, 'ar');
    expect(isolateDirection(money)).toContain(money);
    expect(money).toBe('$11.99');
  });

  it('isolates a signed price adjustment as one run', () => {
    // "+$2.00" inside Arabic text used to render as "$2.00-".
    expect(isolateDirection(`+${formatMoney(2, 'ar')}`)).toBe(`${LRI}+$2.00${PDI}`);
  });

  it('isolates a phone number as one run', () => {
    // "(555) 012-3456" used to render as "012-3456 (555)".
    expect(isolateDirection('+1 (555) 012-3456')).toBe(`${LRI}+1 (555) 012-3456${PDI}`);
  });
});

describe('formatMinuteRange', () => {
  it('keeps the range as one left-to-right run', () => {
    expect(formatMinuteRange(35, 50)).toBe('35–50');
  });

  it('returns an empty string for unusable input', () => {
    expect(formatMinuteRange(undefined, 50)).toBe('');
    expect(formatMinuteRange('x', 50)).toBe('');
  });
});
