import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getOrdersListWorkflow } from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { customers } from "../../../../lib/statistics"

// shortcut: los últimos 2000 pedidos y 2000 cuentas; paginar si una tienda los supera.
const LIMIT = 2000

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { result } = await getOrdersListWorkflow(req.scope).run({
    input: {
      fields: ["id", "email", "status", "payment_collections.*", "shipping_address.*"],
      variables: {
        filters: { is_draft_order: false },
        skip: 0,
        take: LIMIT,
        order: { created_at: "DESC" },
      },
    },
  })
  const orders = (result as any).rows
  const { data: accounts } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "customer",
    fields: ["email", "first_name", "last_name", "phone"],
    filters: { has_account: true },
    pagination: { take: LIMIT, order: { created_at: "DESC" } },
  })

  res.json({
    customers: customers(orders, accounts),
    truncated: orders.length === LIMIT || accounts.length === LIMIT,
  })
}
