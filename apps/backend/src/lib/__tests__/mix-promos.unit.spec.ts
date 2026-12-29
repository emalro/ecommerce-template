import { readFileSync } from "fs"
import { join } from "path"
import { mixPromos } from "../mix-promos"

const products = Array.from({ length: 12 }, (_, i) => `p${i}`)

it("pone una promo por cada 8 productos o fracción, sin repetir ni reordenar", () => {
  for (let seed = 0; seed < 1; seed += 0.01) {
    const mixed = mixPromos(products, ["a", "b", "c"], seed)
    expect(mixed.filter((x) => x.startsWith("p"))).toEqual(products)
    expect(new Set(mixed).size).toBe(14)
    expect(mixed.slice(0, 9).filter((x) => !x.startsWith("p"))).toHaveLength(1)
  }
  expect(mixPromos(products, ["a"], 0.5)).toHaveLength(13)
  expect(mixPromos([], ["a"], 0.5)).toEqual([])
  expect(mixPromos(products, [], 0.5)).toEqual(products)
})

it("la copia de la tienda no se desvía", () => {
  const body = (path: string) => {
    const file = readFileSync(join(__dirname, path), "utf8")
    return file.slice(file.indexOf("export const PROMO_EVERY"))
  }
  expect(body("../../../../storefront/src/lib/util/mix-promos.ts")).toBe(body("../mix-promos.ts"))
})
