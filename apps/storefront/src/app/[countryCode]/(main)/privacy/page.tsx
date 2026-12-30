import { Metadata } from "next"

import { getStoreConfig } from "@lib/data/store"
import { PageText, PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Cómo usamos tus datos personales.",
}

export default async function PrivacyPage() {
  const { name, pages } = await getStoreConfig()

  return (
    <PolicyPage title="Política de privacidad">
      {pages.privacy ? (
        <PageText text={pages.privacy} />
      ) : (
        <>
          <PlaceholderNotice />
          <p>
            {name} recopila los datos que cargás al comprar, como nombre, email y dirección de envío, para procesar y entregar tu pedido. El DNI y el teléfono se usan para coordinar la entrega y acreditarla si se reclama el pago. Para prevenir fraudes, la tienda puede revisar un pedido antes de despacharlo.
          </p>
          <p>
            Los datos de pago los procesa el proveedor de pagos; si pagás con tarjeta, la tienda guarda solo el nombre del titular para prevenir fraudes. Usamos cookies para mantener tu carrito y tu sesión.
          </p>
        </>
      )}
    </PolicyPage>
  )
}
