import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyProperty,
  propertySchema,
  slugify,
  toRow,
  type PropertyInput,
} from "../src/lib/features/properties/schema";

const valid: PropertyInput = {
  ...emptyProperty,
  title: "Family house",
  price: "850000",
};
const ok = (over: Partial<PropertyInput>) =>
  propertySchema.safeParse({ ...valid, ...over }).success;

test("pricing and category rules", () => {
  assert.ok(ok({}));
  assert.ok(!ok({ price: "0" }));
  assert.ok(!ok({ pricingMode: "range", minPrice: "9", maxPrice: "1" }));
  assert.ok(!ok({ status: "for_lease" }));
  assert.ok(!ok({ type: "hotel" }));
  assert.ok(!ok({ latitude: "1" }));
});

test("unused price fields are cleared", () => {
  const row = toRow(
    propertySchema.parse({
      ...valid,
      pricingMode: "on_request",
      leasePeriod: "week",
    }),
  );
  assert.deepEqual(
    [row.price, row.minPrice, row.maxPrice, row.leasePeriod],
    [null, null, null, null],
  );
});

test("slugs are URL safe", () =>
  assert.equal(
    slugify("  3-Bedroom Héritage House! "),
    "3-bedroom-heritage-house",
  ));
