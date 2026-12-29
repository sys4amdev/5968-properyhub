type Priced = {
  pricingMode: "exact" | "range" | "on_request";
  price: string | null;
  minPrice: string | null;
  maxPrice: string | null;
  leasePeriod: "week" | "month" | "year" | null;
};

const number = new Intl.NumberFormat("en-PG", { maximumFractionDigits: 2 });

export function formatPrice({
  pricingMode,
  price,
  minPrice,
  maxPrice,
  leasePeriod,
}: Priced) {
  if (pricingMode === "on_request") return "Contact Agent";
  const amount =
    pricingMode === "exact"
      ? number.format(Number(price))
      : `${number.format(Number(minPrice))}–${number.format(Number(maxPrice))}`;
  return `PGK ${amount}${leasePeriod ? ` per ${leasePeriod}` : ""}`;
}

export const formatLabel = (value: string) =>
  value
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");

export function youtubeId(url: string | null) {
  return (
    url?.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/)?.[1] ??
    null
  );
}
