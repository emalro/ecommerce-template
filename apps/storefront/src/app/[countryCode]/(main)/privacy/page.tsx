import { Metadata } from "next"

import { getStoreConfig } from "@lib/data/store"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Cómo usamos tus datos personales.",
}

export default async function PrivacyPage() {
  const { name } = await getStoreConfig()

  return (
    <PolicyPage title="Política de privacidad">
      <PlaceholderNotice />
      <p>
        {name} recopila los datos que cargás al comprar, como nombre, email y dirección de envío, para procesar y entregar tu pedido.
      </p>
      <p>
        Los datos de pago los procesa el proveedor de pagos y la tienda no los guarda. Usamos cookies para mantener tu carrito y tu sesión.
      </p>
    </PolicyPage>
  )
}
