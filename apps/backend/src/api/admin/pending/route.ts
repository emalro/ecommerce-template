import { getOrdersListWorkflow } from "@medusajs/medusa/core-flows"
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { deliveryMethod, missingProofs } from "../../../lib/delivery-proof"
import { correoOrders } from "../../../lib/correo/orders"
import { ordersToReview } from "../../../lib/order-risk"
import { CHARGEBACK_MODULE } from "../../../modules/chargeback"
import ChargebackModuleService from "../../../modules/chargeback/service"
import { lowStock, pendingOrders } from "../../../lib/pending"
import { DELIVERY_PROOF_MODULE } from "../../../modules/delivery-proof"
import DeliveryProofModuleService from "../../../modules/delivery-proof/service"
import { WITHDRAWAL_MODULE } from "../../../modules/withdrawal"
import WithdrawalModuleService from "../../../modules/withdrawal/service"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  // shortcut: mira los últimos 200 pedidos y hasta 1000 variantes; paginar si la tienda los supera.
  const { result } = await getOrdersListWorkflow(req.scope).run({
    input: {
      fields: ["id", "display_id", "email", "status", "created_at", "total", "currency_code", "payment_collections.*", "payment_collections.payments.*", "fulfillments.*", "fulfillments.labels.*", "fulfillments.shipping_option.service_zone.fulfillment_set.type", "items.*"],
      variables: {
        filters: { is_draft_order: false },
        skip: 0,
        take: 200,
        order: { created_at: "DESC" },
      },
    },
  })
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: variants } = await query.graph({
    entity: "variant",
    fields: [
      "id",
      "title",
      "manage_inventory",
      "product.id",
      "product.title",
      "product.status",
      "inventory_items.required_quantity",
      "inventory_items.inventory.location_levels.stocked_quantity",
      "inventory_items.inventory.location_levels.reserved_quantity",
    ],
    pagination: { take: 1000 },
  })
  const withdrawals: WithdrawalModuleService = req.scope.resolve(WITHDRAWAL_MODULE)
  const open = await withdrawals.listWithdrawalRequests({ resolved_at: null }, { take: 100 })
  const toImport = process.env.MICORREO_USER
    ? (await correoOrders(req.scope)).filter((o) => !o.metadata?.micorreo_sent_at)
    : []

  const chargebacks: ChargebackModuleService = req.scope.resolve(CHARGEBACK_MODULE)
  const cases = await chargebacks.listChargebacks({ result: "open" }, { take: 100, order: { due_at: "ASC" } })
  const review = await ordersToReview(req.scope)
  const held = new Set(review.map((o) => o.id))
  const orders = pendingOrders((result as any).rows)
  // Despachados que todavía no se pueden marcar entregados porque falta algún archivo.
  const shipped = (result as any).rows.filter((o: any) => o.status !== "canceled" && o.fulfillment_status === "shipped")
  const proofs: DeliveryProofModuleService = req.scope.resolve(DELIVERY_PROOF_MODULE)
  const loaded = shipped.length
    ? await proofs.listDeliveryProofs({ order_id: shipped.map((o: any) => o.id) }, { select: ["order_id", "kind"], take: 1000 })
    : []
  const noProof = shipped.filter((o: any) =>
    missingProofs(
      deliveryMethod(o.fulfillments.find((f: any) => !f.canceled_at) ?? {}),
      loaded.filter((p) => p.order_id === o.id).map((p) => p.kind)
    ).length
  )
  res.json({
    sections: [
      {
        title: "Contracargos por responder",
        items: cases.map((c) => ({
          label: `Caso ${c.case_number}, vence el ${new Date(c.due_at).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", timeZone: "America/Argentina/Buenos_Aires" })}`,
          href: "/contracargos",
        })),
      },
      { title: "Cobros por confirmar", items: orders.toConfirm },
      {
        title: "Pedidos para revisar",
        items: review.map((o) => ({ label: `Pedido #${o.display_id}`, href: "/riesgo", email: o.email, total: o.total, currency: o.currency })),
      },
      { title: "Pedidos por preparar", items: orders.toPrepare.filter((o) => !held.has(o.id)) },
      { title: "Preparados sin despachar", items: orders.toShip },
      { title: "Listos para retirar", items: orders.toPickup },
      {
        title: "Despachados sin comprobante",
        items: noProof.map((o: any) => ({ label: `Pedido #${o.display_id}`, href: `/orders/${o.id}` })),
      },
      {
        title: "Por cargar en MiCorreo",
        items: toImport.filter((o) => !held.has(o.id)).map((o) => ({ label: `Pedido #${o.display_id}`, href: "/envios" })),
      },
      {
        title: "Arrepentimientos sin resolver",
        items: open.map((w) => ({
          label: `${w.code} · pedido ${w.order_number}`,
          href: "/withdrawals",
        })),
      },
      { title: "Poco stock", items: lowStock(variants) },
    ],
  })
}
