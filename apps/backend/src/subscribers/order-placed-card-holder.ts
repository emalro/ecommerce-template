import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { saveOrderReviewWorkflow } from "../workflows/save-order-review"

// Mercado Pago informa a nombre de quién está la tarjeta; se guarda para compararlo con el comprador.
// shortcut: si la consulta falla el pedido queda sin esa señal; reintentar desde un job si pasa seguido.
export default async function orderPlacedCardHolder({ event, container }: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [order],
  } = await query.graph({
    entity: "order",
    fields: ["payment_collections.payments.provider_id", "payment_collections.payments.data"],
    filters: { id: event.data.id },
  })
  const payment = (order as any)?.payment_collections
    ?.flatMap((c: any) => c.payments ?? [])
    .find((p: any) => p.provider_id?.startsWith("pp_mercadopago") && p.data?.payment_id)
  if (!payment) return

  const res = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(payment.data.payment_id)}`, {
    headers: { authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}` },
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status} al consultar el titular de la tarjeta`)
  const name = (await res.json())?.card?.cardholder?.name
  if (typeof name !== "string" || !name.trim()) return

  await saveOrderReviewWorkflow(container).run({
    input: { order_id: event.data.id, action: "card_holder", card_holder: name.trim().slice(0, 100) },
  })
}

export const config: SubscriberConfig = { event: "order.placed" }
