const currencyLabel = () =>
  typeof document !== "undefined" && document.documentElement.lang === "en"
    ? "EGP"
    : "ج.م";

export const money = (value: number | string) =>
  `${Number(value ?? 0).toLocaleString("en-US")} ${currencyLabel()}`;
