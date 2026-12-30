import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { deliveryMethod, FULFILLMENT_FIELDS, METHODS } from "../../../../../lib/delivery-proof"
import { receiptHtml } from "../../../../../lib/receipt"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "email",
      "region.metadata",
      "shipping_address.first_name",
      "shipping_address.last_name",
      "items.product_title",
      "items.variant_title",
      "items.detail.quantity",
      "payment_collections.payments.provider_id",
      "payment_collections.payments.data",
      ...FULFILLMENT_FIELDS,
    ],
    filters: { id: req.params.id },
  })
  const order = data[0] as any
  if (!order) throw new MedusaError(MedusaError.Types.NOT_FOUND, "No existe el pedido")

  const meta = order.region?.metadata ?? {}
  const text = (key: string) => String(meta[key] ?? "").trim() || undefined
  const mercadoPago = (order.payment_collections ?? [])
    .flatMap((c: any) => c.payments ?? [])
    .find((p: any) => p.provider_id?.includes("mercadopago") && p.data?.payment_id)
  const fulfillment = (order.fulfillments ?? []).find((f: any) => !f.canceled_at)
  const address = order.shipping_address

  res.setHeader("Content-Type", "text/html; charset=utf-8")
  res.setHeader("Cache-Control", "private, no-store")
  res.send(
    receiptHtml({
      store: {
        name: text("store_name") ?? "Mi tienda",
        logo: text("store_logo"),
        legalName: text("legal_name"),
        cuit: text("cuit"),
        email: text("contact_email"),
      },
      operation: mercadoPago && String(mercadoPago.data.payment_id),
      order: `#${order.display_id}`,
      buyer: [address?.first_name, address?.last_name].filter(Boolean).join(" ") || order.email,
      method: fulfillment ? METHODS[deliveryMethod(fulfillment)] : "",
      products: order.items.map(
        (i: any) => `${i.detail?.quantity ?? i.quantity} × ${i.product_title}, ${i.variant_title}`
      ),
    })
  )
}
