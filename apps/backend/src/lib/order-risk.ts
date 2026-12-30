import { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { getOrdersListWorkflow } from "@medusajs/medusa/core-flows"
import { CHARGEBACK_MODULE } from "../modules/chargeback"
import ChargebackModuleService from "../modules/chargeback/service"
import { ORDER_REVIEW_MODULE } from "../modules/order-review"
import OrderReviewModuleService from "../modules/order-review/service"
import { DEFAULT_RULES, riskReasons, RiskRules } from "./risk"

// Las reglas van en la tienda y no en la región: la metadata de la región es pública.
export async function riskRules(container: MedusaContainer) {
  const [store] = await container.resolve(Modules.STORE).listStores({}, { take: 1 })
  const saved = (store?.metadata?.risk_rules ?? {}) as Partial<RiskRules>
  return { store, rules: { ...DEFAULT_RULES, ...saved } }
}

// Los pedidos sin preparar que tienen alguna señal y todavía no se aprobaron.
export async function ordersToReview(container: MedusaContainer) {
  // shortcut: compara contra los últimos 1000 pedidos; guardar las señales al comprar si se superan.
  const { result } = await getOrdersListWorkflow(container).run({
    input: {
      fields: ["id", "display_id", "email", "status", "created_at", "total", "currency_code", "shipping_address.*", "fulfillments.*"],
      variables: { filters: { is_draft_order: false }, skip: 0, take: 1000, order: { created_at: "DESC" } },
    },
  })
  const orders = (result as any).rows as any[]
  const service: OrderReviewModuleService = container.resolve(ORDER_REVIEW_MODULE)
  const reviews = await service.listOrderReviews({}, { take: 10000 })
  const approved = new Set(reviews.filter((r) => r.approved_at).map((r) => r.order_id))
  const chargebacks: ChargebackModuleService = container.resolve(CHARGEBACK_MODULE)
  const cases = await chargebacks.listChargebacks({ result: ["open", "submitted", "won", "lost"] }, { take: 10000 })
  const disputed = new Set([...reviews.filter((r) => r.disputed_at), ...cases].map((r) => r.order_id))
  const holders = new Map(reviews.map((r) => [r.order_id, r.card_holder]))
  const reasonsFor = riskReasons(
    orders.map((o) => ({ ...o, card_holder: holders.get(o.id) })),
    disputed,
    (await riskRules(container)).rules
  )
  return orders
    .filter(
      (o) =>
        o.status !== "canceled" &&
        !approved.has(o.id) &&
        ["not_fulfilled", "partially_fulfilled"].includes(o.fulfillment_status)
    )
    .map((o) => ({
      id: o.id as string,
      display_id: o.display_id as number,
      total: Number(o.total),
      currency: o.currency_code as string,
      email: o.email as string,
      name: `${o.shipping_address?.first_name ?? ""} ${o.shipping_address?.last_name ?? ""}`.trim(),
      dni: String(o.shipping_address?.metadata?.dni ?? ""),
      phone: String(o.shipping_address?.phone ?? ""),
      address: [o.shipping_address?.address_1, o.shipping_address?.city, o.shipping_address?.postal_code].filter(Boolean).join(", "),
      reasons: reasonsFor(o.id),
    }))
    .filter((o) => o.reasons.length)
}
