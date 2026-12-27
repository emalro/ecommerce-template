import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getRegion } from "@lib/data/regions"
import { getStoreConfig } from "@lib/data/store"
import StoreTemplate from "@modules/store/templates"

export const metadata: Metadata = {
  title: "Tienda",
  description: "Mirá todos nuestros productos.",
}

export default async function StorePage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const region = await getRegion(countryCode)

  if (!region) {
    notFound()
  }

  const { installments, freeShippingFrom } = await getStoreConfig()

  return (
    <StoreTemplate
      currencyCode={region.currency_code}
      perks={{ installments, freeShippingFrom }}
    />
  )
}
