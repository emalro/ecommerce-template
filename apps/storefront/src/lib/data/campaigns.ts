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
}

export const listCampaigns = async () => {
  const { campaigns } = await sdk.client
    .fetch<{ campaigns: Campaign[] }>("/store/store-campaigns", { next: { revalidate: 60 } })
    .catch(() => ({ campaigns: [] as Campaign[] }))
  return campaigns
}

/** null si no existe o ya no está activa. */
export const retrieveCampaign = (id: string) =>
  sdk.client
    .fetch<{ campaign: Campaign; product_ids: string[] }>(`/store/store-campaigns/${encodeURIComponent(id)}`, {
      next: { revalidate: 60 },
    })
    .catch(() => null)
