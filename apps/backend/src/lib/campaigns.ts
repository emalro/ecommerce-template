export type CampaignDates = {
  starts_at?: Date | string | null
  ends_at?: Date | string | null
  paused?: boolean
}

export type CampaignState = "paused" | "scheduled" | "live" | "ended"

export const campaignState = (c: CampaignDates, now = Date.now()): CampaignState => {
  if (c.ends_at && new Date(c.ends_at).getTime() <= now) return "ended"
  if (c.paused) return "paused"
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return "scheduled"
  return "live"
}

/** Una lista de precios toma las fechas de su campaña: no puede estar en dos sin terminar. */
export const listTakenBy = <T extends CampaignDates & { id: string; price_list_id?: string | null }>(
  campaigns: T[],
  priceListId: string,
  ownId?: string,
  now = Date.now()
) =>
  campaigns.find(
    (c) => c.id !== ownId && c.price_list_id === priceListId && campaignState(c, now) !== "ended"
  )

/** "Termina en 5 días", "Empieza en 3 horas"; vacío si no hay nada que esperar. */
export const timeLeft = (c: CampaignDates, now = Date.now()) => {
  const state = campaignState(c, now)
  const target = state === "scheduled" ? c.starts_at : state === "live" ? c.ends_at : null
  if (!target) return ""
  const hours = Math.ceil((new Date(target).getTime() - now) / 3600000)
  const [n, unit] = hours > 48 ? [Math.floor(hours / 24), "días"] : [hours, hours === 1 ? "hora" : "horas"]
  return `${state === "scheduled" ? "Empieza" : "Termina"} en ${n} ${unit}`
}
