import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getStoreConfig } from "@lib/data/store"
import { PageText, PolicyPage } from "@modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description: "Respuestas a las consultas más comunes.",
}

export default async function PreguntasFrecuentesPage() {
  const { pages, showFaq } = await getStoreConfig()
  if (!showFaq) notFound()

  return (
    <PolicyPage title="Preguntas frecuentes">
      <PageText text={pages.faq} />
    </PolicyPage>
  )
}
