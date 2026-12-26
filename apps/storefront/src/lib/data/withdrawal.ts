"use server"

import { sdk } from "@lib/config"

export type WithdrawalState = { code?: string; error?: string } | null

export async function createWithdrawal(
  _state: WithdrawalState,
  formData: FormData
): Promise<WithdrawalState> {
  const field = (name: string) => String(formData.get(name) ?? "").trim()

  return sdk.client
    .fetch<{ code: string }>("/store/withdrawals", {
      method: "POST",
      body: {
        name: field("name"),
        email: field("email"),
        order_number: field("order_number"),
        message: field("message") || undefined,
      },
    })
    .then(({ code }) => ({ code }))
    .catch((err) => ({
      error:
        err.status === 429
          ? "Ya recibimos varias solicitudes con este email. Probá de nuevo en una hora."
          : "No pudimos registrar la solicitud. Revisá los datos y probá de nuevo.",
    }))
}
