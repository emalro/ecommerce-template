import { defineRouteConfig } from "@medusajs/admin-sdk"
import { CheckCircle } from "@medusajs/icons"
import { Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

type Action =
  | { type: "capture"; paymentId: string }
  | { type: "fulfill"; orderId: string; items: { id: string; quantity: number }[] }
type Item = {
  label: string
  href: string
  action?: Action
  email?: string
  date?: string
  total?: number
  currency?: string
  left?: number
}
type Section = { title: string; items: Item[] }
type Step = { label: string; hint: string; href?: string }

const ACTIONS = {
  capture: {
    button: "Confirmar cobro",
    ask: "Confirmalo solo si ya viste la transferencia acreditada. No se puede deshacer.",
    done: "Cobro confirmado",
  },
  fulfill: {
    button: "Marcar preparado",
    ask: "Se preparan todos los productos del pedido.",
    done: "Pedido preparado",
  },
}

const request = (action: Action) =>
  action.type === "capture"
    ? { url: `/admin/payments/${action.paymentId}/capture`, body: {} }
    : { url: `/admin/orders/${action.orderId}/fulfillments`, body: { items: action.items } }

const SHOWN = 3
// En esta sección la acción es cargar el seguimiento, que se hace dentro del pedido.
const TRACKING = "Preparados sin despachar"

const detail = (item: Item) =>
  [item.email, item.date && new Date(item.date).toLocaleDateString("es-AR", { day: "numeric", month: "short" })]
    .filter(Boolean)
    .join(", ")

const money = (item: Item) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: item.currency ?? "ars" }).format(item.total!)

const PendingPage = () => {
  const [sections, setSections] = useState<Section[]>()
  const [failed, setFailed] = useState(false)

  const [setup, setSetup] = useState<Step[]>([])
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState<string[]>([])
  const prompt = usePrompt()

  const load = () =>
    fetch("/admin/pending", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        setSections(data.sections.filter((s: Section) => s.items.length))
        setSetup(data.setup)
      })
      .catch(() => setFailed(true))

  useEffect(() => {
    load()
  }, [])

  const run = async (item: Item, action: Action) => {
    const { button, ask, done } = ACTIONS[action.type]
    const confirmed = await prompt({
      title: `${button}: ${item.label}`,
      description: ask,
      confirmText: button,
      cancelText: "Cancelar",
      variant: "confirmation",
    })
    if (!confirmed) return
    setBusy(true)
    const { url, body } = request(action)
    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null)
    if (res?.ok) {
      toast.success(done)
    } else {
      const error = await res?.json().catch(() => null)
      toast.error(error?.message ?? "No se pudo completar. Probá desde el pedido.")
    }
    await load()
    setBusy(false)
  }

  const show = (title: string) =>
    document.getElementById(title)?.scrollIntoView({ behavior: "smooth", block: "start" })

  return (
    <div className="flex flex-col gap-3">
      <Container className="px-6 py-4">
        <Heading level="h1">Pendientes</Heading>
        {failed && <Text>No se pudieron cargar los pendientes.</Text>}
        {!failed && !sections && <Text>Cargando...</Text>}
        {sections?.length === 0 && <Text>No hay nada pendiente.</Text>}
      </Container>

      {!!sections?.length && (
        <ul className="flex flex-wrap gap-3">
          {sections.map((section) => (
            <li key={section.title} className="flex-1 basis-36">
              <button
                type="button"
                onClick={() => show(section.title)}
                className="bg-ui-bg-base shadow-elevation-card-rest hover:bg-ui-bg-base-hover h-full w-full rounded-lg px-4 py-3 text-left"
              >
                <span className="h1-core block text-2xl">{section.items.length}</span>
                <span className="txt-small text-ui-fg-subtle">{section.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {setup.length > 0 && (
        <Container className="px-6 py-4">
          <details>
            <summary className="txt-compact-medium-plus cursor-pointer">
              Puesta en marcha: {setup.length === 1 ? "falta 1 paso" : `faltan ${setup.length} pasos`}
            </summary>
            <ul className="mt-3 flex flex-col gap-1">
              {setup.map((step) => (
                <li key={step.label} className="txt-small">
                  {step.href ? (
                    <Link className="text-ui-fg-interactive hover:underline" to={step.href}>
                      {step.label}
                    </Link>
                  ) : (
                    <span className="font-medium">{step.label}</span>
                  )}
                  <span className="text-ui-fg-subtle">. {step.hint}</span>
                </li>
              ))}
            </ul>
          </details>
        </Container>
      )}

      {sections?.map((section) => {
        const all = expanded.includes(section.title)
        return (
          <Container key={section.title} id={section.title} className="divide-y p-0">
            <Heading level="h2" className="px-6 py-4">{section.title}</Heading>
            <ul className="divide-y">
              {section.items.slice(0, all ? undefined : SHOWN).map((item, index) => (
                <li key={index} className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <Link className="txt-compact-small-plus text-ui-fg-interactive hover:underline" to={item.href}>
                      {item.label}
                    </Link>
                    {detail(item) && (
                      <Text size="small" className="text-ui-fg-subtle break-words">{detail(item)}</Text>
                    )}
                  </div>
                  {item.total !== undefined && (
                    <Text size="small" weight="plus" className="tabular-nums">{money(item)}</Text>
                  )}
                  {item.left !== undefined && (
                    <Text size="small" weight="plus" className={item.left ? "" : "text-ui-fg-error"}>
                      Quedan {item.left}
                    </Text>
                  )}
                  {item.action && (
                    <Button size="small" variant="secondary" disabled={busy} onClick={() => run(item, item.action!)}>
                      {ACTIONS[item.action.type].button}
                    </Button>
                  )}
                  {section.title === TRACKING && (
                    <Button size="small" variant="secondary" asChild>
                      <Link to={item.href}>Cargar seguimiento</Link>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {section.items.length > SHOWN && (
              <div className="px-6 py-3">
                <Button
                  size="small"
                  variant="transparent"
                  aria-expanded={all}
                  onClick={() =>
                    setExpanded((list) =>
                      all ? list.filter((t) => t !== section.title) : [...list, section.title]
                    )
                  }
                >
                  {all ? "Ver menos" : `Ver los ${section.items.length}`}
                </Button>
              </div>
            )}
          </Container>
        )
      })}
    </div>
  )
}

export const config = defineRouteConfig({ label: "Pendientes", icon: CheckCircle, rank: 0 })

export default PendingPage
