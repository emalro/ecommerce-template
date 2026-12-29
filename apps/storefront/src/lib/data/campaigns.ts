import { sdk } from "@lib/config"

export type Campaign = {
  id: string
  title: string
  text: string | null
  button_text: string | null
  image: string | null
  image_mobile: string | null
  category_id: string | null
  link: string | null
  ends_at: string | null
  show_countdown: boolean
  price_list_id: string | null
  placement: "carousel" | "listing"
  product_id: string | null
  image_only: boolean
}

const listLive = async () => {
  const { campaigns } = await sdk.client
    .fetch<{ campaigns: Campaign[] }>("/store/store-campaigns", { next: { revalidate: 60 } })
    .catch(() => ({ campaigns: [] as Campaign[] }))
  return campaigns
}

/** Las del carrusel de la portada. */
export const listCampaigns = async () => (await listLive()).filter((c) => c.placement !== "listing")

/** Las tarjetas que se mezclan en los listados. */
export const listPromos = async () => (await listLive()).filter((c) => c.placement === "listing")

/** null si no existe o ya no está activa. */
export const retrieveCampaign = (id: string) =>
  sdk.client
    .fetch<{ campaign: Campaign; product_ids: string[] }>(`/store/store-campaigns/${encodeURIComponent(id)}`, {
      next: { revalidate: 60 },
    })
    .catch(() => null)
