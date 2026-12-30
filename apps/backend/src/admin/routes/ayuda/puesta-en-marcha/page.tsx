import { defineRouteConfig } from "@medusajs/admin-sdk"
import { CheckCircleSolid, RocketLaunch } from "@medusajs/icons"
import { Button, Container, Heading, StatusBadge, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import type { SetupStepId } from "../../../../lib/setup"

type Step = {
  id: SetupStepId
  title: string
  done: string
  missing: string
  to?: string
  action?: string
}

// Sin "to", el dato se carga en las variables de entorno del servidor.
const GROUPS: [string, Step[]][] = [
  ["Tu tienda", [
    { id: "contact", title: "Nombre y contacto", done: "Aparecen en la tienda y en los correos.", missing: "Cargá el nombre y un email real.", to: "/settings/tienda", action: "Completar" },
    { id: "cover", title: "Portada y color", done: "La imagen y el color de tu marca.", missing: "Todavía está la portada de ejemplo.", to: "/settings/tienda", action: "Elegir" },
    { id: "products", title: "Productos propios", done: "Ya no quedan productos de ejemplo.", missing: "Cargá los tuyos y sacá los de ejemplo.", to: "/carga", action: "Cargar productos" },
    { id: "legal", title: "Términos y privacidad", done: "Textos propios guardados.", missing: "Reemplazá los textos de ejemplo por los tuyos.", to: "/tienda/paginas", action: "Editar páginas" },
  ]],
  ["Cobros y entregas", [
    { id: "transfer", title: "Transferencia bancaria", done: "Alias o CBU cargado.", missing: "Cargá tu alias o CBU.", to: "/settings/tienda", action: "Cargar" },
    { id: "mercadopago", title: "Mercado Pago", done: "Credencial cargada.", missing: "Falta MERCADOPAGO_ACCESS_TOKEN." },
    { id: "correo", title: "Correo Argentino", done: "Usuario de MiCorreo cargado.", missing: "Faltan los datos de MiCorreo (MICORREO_USER)." },
  ]],
  ["Avisos", [
    { id: "email", title: "Correos a los compradores", done: "Servidor de correo cargado.", missing: "Falta SMTP_URL: hoy no se envían." },
  ]],
]

const SetupPage = () => {
  const [steps, setSteps] = useState<Record<SetupStepId, boolean>>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch("/admin/setup", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((body) => setSteps(body.steps))
      .catch(() => setFailed(true))
  }, [])

  const values = Object.values(steps ?? {})
  const done = values.filter(Boolean).length

  return (
    <div className="flex flex-col gap-3">
      <Container className="p-6">
        <Heading>Puesta en marcha</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {failed ? "No se pudo cargar. Recargá la página." : steps ? `${done} de ${values.length} listos` : "Cargando..."}
        </Text>
        {steps && (
          <div
            role="progressbar"
            aria-label="Avance"
            aria-valuemin={0}
            aria-valuemax={values.length}
            aria-valuenow={done}
            className="bg-ui-bg-component mt-2 h-2 overflow-hidden rounded-full"
          >
            <div className="bg-ui-tag-green-icon h-full" style={{ width: `${(done / values.length) * 100}%` }} />
          </div>
        )}
      </Container>

      {steps && GROUPS.map(([group, list]) => (
        <Container key={group} className="divide-y p-0">
          <Heading level="h2" className="px-6 py-4">{group}</Heading>
          {list.map((step) => (
            <div key={step.id} className="flex flex-wrap items-center gap-3 px-6 py-3">
              {steps[step.id] ? (
                <CheckCircleSolid className="text-ui-tag-green-icon" aria-label="Listo" />
              ) : (
                <span role="img" aria-label="Falta" className="border-ui-border-strong size-[15px] rounded-full border-2" />
              )}
              <div className="min-w-[200px] flex-1">
                <Text size="small" weight="plus">{step.title}</Text>
                <Text size="small" className="text-ui-fg-subtle">{steps[step.id] ? step.done : step.missing}</Text>
              </div>
              {step.to ? (
                <Button size="small" variant="secondary" asChild>
                  <Link to={step.to}>{steps[step.id] ? "Cambiar" : step.action}</Link>
                </Button>
              ) : (
                <StatusBadge color="grey">En el servidor</StatusBadge>
              )}
            </div>
          ))}
        </Container>
      ))}
    </div>
  )
}

export const config = defineRouteConfig({ label: "Puesta en marcha", icon: RocketLaunch, rank: 1 })

export default SetupPage
