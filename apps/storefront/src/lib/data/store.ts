import { sdk } from "@lib/config"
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
    // La portada es la primera campaña; las otras dos aparecen si tienen título.
    banners: [
      {
        title: text("hero_title", name),
        text: text("hero_subtitle"),
        image: text("hero_image"),
        link: "/store",
      },
      ...[2, 3].map((n) => ({
        title: text(`banner_${n}_title`),
        text: text(`banner_${n}_text`),
        image: text(`banner_${n}_image`),
        link: text(`banner_${n}_link`, "/store"),
      })),
    ].filter((banner, i) => i === 0 || banner.title),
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
  }
})
