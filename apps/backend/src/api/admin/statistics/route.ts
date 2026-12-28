import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getOrdersListWorkflow } from "@medusajs/medusa/core-flows"
import { PERIODS, statistics } from "../../../lib/statistics"

// shortcut: calcula sobre los últimos 2000 pedidos; agregar en la base si una tienda los supera.
const LIMIT = 2000

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const asked = Number(req.query.days)
  const { result } = await getOrdersListWorkflow(req.scope).run({
    input: {
      fields: [
        "id",
        "display_id",
        "email",
        "status",
        "created_at",
        "total",
        "payment_collections.*",
        "payment_collections.payments.*",
        "shipping_methods.*",
        "items.*",
        "items.total",
      ],
      variables: {
        filters: { is_draft_order: false },
        skip: 0,
        take: LIMIT,
        order: { created_at: "DESC" },
      },
    },
  })
  const orders = (result as any).rows
  res.json({
    ...statistics(orders, PERIODS.includes(asked) ? asked : 30),
    truncated: orders.length === LIMIT,
  })
}
