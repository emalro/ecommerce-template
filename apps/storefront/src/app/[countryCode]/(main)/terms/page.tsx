import { Metadata } from "next"

import { getStoreConfig } from "@lib/data/store"
import { PageText, PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Condiciones de compra.",
}

export default async function TermsPage() {
  const { name, pages } = await getStoreConfig()

  return (
    <PolicyPage title="Términos y condiciones">
      {pages.terms ? (
        <PageText text={pages.terms} />
      ) : (
        <>
          <PlaceholderNotice />
          <p>
            Al hacer un pedido en {name} aceptás estos términos. Los precios, la
            disponibilidad y las opciones de envío se muestran en cada producto y al
            finalizar la compra, y pueden cambiar sin previo aviso.
          </p>
          <p>
            Los pedidos se confirman por email una vez recibido el pago. Las devoluciones y reintegros siguen nuestra política de devoluciones.
          </p>
        </>
      )}
    </PolicyPage>
  )
}
