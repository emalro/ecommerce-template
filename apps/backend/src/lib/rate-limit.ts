import { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// shortcut: cuenta en memoria, por proceso y se borra al reiniciar; pasar a Redis si hay
// más de una instancia del backend.
export function rateLimit(
  max: number,
  minutes: number,
  keyOf: (req: MedusaRequest) => unknown
) {
  const hits = new Map<string, { count: number; until: number }>()

  return (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
    const now = Date.now()
    if (hits.size > 10_000) {
      for (const [k, v] of hits) if (v.until <= now) hits.delete(k)
    }

    const key = String(keyOf(req) ?? "").trim().toLowerCase()
    let entry = hits.get(key)
    if (!entry || entry.until <= now) {
      entry = { count: 0, until: now + minutes * 60_000 }
      hits.set(key, entry)
    }

    if (++entry.count > max) {
      res.status(429).json({ message: "Demasiados intentos. Probá de nuevo en unos minutos." })
      return
    }
    next()
  }
}
