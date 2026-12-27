type PriceListDates = {
  id: string
  starts_at?: Date | string | null
  ends_at?: Date | string | null
  updated_at?: Date | string | null
}

const time = (date?: Date | string | null) => (date ? new Date(date).getTime() : undefined)

/** Listas vigentes que tienen fecha de fin, de la que vence antes a la que vence después. */
export const temporary = (lists: PriceListDates[], now = Date.now()) =>
  lists
    .filter((list) => {
      const start = time(list.starts_at) ?? 0
      const end = time(list.ends_at)
      return end !== undefined && start <= now && end > now
    })
    .sort((a, b) => time(a.ends_at)! - time(b.ends_at)!)

/** Si alguna lista empezó, venció o se editó en la última ventana de tiempo. */
export const changedSince = (lists: PriceListDates[], windowMs: number, now = Date.now()) =>
  lists.some((list) =>
    [list.starts_at, list.ends_at, list.updated_at].some((date) => {
      const at = time(date)
      return at !== undefined && at <= now && now - at < windowMs
    })
  )

/** Tiempo que se respeta el precio a quien ya empezó a pagar (ej. está en Mercado Pago). */
const PAYMENT_WINDOW = 30 * 60 * 1000

/** Si algún precio del carrito quedó viejo y todavía se puede cambiar. */
export const pricesAreStale = (
  lists: PriceListDates[],
  items: { updated_at: Date | string }[],
  sessions: ({ created_at?: Date | string } | null)[],
  now = Date.now()
) => {
  if (sessions.some((s) => now - (time(s?.created_at) ?? 0) < PAYMENT_WINDOW)) return false

  const oldest = Math.min(...items.map((item) => time(item.updated_at)!))
  return changedSince(lists, now - oldest, now)
}
