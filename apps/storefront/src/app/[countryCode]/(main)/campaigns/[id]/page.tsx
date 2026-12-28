import { retrieveCampaign } from "@lib/data/campaigns"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import Countdown from "@modules/home/components/countdown"
import ProductPreview from "@modules/products/components/product-preview"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = { params: Promise<{ countryCode: string; id: string }> }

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
  // shortcut: hasta 100 productos sin paginar; paginar si una campaña supera eso.
  const products = product_ids.length
    ? (await listProducts({ regionId: region.id, queryParams: { id: product_ids.slice(0, 100), limit: 100 } }))
        .response.products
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
      {products.length === 0 && (
        <p className="mt-5 text-ui-fg-subtle">Esta campaña no tiene productos propios.</p>
      )}
      <div className="mt-5 grid grid-cols-2 small:grid-cols-5 gap-3">
        {products.map((product) => (
          <ProductPreview key={product.id} product={product} region={region} />
        ))}
      </div>
    </div>
  )
}
