import { deliveryMethod, missingProofs, sniffType } from "../delivery-proof"
import { receiptHtml } from "../receipt"

const set = (type: string) => ({ shipping_option: { service_zone: { fulfillment_set: { type } } } })

it("define el comprobante según cómo sale el pedido", () => {
  expect(deliveryMethod(set("pickup"))).toBe("pickup")
  expect(deliveryMethod({ ...set("shipping"), provider_id: "correo-argentino_correo" })).toBe("courier")
  expect(deliveryMethod({ ...set("shipping"), labels: [{ tracking_number: "AB1" }] })).toBe("courier")
  expect(deliveryMethod({ ...set("shipping"), provider_id: "manual_manual" })).toBe("own")
  expect(missingProofs("courier", ["slip"])).toEqual(["screenshot"])
  expect(missingProofs("pickup", ["receipt"])).toEqual([])
})

it("acepta solo PDF, JPG y PNG por su contenido", () => {
  expect(sniffType(Buffer.from("%PDF-1.7"))).toBe("application/pdf")
  expect(sniffType(Buffer.from("<svg onload=alert(1)>"))).toBeNull()
})

it("escapa los datos del comprador en el recibo", () => {
  const html = receiptHtml({
    store: { name: "Nimbo", logo: "javascript:alert(1)" },
    order: "#1",
    buyer: "<script>x</script>",
    method: "Retiro en el local",
    products: ["1 × Gorra"],
  })
  expect(html).not.toContain("<script>x")
  expect(html).not.toContain("javascript:")
})
