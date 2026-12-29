// Copia de backend/src/lib/mix-promos.ts (las dos apps no comparten paquete); un test compara que coincidan.
export const PROMO_EVERY = 8

/**
 * Intercala una promo cada 8 productos (o fracción), en un lugar al azar y sin repetir.
 * La misma semilla (0 a 1) da el mismo resultado: la tienda no las mueve al redibujar.
 */
export function mixPromos<T>(items: T[], promos: T[], seed: number): T[] {
  let state = Math.floor(seed * 4294967296) >>> 0
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pool = [...promos]
  const mixed: T[] = []
  for (let start = 0; start < items.length; start += PROMO_EVERY) {
    const block = items.slice(start, start + PROMO_EVERY)
    if (pool.length) {
      const [promo] = pool.splice(Math.floor(random() * pool.length), 1)
      block.splice(Math.floor(random() * (block.length + 1)), 0, promo)
    }
    mixed.push(...block)
  }
  return mixed
}
