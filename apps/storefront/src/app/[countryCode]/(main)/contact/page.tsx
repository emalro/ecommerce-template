import { Metadata } from "next"

import { getStoreConfig } from "@lib/data/store"
import { PageText, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Contacto",
  description: "Cómo contactarnos.",
}

export default async function ContactPage() {
  const { name, email, whatsapp, pages } = await getStoreConfig()

  return (
    <PolicyPage title="Contacto">
      <p>
        ¿Consultas por un pedido, un envío o una devolución? Escribí a {name} e
        incluí tu número de pedido.
      </p>
      {email && (
        <p>
          Email: <a className="underline" href={`mailto:${email}`}>{email}</a>
        </p>
      )}
      {whatsapp && (
        <p>
          WhatsApp:{" "}
          <a className="underline" href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
            {whatsapp}
          </a>
        </p>
      )}
      <PageText text={pages.contact} />
    </PolicyPage>
  )
}
