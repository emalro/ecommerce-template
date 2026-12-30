import fs from "node:fs"
import path from "node:path"
import { buildGroups, CatalogItem, matches, parseFilters, sortItems, toggle, toQuery } from "../catalog-filters"

const item = (id: string, price: number, variants: Record<string, string>[], brand = "Andén"): CatalogItem => ({
  id,
  brand,
  categories: [{ slug: "buzos", label: "Buzos" }],
  price,
  original: id === "b" ? price + 1000 : price,
  createdAt: id,
  variants,
})

const items = [
  item("a", 42000, [{ Color: "Negro", Talle: "M" }, { Color: "Bordó", Talle: "XL" }]),
  item("b", 36000, [{ Color: "Bordó", Talle: "M" }, { Color: "Bordó", Talle: "S" }], "Cumbre Norte"),
]
const groups = buildGroups(items)
const ids = (params: Record<string, string>) =>
  items.filter((i) => matches(i, parseFilters(params, groups), 40000)).map((i) => i.id)

describe("filtros del catálogo", () => {
  it("arma los grupos con los talles en orden", () => {
    expect(groups.map((g) => g.key)).toEqual(["categoria", "color", "talle", "marca"])
    expect(groups[2].options.map((o) => o.label)).toEqual(["S", "M", "XL"])
  })

  it("color y talle tienen que estar en la misma variante", () => {
    expect(ids({ color: "negro,bordo" })).toEqual(["a", "b"])
    expect(ids({ color: "bordo", talle: "m" })).toEqual(["b"])
    expect(ids({ marca: "cumbre-norte" })).toEqual(["b"])
  })

  it("filtra por precio, oferta y envío gratis", () => {
    expect(ids({ hasta: "40000" })).toEqual(["b"])
    expect(ids({ oferta: "1" })).toEqual(["b"])
    expect(ids({ envio: "gratis" })).toEqual(["a"])
  })

  it("ignora lo desconocido y arma direcciones legibles", () => {
    const filters = parseFilters({ color: "negro,fucsia", utm_source: "x", desde: "-1", pagina: "3" }, groups)
    expect(toQuery(filters)).toBe("color=negro&pagina=3")
    expect(toQuery(toggle(filters, "color", "bordo"))).toBe("color=negro,bordo")
    expect(toQuery(toggle(filters, "color", "negro"))).toBe("")
  })

  it("ordena por precio sin tocar el original", () => {
    expect(sortItems(items, "menor-precio").map((i) => i.id)).toEqual(["b", "a"])
    expect(items[0].id).toBe("a")
  })

  it("la tienda y el panel usan el mismo código", () => {
    const read = (file: string) =>
      fs.readFileSync(path.resolve(__dirname, file), "utf8").split("\n").slice(1).join("\n")
    for (const file of ["catalog-filters.ts", "color-swatch.ts"]) {
      expect(read(`../${file}`)).toBe(read(`../../../../storefront/src/lib/util/${file}`))
    }
  })
})
