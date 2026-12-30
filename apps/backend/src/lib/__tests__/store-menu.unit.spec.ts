import { readFileSync } from "fs"
import { join } from "path"
import { isGaId, isPixelId, parseMenu, socialLinks } from "../store-menu"

it("sin nada guardado, o con basura, queda el menú de siempre", () => {
  for (const value of ["", "no es json", "null", '{"top":5}']) {
    expect(parseMenu(value).top.map((i) => i.id)).toEqual(["store", "offers", "category-button", "categories"])
    expect(parseMenu(value).footer.every((i) => i.show)).toBe(true)
  }
})

it("respeta orden y ocultos, no oculta las legales ni acepta enlaces peligrosos", () => {
  const menu = parseMenu(
    JSON.stringify({
      top: [
        { id: "offers", show: false },
        { id: "c-1", label: "Regalos", href: "/collections/regalos" },
        { id: "c-2", label: "Malo", href: "javascript:alert(1)" },
        { id: "c-3", label: "Otro", href: "//otro.example" },
        { id: "c-4", label: "Barra", href: "/\\otro.example" },
      ],
      footer: [{ id: "terms", show: false }],
    })
  )
  expect(menu.top.map((i) => i.id)).toEqual(["offers", "c-1", "store", "category-button", "categories"])
  expect(menu.top[0].show).toBe(false)
  expect(menu.footer[0]).toMatchObject({ id: "terms", show: true })
})

it("solo acepta usuarios y códigos con el formato esperado", () => {
  expect(socialLinks({ social_instagram: "nimbo.tienda", social_tiktok: "x/../y" })).toEqual([
    { label: "Instagram", href: "https://instagram.com/nimbo.tienda" },
  ])
  expect(isGaId("G-AB12CD34") && isPixelId("123456789012345")).toBe(true)
  expect(isGaId("G-1');alert(1)//") || isPixelId("12a")).toBe(false)
})

it("la copia de la tienda no se desvía", () => {
  const read = (path: string) => readFileSync(join(__dirname, path), "utf8")
  expect(read("../../../../storefront/src/lib/util/store-menu.ts")).toBe(read("../store-menu.ts"))
})
