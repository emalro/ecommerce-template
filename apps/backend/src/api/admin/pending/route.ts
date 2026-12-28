import { getOrdersListWorkflow } from "@medusajs/medusa/core-flows"
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { correoOrders } from "../../../lib/correo/orders"
import { lowStock, pendingOrders, setupSteps } from "../../../lib/pending"
import { getStoreSettings } from "../../../lib/store-settings"
import { WITHDRAWAL_MODULE } from "../../../modules/withdrawal"
import WithdrawalModuleService from "../../../modules/withdrawal/service"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  // shortcut: mira los últimos 200 pedidos y hasta 1000 variantes; paginar si la tienda los supera.
  const { result } = await getOrdersListWorkflow(req.scope).run({
    input: {
      fields: ["id", "display_id", "email", "status", "created_at", "total", "currency_code", "payment_collections.*", "payment_collections.payments.*", "fulfillments.*", "items.*"],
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

  const orders = pendingOrders((result as any).rows)
  res.json({
    setup: setupSteps(process.env, await getStoreSettings(req.scope)),
    sections: [
      { title: "Cobros por confirmar", items: orders.toConfirm },
      { title: "Pedidos por preparar", items: orders.toPrepare },
      { title: "Preparados sin despachar", items: orders.toShip },
      {
        title: "Por cargar en MiCorreo",
        items: toImport.map((o) => ({ label: `Pedido #${o.display_id}`, href: "/envios" })),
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
