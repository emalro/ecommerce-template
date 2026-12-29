import { Metadata } from "next"

import { getStoreConfig } from "@lib/data/store"
import { getStorePolicies } from "@lib/data/store-policies"
import {
  PoliciesUnavailable,
  PageText,
  PolicyPage,
  ShippingSummary,
} from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Información de envíos",
  description: "Costos y plazos de envío.",
}

export default async function ShippingPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { current, currencyCode } = await getStorePolicies(countryCode)
  const { pages } = await getStoreConfig()

  return (
    <PolicyPage title="Información de envíos">
      {current ? (
        <>
          <p>
            Los pedidos a {new Intl.DisplayNames(["es-AR"], { type: "region" }).of(countryCode.toUpperCase())} se envían con estos costos y plazos.
          </p>
          <ShippingSummary policies={current} currencyCode={currencyCode} />
          <p className="text-ui-fg-subtle">
            Los medios de envío disponibles y el costo final se muestran al finalizar la compra.
          </p>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
      <PageText text={pages.shipping} />
    </PolicyPage>
  )
}
