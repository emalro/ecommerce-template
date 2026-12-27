// node --experimental-strip-types scripts/check-totals.mjs
import assert from "node:assert/strict"
import { breakdown } from "../src/lib/util/totals.ts"

// Carrito real con envío gratis por promoción y un producto en oferta.
const b = breakdown({
  total: 112850,
  tax_total: 19585.537190082643,
  item_subtotal: 93264.46280991736,
  shipping_total: 0,
  shipping_tax_total: 0,
  discount_total: 11000,
  items: [{ quantity: 2, unit_price: 13300, compare_at_unit_price: 19000 }],
})

assert.equal(b.shipping, 0)
assert.equal(b.discount, 0)
assert.ok(Math.abs(b.subtotal + b.tax - b.total) < 0.01)
assert.equal(b.savings, 22400)
console.log("ok")
