// Simulador local de MiCorreo, para probar sin credenciales: node scripts/micorreo-fake.cjs
// En apps/backend/.env: MICORREO_URL=http://localhost:4010 y cualquier usuario y clave.
const http = require("node:http")

const imported = new Set()
const agency = (code, name, street) => ({
  code,
  name,
  status: "ACTIVE",
  services: { pickupAvailability: true },
  location: { address: { streetName: street, streetNumber: "100", city: name } },
})

http
  .createServer((req, res) => {
    let raw = ""
    req.on("data", (chunk) => (raw += chunk))
    req.on("end", () => {
      const body = raw ? JSON.parse(raw) : {}
      const path = req.url.split("?")[0]
      const send = (status, data) => {
        res.writeHead(status, { "content-type": "application/json" })
        res.end(JSON.stringify(data))
      }
      console.log(req.method, req.url, raw)
      if (path === "/token") return send(200, { token: "simulado" })
      if (path === "/users/validate") return send(200, { customerId: "0000000001" })
      if (path === "/agencies")
        return send(200, [agency("B0107", "Monte Grande", "Vicente López"), agency("B0001", "La Plata", "Calle 4")])
      if (path === "/rates/calculate") {
        const boxes = body.orders[0].dimensions
        return send(200, [
          {
            id: 1,
            dimensions: {
              weight: boxes.reduce((sum, b) => sum + b.weight * b.quantity, 0),
              height: boxes.reduce((sum, b) => sum + b.height * b.quantity, 0),
              width: Math.max(...boxes.map((b) => b.width)),
              length: Math.max(...boxes.map((b) => b.length)),
            },
          },
        ])
      }
      if (path === "/rates") {
        const price = (body.deliveredType === "S" ? 4000 : 5500) + body.dimensions.weight
        return send(200, { rates: [{ deliveredType: body.deliveredType, productType: "CP", price }] })
      }
      if (path === "/shipping/import") {
        if (imported.has(body.extOrderId)) return send(402, { message: "La orden ya fue importada con anterioridad." })
        imported.add(body.extOrderId)
        return send(200, { createdAt: new Date().toISOString() })
      }
      send(404, { message: "Resource not found" })
    })
  })
  .listen(4010, () => console.log("MiCorreo simulado en http://localhost:4010"))
