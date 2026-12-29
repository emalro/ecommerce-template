import { readFileSync } from "fs"
import { join } from "path"
import { parseHomeLayout } from "../home-layout"

it("respeta orden y ocultas, ignora basura y completa lo que falta", () => {
  expect(parseHomeLayout("offers,-rows,nada,offers")).toEqual([
    { id: "offers", visible: true },
    { id: "rows", visible: false },
    { id: "temporary", visible: true },
    { id: "categories", visible: true },
  ])
  expect(parseHomeLayout("").map((s) => s.id)).toEqual(["temporary", "offers", "categories", "rows"])
})

it("la copia de la tienda no se desvía", () => {
  const body = (path: string) => {
    const file = readFileSync(join(__dirname, path), "utf8")
    return file.slice(file.indexOf("export const HOME_SECTIONS"))
  }
  expect(body("../../../../storefront/src/lib/util/home-layout.ts")).toBe(body("../home-layout.ts"))
})
