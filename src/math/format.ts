import type { Interval } from './fibonacci';

const decimalFormats = new Map<number, Intl.NumberFormat>();

export function format(value: number, digits = 4) {
  if (value === 0) return '0';
  const magnitude = Math.abs(value);
  if (magnitude >= 1e7 || magnitude < 10 ** -digits) return value.toExponential(Math.min(3, digits));
  let formatter = decimalFormats.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: digits, useGrouping: false });
    decimalFormats.set(digits, formatter);
  }
  return formatter.format(value);
}

export function interval({ a, b }: Interval) {
  return '[' + format(a) + ', ' + format(b) + ']';
}

export function texNumber(value: number, digits = 6) {
  const [mantissa, exponent] = format(value, digits).split('e');
  return exponent === undefined ? mantissa : mantissa + '\\times 10^{' + Number(exponent) + '}';
}
