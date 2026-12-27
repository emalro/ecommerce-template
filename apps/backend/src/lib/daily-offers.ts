type PriceListDates = {
  id: string
  starts_at?: Date | string | null
  ends_at?: Date | string | null
  updated_at?: Date | string | null
}

const time = (date?: Date | string | null) => (date ? new Date(date).getTime() : undefined)

/** Listas vigentes que vencen dentro de las próximas 24 horas. */
export const endingToday = (lists: PriceListDates[], now = Date.now()) =>
  lists.filter((list) => {
    const start = time(list.starts_at) ?? 0
    const end = time(list.ends_at)
    return end !== undefined && start <= now && end > now && end - now <= 24 * 60 * 60 * 1000
  })

/** Si alguna lista empezó, venció o se editó en la última ventana de tiempo. */
export const changedSince = (lists: PriceListDates[], windowMs: number, now = Date.now()) =>
  lists.some((list) =>
    [list.starts_at, list.ends_at, list.updated_at].some((date) => {
      const at = time(date)
      return at !== undefined && at <= now && now - at < windowMs
    })
  )
