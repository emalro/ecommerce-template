import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getStoreConfig } from "@lib/data/store"
import { PageText, PolicyPage } from "@modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Quiénes somos",
  description: "Conocé la tienda.",
}

export default async function QuienesSomosPage() {
  const { pages, showAbout } = await getStoreConfig()
  if (!showAbout) notFound()

  return (
    <PolicyPage title="Quiénes somos">
      <PageText text={pages.about} />
    </PolicyPage>
  )
}
