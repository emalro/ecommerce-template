import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  createWithdrawalRequestWorkflow,
  WithdrawalInput,
} from "../../../workflows/create-withdrawal-request"

// shortcut: el límite es por email; sumar captcha si aparece spam con direcciones distintas.
export async function POST(req: MedusaRequest<WithdrawalInput>, res: MedusaResponse) {
  const { result } = await createWithdrawalRequestWorkflow(req.scope).run({
    input: req.validatedBody,
  })
  res.status(201).json({ code: result.code })
}
