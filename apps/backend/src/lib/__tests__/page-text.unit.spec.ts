import { readFileSync } from "fs"
import { join } from "path"
import { parsePageText } from "../page-text"

const source = "## Cambios\nLínea uno\nlínea dos\n\n- a\n- b\n![Local](http://x.test/a (1).jpg)\n![mala](javascript:alert(1))"

it("arma subtítulos, párrafos, listas e imágenes, igual que la tienda", () => {
  expect(parsePageText(source)).toEqual([
    { type: "title", text: "Cambios" },
    { type: "p", text: "Línea uno línea dos" },
    { type: "list", items: ["a", "b"] },
    { type: "image", alt: "Local", src: "http://x.test/a (1).jpg" },
    { type: "p", text: "![mala](javascript:alert(1))" },
  ])
})

it("la copia de la tienda no se desvía", () => {
  const body = (path: string) => {
    const file = readFileSync(join(__dirname, path), "utf8")
    return file.slice(file.indexOf("export type Block"))
  }
  expect(body("../../../../storefront/src/lib/util/page-text.ts")).toBe(body("../page-text.ts"))
})
