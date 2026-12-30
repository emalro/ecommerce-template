export const CASH_PROVIDER = "pp_cash_local"

export const isCash = (providerId?: string | null) => !!providerId?.startsWith("pp_cash_")

export const uncollectedCash = (order: any) =>
  (order.payment_collections ?? [])
    .flatMap((c: any) => c?.payments ?? [])
    .find((p: any) => isCash(p?.provider_id) && !p.captured_at && !p.canceled_at)
