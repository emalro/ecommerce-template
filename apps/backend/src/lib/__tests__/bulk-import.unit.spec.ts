import { amount, parseCatalog } from "../bulk-import"

const csv = (...rows: string[]) => ["Nombre;Categoría;Talle;Color;Precio;Stock;Foto", ...rows].join("\n")

test("lee precios en formato argentino y rechaza los ambiguos", () => {
  expect([amount("12500"), amount("12.500,50")]).toEqual([12500, 12500.5])
  expect(amount("12500.50")).toBeNaN()
})

test("agrupa variantes y junta las fotos por color", () => {
  const { products, errors } = parseCatalog(
    csv("Remera;Remeras;S;Azul;9.000;3;a.jpg|b.jpg", "Remera;;M;Azul;9000;0;A.JPG"),
    ["a.jpg", "b.jpg"]
  )
  expect(errors).toEqual([])
  expect(products).toHaveLength(1)
  expect(products[0].variants.map((v) => v.size)).toEqual(["S", "M"])
  expect(products[0].photos.Azul).toEqual(["a.jpg", "b.jpg", "A.JPG"])
})

test("informa la fila de cada error", () => {
  const { errors } = parseCatalog(
    csv("Remera;Remeras;S;Azul;9000;3;", "Remera;;S;Azul;9000;1;", "Gorra;Accesorios;;;abc;1;", "Buzo;Buzos;;;100;1;no.jpg"),
    []
  )
  expect(errors.map((e) => e.row)).toEqual([3, 4, 5])
  expect(parseCatalog("nombre,precio\nx,1", []).errors[0].message).toContain("categoria")
})
