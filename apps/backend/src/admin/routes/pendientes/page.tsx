import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

type Action =
  | { type: "capture"; paymentId: string }
  | { type: "fulfill"; orderId: string; items: { id: string; quantity: number }[] }
type Item = { label: string; href: string; action?: Action }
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

const SHOWN = 8

const PendingPage = () => {
  const [sections, setSections] = useState<Section[]>()
  const [failed, setFailed] = useState(false)

  const [setup, setSetup] = useState<Step[]>([])
  const [busy, setBusy] = useState(false)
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

  return (
    <Container className="p-0">
      <div className="px-6 py-4">
        <Heading level="h1">Pendientes</Heading>
        {failed && <Text>No se pudieron cargar los pendientes.</Text>}
        {!failed && !sections && <Text>Cargando...</Text>}
        {sections?.length === 0 && <Text>No hay nada pendiente.</Text>}
      </div>
      {setup.length > 0 && (
        <section className="border-ui-border-base border-t px-6 py-4">
          <Heading level="h2">Puesta en marcha: faltan {setup.length}</Heading>
          <ul className="mt-2 flex flex-col gap-1">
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
        </section>
      )}
      {sections?.map((section) => (
        <section key={section.title} className="border-ui-border-base border-t px-6 py-4">
          <Heading level="h2">
            {section.title} ({section.items.length})
          </Heading>
          <ul className="mt-2 flex flex-col gap-1">
            {section.items.slice(0, SHOWN).map((item, index) => (
              <li key={index} className="flex min-h-7 items-center justify-between gap-3">
                <Link className="txt-small text-ui-fg-interactive hover:underline" to={item.href}>
                  {item.label}
                </Link>
                {item.action && (
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => run(item, item.action!)}
                  >
                    {ACTIONS[item.action.type].button}
                  </Button>
                )}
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
