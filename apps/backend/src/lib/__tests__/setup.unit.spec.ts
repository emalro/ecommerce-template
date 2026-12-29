import { setupSteps } from "../setup"

it("no da por hechos los datos de la demo", () => {
  const steps = setupSteps(
    {
      store_name: "Nimbo",
      contact_email: "ventas@nimbo.example",
      transfer_alias: "nimbo.demo.alias",
      transfer_cbu: "0000000000000000000000",
      hero_image: "/portada.jpg",
    },
    {},
    ["http://localhost:9000/static/demo-buzo-azul.png"]
  )
  expect(Object.values(steps).some(Boolean)).toBe(false)
  expect(setupSteps({}, {}, []).products).toBe(false)
})

it("con datos propios queda todo listo y no devuelve ninguna clave", () => {
  const steps = setupSteps(
    {
      store_name: "Mi local",
      contact_email: "hola@milocal.com.ar",
      transfer_alias: "mi.local.mp",
      accent_color: "#123456",
      page_terms: "a",
      page_privacy: "b",
    },
    { MERCADOPAGO_ACCESS_TOKEN: "secreto", MICORREO_USER: "u", SMTP_URL: "smtps://secreto" },
    ["http://cdn/foto.jpg", null]
  )
  expect(Object.values(steps).every((done) => done === true)).toBe(true)
})
