import { sdk } from "@lib/config"
import { parseHomeLayout } from "@lib/util/home-layout"
import { isGaId, isPixelId, parseMenu, socialLinks } from "@lib/util/store-menu"
import { STORE_NAME } from "@lib/util/site"
import { HttpTypes } from "@medusajs/types"
import { cache } from "react"

/**
 * Datos que el dueño edita en el panel: Settings > Regions > Argentina > Metadata.
 * Se refrescan cada 60 segundos.
 */
export const getStoreConfig = cache(async () => {
  const metadata = await sdk.client
    .fetch<{ regions: HttpTypes.StoreRegion[] }>(`/store/regions`, {
      next: { revalidate: 60 },
    })
    .then(
      ({ regions }) =>
        regions.find((r) => r.countries?.some((c) => c.iso_2 === "ar"))
          ?.metadata
    )
    .catch(() => null)

  const text = (key: string, fallback = "") => {
    const value = metadata?.[key]
    return value ? String(value).trim() || fallback : fallback
  }

  const name = text("store_name", STORE_NAME)

  return {
    name,
    heroTitle: text("hero_title", name),
    heroSubtitle: text("hero_subtitle"),
    heroImage: text("hero_image"),
    heroButton: text("hero_button", "Ver productos"),
    hero: {
      title: text("hero_title", name),
      text: text("hero_subtitle"),
      image: text("hero_image"),
      imageMobile: text("hero_image_mobile") || undefined,
      link: "/store",
    },
    menu: parseMenu(text("menu")),
    social: socialLinks(metadata ?? {}),
    gaId: isGaId(text("ga_id")) ? text("ga_id") : "",
    pixelId: isPixelId(text("meta_pixel_id")) ? text("meta_pixel_id") : "",
    homeLayout: parseHomeLayout(text("home_layout")),
    accentColor: text("accent_color"),
    freeShippingFrom: Number(text("free_shipping_from")) || 0,
    installments: Number(text("installments_interest_free")) || 0,
    sizeGuide: text("size_guide")
      .split("\n")
      .map((row) => row.split(",").map((cell) => cell.trim()))
      .filter((row) => row.some(Boolean)),
    email: text("contact_email"),
    whatsapp: text("contact_whatsapp"),
    transferAlias: text("transfer_alias"),
    transferCbu: text("transfer_cbu"),
    transferHolder: text("transfer_holder"),
    /** Textos propios de las páginas, editados en el panel. */
    pages: {
      about: text("page_about"),
      faq: text("page_faq"),
      shipping: text("page_shipping"),
      returns: text("page_returns"),
      terms: text("page_terms"),
      privacy: text("page_privacy"),
      contact: text("page_contact"),
    },
    showAbout: text("page_about_visible") === "true" && !!text("page_about"),
    showFaq: text("page_faq_visible") === "true" && !!text("page_faq"),
  }
})
