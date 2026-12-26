import { validateStore } from "../store-form"

test("acepta vacío y datos válidos, y marca los inválidos", () => {
  expect(validateStore({})).toEqual({})
  expect(
    validateStore({ transfer_cbu: "0".repeat(22), accent_color: "#7A1F4D", hero_image: "/a.jpg" })
  ).toEqual({})
  expect(
    Object.keys(
      validateStore({
        transfer_cbu: "123",
        hero_image: "javascript:alert(1)",
        transit_days_min: "5",
        transit_days_max: "2",
      })
    )
  ).toEqual(["hero_image", "transfer_cbu", "transit_days_max"])
})
