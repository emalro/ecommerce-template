import { retrieveCampaign } from "@lib/data/campaigns"
import { listCategories } from "@lib/data/categories"
import { listCatalog } from "@lib/data/catalog"
import { getRegion } from "@lib/data/regions"
import Countdown from "@modules/home/components/countdown"
import Catalog from "@modules/store/components/catalog"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = {
  params: Promise<{ countryCode: string; id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const data = await retrieveCampaign((await props.params).id)
  return { title: data?.campaign.title, description: data?.campaign.text ?? undefined }
}

export default async function CampaignPage(props: Props) {
  const { countryCode, id } = await props.params
  const [region, data] = await Promise.all([getRegion(countryCode), retrieveCampaign(id)])

  if (!region || !data) {
    notFound()
  }

  const { campaign, product_ids } = data
  // La categoría destacada incluye sus subcategorías.
  const category = campaign.category_id
    ? (await listCategories({ id: campaign.category_id, fields: "id,category_children.id" }))[0]
    : undefined
  const categoryIds = campaign.category_id
    ? [campaign.category_id, ...(category?.category_children ?? []).map((c) => c.id)]
    : undefined
  // Sin lista ni categoría (o con una lista vacía) no se muestra nada: pedir sin filtros traería todo.
  const hasProducts = campaign.price_list_id ? product_ids.length > 0 : !!categoryIds
  const products = hasProducts
    ? await listCatalog(region.id, {
        // shortcut: hasta 100 productos por lista de precios; partir en tandas si una campaña supera eso.
        ...(campaign.price_list_id && { id: product_ids.slice(0, 100) }),
        ...(categoryIds && { category_id: categoryIds }),
      })
    : []

  return (
    <div className="content-container py-6">
      <h1 className="text-2xl">{campaign.title}</h1>
      {campaign.text && <p className="mt-1 text-ui-fg-subtle">{campaign.text}</p>}
      {campaign.show_countdown && campaign.ends_at && (
        <p className="mt-2 txt-medium-plus">
          <Countdown endsAt={campaign.ends_at} />
        </p>
      )}
      <div className="mt-5">
        <Catalog
          products={products}
          region={region}
          path={`/campaigns/${id}`}
          searchParams={await props.searchParams}
          empty="Esta campaña no tiene productos propios."
        />
      </div>
    </div>
  )
}
