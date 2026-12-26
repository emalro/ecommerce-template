import { postalCode, provinceCode, streetParts } from "../correo/address"
import { itemBoxes } from "../correo/client"
import CorreoArgentinoService from "../../modules/correo-argentino/service"

test("separa calle y número, y usa el código de provincia", () => {
  expect(streetParts({ address_1: "Av. 9 de Julio 1234" })).toEqual({
    streetName: "Av. 9 de Julio",
    streetNumber: "1234",
  })
  expect(streetParts({ address_1: "Sin número" })).toBeUndefined()
  expect(provinceCode("Córdoba")).toBe("X")
  expect(provinceCode("cualquiera")).toBeUndefined()
})

test("deja el código postal en 4 números", () => {
  for (const value of ["2000", "S2000", "s2000abc", " S 2000 "]) {
    expect(postalCode(value)).toBe("2000")
  }
  expect(postalCode("12345")).toBe("12345")
})

test("usa las medidas de la variante y completa las que faltan", () => {
  expect(
    itemBoxes([{ quantity: 2, variant: { height: 4.2 }, product: { weight: 250 } }])
  ).toEqual([{ quantity: 2, weight: 250, height: 5, width: 20, length: 30 }])
})

test("cobra el respaldo solo si Correo no responde", async () => {
  process.env.MICORREO_FALLBACK_PRICE = "7000"
  const context = { shipping_address: { postal_code: "1000" }, items: [{ quantity: 1 }] }
  const price = () =>
    CorreoArgentinoService.prototype.calculatePrice({ id: "correo-domicilio" }, {}, context)

  const fetchMock = jest.spyOn(global, "fetch").mockRejectedValue(new Error("sin red"))
  await expect(price()).resolves.toMatchObject({ calculated_amount: 7000 })
  fetchMock.mockResolvedValue(new Response('{"message":"Peso no valido"}', { status: 422 }))
  await expect(price()).rejects.toThrow("Peso no valido")
  fetchMock.mockRestore()
})
