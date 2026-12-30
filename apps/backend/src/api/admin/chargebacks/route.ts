import { AuthenticatedMedusaRequest, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { Reason } from "../../../lib/chargeback"
import { CHARGEBACK_MODULE } from "../../../modules/chargeback"
import ChargebackModuleService from "../../../modules/chargeback/service"
import { createChargebackWorkflow } from "../../../workflows/create-chargeback"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service: ChargebackModuleService = req.scope.resolve(CHARGEBACK_MODULE)
  const chargebacks = await service.listChargebacks({}, { take: 200, order: { due_at: "ASC" } })
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = chargebacks.length
    ? await query.graph({ entity: "order", fields: ["id", "display_id"], filters: { id: chargebacks.map((c) => c.order_id) } })
    : { data: [] }
  res.json({
    chargebacks: chargebacks.map((c) => ({ ...c, display_id: (data as any[]).find((o) => o.id === c.order_id)?.display_id })),
  })
}

type Body = { display_id: number; case_number: string; reason: Reason; amount: number; due_on: string }

export async function POST(req: AuthenticatedMedusaRequest<Body>, res: MedusaResponse) {
  const { display_id, case_number, reason, amount, due_on } = req.validatedBody as Body
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order", fields: ["id"], filters: { display_id } as any })
  if (!data[0]) throw new MedusaError(MedusaError.Types.INVALID_DATA, `No existe el pedido #${display_id}`)
  const service: ChargebackModuleService = req.scope.resolve(CHARGEBACK_MODULE)
  if ((await service.listChargebacks({ case_number })).length) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `El caso ${case_number} ya está cargado`)
  }
  const user = await req.scope.resolve(Modules.USER).retrieveUser(req.auth_context.actor_id)
  const { result } = await createChargebackWorkflow(req.scope).run({
    // Vence al final del día, hora argentina.
    input: { order_id: data[0].id, case_number, reason, amount, due_at: new Date(`${due_on}T23:59:59-03:00`), created_by: user.email },
  })
  res.status(201).json(result)
}
