// node --experimental-strip-types scripts/check-accent.mjs
import assert from "node:assert/strict"
import { accentColors, contrast } from "../src/lib/util/accent.ts"

for (const color of ["#7a1f4d", "#ffe600", "#000000", "#ffffff", "#2a5bd7", "no-es-color"]) {
  const c = accentColors(color)
  assert.ok(contrast(c["--accent"], c["--accent-text"]) >= 4.5, color)
  assert.ok(contrast(c["--accent-link-light"], "#ffffff") >= 4.5, color)
  assert.ok(contrast(c["--accent-link-dark"], "#1d1f24") >= 4.5, color)
}
console.log("ok")
