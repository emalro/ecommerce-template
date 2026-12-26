import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { correoOrders } from "../../../../lib/correo/orders"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const orders = (await correoOrders(req.scope)).map((o) => ({
    id: o.id,
    display_id: o.display_id,
    created_at: o.created_at,
    recipient: `${o.shipping_address?.first_name ?? ""} ${o.shipping_address?.last_name ?? ""}`,
    destination:
      o.shipping_methods[0]?.data?.agency_name ??
      `${o.shipping_address?.address_1}, ${o.shipping_address?.city}`,
    sent_at: o.metadata?.micorreo_sent_at ?? null,
  }))
  res.json({ orders, configured: Boolean(process.env.MICORREO_USER) })
}
