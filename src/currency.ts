const perEuro = {
  USD: 1.0704,
  INR: 98.813,
  EUR: 1,
  GBP: 0.83648,
  JPY: 172.87,
  AUD: 1.6548,
  CAD: 1.5453,
  SGD: 1.3933,
  CHF: 0.9293,
  BRL: 6.0752,
  CNY: 7.1757,
  CZK: 24.5,
  DKK: 7.4756,
  HKD: 8.3868,
  HUF: 365.7,
  IDR: 19717.36,
  ILS: 3.5508,
  ISK: 136.4,
  KRW: 1439.74,
  MXN: 21.3959,
  MYR: 4.4807,
  NOK: 10.7,
  NZD: 1.9989,
  PHP: 68.66,
  PLN: 4.4383,
  RON: 5.3497,
  SEK: 11.283,
  THB: 36.608,
  TRY: 55.0372,
  ZAR: 18.9676,
};
export type Currency = keyof typeof perEuro;
export const currencies = Object.keys(perEuro) as Currency[];
export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && Object.hasOwn(perEuro, value);
}
export function quote(code: Currency = "USD") {
  return { code, rate: perEuro[code] / perEuro.USD, date: "2026-12-18" };
}
export function display(fx = quote()) {
  const { code, rate } = fx;
  const locale = code === "INR" ? "en-IN" : "en-US";
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
  });
  const unit = 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2);
  const price = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    maximumFractionDigits: 6,
  });
  return {
    money: (usd: number) => formatter.format(usd * rate),
    price: (usd: number) => price.format(usd * rate),
    difference: (a: number, b: number) =>
      formatter.format(
        Math.abs(Math.round(a * rate * unit) - Math.round(b * rate * unit)) /
          unit,
      ),
    note:
      code === "USD"
        ? "USD · Provider list prices"
        : "1 USD ≈ " +
          rate.toLocaleString(locale, { maximumFractionDigits: 5 }) +
          " " +
          code +
          " · ECB " +
          fx.date,
  };
}
