import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

type Section = { title: string; items: { label: string; href: string }[] }

const SHOWN = 8

const PendingPage = () => {
  const [sections, setSections] = useState<Section[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch("/admin/pending", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setSections(data.sections.filter((s: Section) => s.items.length)))
      .catch(() => setFailed(true))
  }, [])

  return (
    <Container className="p-0">
      <div className="px-6 py-4">
        <Heading level="h1">Pendientes</Heading>
        {failed && <Text>No se pudieron cargar los pendientes.</Text>}
        {!failed && !sections && <Text>Cargando...</Text>}
        {sections?.length === 0 && <Text>No hay nada pendiente.</Text>}
      </div>
      {sections?.map((section) => (
        <section key={section.title} className="border-ui-border-base border-t px-6 py-4">
          <Heading level="h2">
            {section.title} ({section.items.length})
          </Heading>
          <ul className="mt-2 flex flex-col gap-1">
            {section.items.slice(0, SHOWN).map((item, index) => (
              <li key={index}>
                <Link className="txt-small text-ui-fg-interactive hover:underline" to={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {section.items.length > SHOWN && (
            <Text size="small" className="text-ui-fg-subtle mt-1">
              Y {section.items.length - SHOWN} más.
            </Text>
          )}
        </section>
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Pendientes", rank: 0 })

export default PendingPage
