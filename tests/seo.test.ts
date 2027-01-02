import assert from "node:assert/strict";
import { test } from "node:test";
import { listingJsonLd } from "../src/lib/seo/json-ld";

const property = {
  title: "</script><b>",
  status: "for_lease",
  pricingMode: "exact",
  price: "500.00",
  leasePeriod: "week",
  province: "Morobe",
  description: "",
  address: "",
  city: "",
  publishedAt: null,
  minPrice: null,
  maxPrice: null,
} as Parameters<typeof listingJsonLd>[0];

test("JSON-LD is escaped and states the lease period", () => {
  const json = listingJsonLd(property, "https://example.com/p", []);
  assert.ok(!json.includes("<"));
  assert.equal(JSON.parse(json).offers.priceSpecification.unitCode, "WEE");
  assert.equal(
    JSON.parse(
      listingJsonLd(
        { ...property, status: "sold" },
        "https://example.com/p",
        [],
      ),
    ).offers,
    undefined,
  );
});
