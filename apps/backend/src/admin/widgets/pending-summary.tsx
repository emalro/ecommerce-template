import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Container, Heading } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

type Section = { title: string; items: unknown[] }

// El panel abre en Pedidos: el resumen de lo pendiente va arriba de esa lista.
const PendingSummary = () => {
  const [sections, setSections] = useState<Section[]>([])

  useEffect(() => {
    fetch("/admin/pending", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setSections(data.sections.filter((s: Section) => s.items.length)))
      .catch(() => {}) // es un atajo: el error se ve en la página Pendientes
  }, [])

  if (!sections.length) return null

  // Medusa 2.25 pone los widgets debajo de la lista, aun con zona ".before".
  return (
    <Container className="order-first px-6 py-4">
      <div className="flex items-center justify-between">
        <Heading level="h2">Para hacer hoy</Heading>
        <Link className="txt-small text-ui-fg-interactive hover:underline" to="/pendientes">
          Ver pendientes
        </Link>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {sections.map((section) => (
          <li key={section.title}>
            <Link
              to="/pendientes"
              className="border-ui-border-base hover:bg-ui-bg-base-hover flex items-center gap-2 rounded-lg border px-3 py-2"
            >
              <span className="h1-core">{section.items.length}</span>
              <span className="txt-small text-ui-fg-subtle">{section.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  )
}

export const config = defineWidgetConfig({ zone: "order.list.before" })

export default PendingSummary
