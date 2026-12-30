// Menú, redes y códigos de medición que se editan en el panel. Copia en la tienda: lib/util/store-menu.ts.
export type MenuItem = { id: string; label: string; href?: string; show: boolean }
export type StoreMenu = { top: MenuItem[]; footer: MenuItem[]; showCategories: boolean; showBrands: boolean }

const item = (id: string, label: string, href?: string): MenuItem => ({ id, label, href, show: true })

export const TOP_ITEMS = [
  item("store", "Todos los productos", "/store"),
  item("offers", "Ofertas", "/offers"),
  item("category-button", "Botón Categorías"),
  item("categories", "Categorías sueltas"),
]

export const FOOTER_ITEMS = [
  item("about", "Quiénes somos", "/quienes-somos"),
  item("faq", "Preguntas frecuentes", "/preguntas-frecuentes"),
  item("shipping", "Información de envíos", "/shipping"),
  item("returns", "Política de devoluciones", "/returns"),
  item("terms", "Términos y condiciones", "/terms"),
  item("privacy", "Política de privacidad", "/privacy"),
  item("contact", "Contacto", "/contact"),
  item("search", "Buscar", "/search"),
]

/** Las páginas legales no se pueden ocultar. */
export const ALWAYS_SHOWN = ["terms", "privacy"]

/** Una ruta de la tienda o una dirección https: nada de javascript: ni de //otro-sitio. */
export const isSafeLink = (href: string) => /^(https:\/\/|\/(?![\/\\]))[^\s\\]*$/.test(href)

function list(saved: unknown, builtin: MenuItem[]): MenuItem[] {
  const items: MenuItem[] = []
  for (const raw of Array.isArray(saved) ? saved.slice(0, 30) : []) {
    const id = String(raw?.id ?? "")
    if (items.some((i) => i.id === id)) continue
    const base = builtin.find((i) => i.id === id)
    const show = raw?.show !== false || ALWAYS_SHOWN.includes(id)
    const label = String(raw?.label ?? "").trim().slice(0, 40)
    const href = String(raw?.href ?? "")
    if (base) items.push({ ...base, show })
    else if (id.startsWith("c-") && label && isSafeLink(href)) items.push({ id, label, href, show })
  }
  return [...items, ...builtin.filter((b) => !items.some((i) => i.id === b.id))]
}

export function parseMenu(value: string): StoreMenu {
  let saved: any
  try {
    saved = JSON.parse(value)
  } catch {
    saved = null
  }
  return {
    top: list(saved?.top, TOP_ITEMS),
    footer: list(saved?.footer, FOOTER_ITEMS),
    showCategories: saved?.showCategories !== false,
    showBrands: saved?.showBrands !== false,
  }
}

export const SOCIAL = [
  { key: "social_instagram", label: "Instagram", url: "https://instagram.com/" },
  { key: "social_facebook", label: "Facebook", url: "https://facebook.com/" },
  { key: "social_tiktok", label: "TikTok", url: "https://tiktok.com/@" },
  { key: "social_youtube", label: "YouTube", url: "https://youtube.com/@" },
]

export const isUsername = (value: string) => /^[\w.-]{1,60}$/.test(value)
// Van dentro de un script: solo se aceptan con este formato exacto.
export const isGaId = (value: string) => /^G-[A-Z0-9]{4,20}$/.test(value)
export const isPixelId = (value: string) => /^\d{5,20}$/.test(value)

export const socialLinks = (values: Record<string, unknown>) =>
  SOCIAL.flatMap(({ key, label, url }) => {
    const user = String(values[key] ?? "").trim()
    return isUsername(user) ? [{ label, href: url + user }] : []
  })
