import { missingBuyerData, missingTerms } from "../checkout-rules"

it("exige DNI, teléfono y términos salvo que la tienda los apague", () => {
  expect(missingBuyerData({})).toEqual(["el DNI", "el teléfono"])
  expect(missingTerms({})).toBe(true)
  expect(
    missingBuyerData({ shipping_address: { phone: "+54 351 555-0000", metadata: { dni: "30111222" } } })
  ).toEqual([])
  const off = { region: { metadata: { require_dni: "false", require_phone: "false", require_terms: "false" } } }
  expect(missingBuyerData(off)).toEqual([])
  expect(missingTerms(off)).toBe(false)
})
