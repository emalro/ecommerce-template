import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ExclamationCircle } from "@medusajs/icons"
import { Button, Checkbox, Container, Heading, Input, Label, Text, toast, usePrompt } from "@medusajs/ui"
import { FormEvent, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import type { RiskRules } from "../../../lib/risk"

type Order = {
  id: string
  display_id: number
  total: number
  currency: string
  email: string
  name: string
  dni: string
  phone: string
  address: string
  reasons: { title: string; detail: string }[]
}

const SIGNALS = [
  ["chargeback", "Contracargo anterior con el mismo DNI, email o dirección"],
  ["identity", "Un DNI con otro nombre o con varios emails"],
  ["frequency", "Varios pedidos en poco tiempo"],
  ["first_purchase", "Primera compra muy por encima del promedio"],
  ["card_holder", "Titular de la tarjeta distinto del comprador (Mercado Pago)"],
] as const

const NUMBERS = [
  ["max_orders", "Pedidos seguidos", 2, 50],
  ["window_minutes", "En cuántos minutos", 1, 1440],
  ["amount_times", "Veces el promedio", 2, 100],
] as const

const money = (o: Order) => new Intl.NumberFormat("es-AR", { style: "currency", currency: o.currency }).format(o.total)

const post = (url: string, body: unknown) =>
  fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null)

const RiskPage = () => {
  const [orders, setOrders] = useState<Order[]>()
  const [rules, setRules] = useState<RiskRules>()
  const [selected, setSelected] = useState("")
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const prompt = usePrompt()

  const load = () =>
    fetch("/admin/order-reviews", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        setOrders(data.orders)
        setRules(data.rules)
      })
      .catch(() => setFailed(true))

  useEffect(() => {
    load()
  }, [])

  const current = orders?.find((o) => o.id === selected) ?? orders?.[0]

  const decide = async (order: Order, approve: boolean) => {
    const title = approve ? `Aprobar despacho del pedido #${order.display_id}` : `Cancelar el pedido #${order.display_id}`
    const confirmed = await prompt({
      title,
      description: approve
        ? "Se va a poder preparar y enviar. Queda registrado con tu usuario."
        : "Se cancela y se registra la devolución. Mercado Pago devuelve la plata solo; si pagó por transferencia, devolvela desde tu banco. No se puede deshacer.",
      confirmText: approve ? "Aprobar despacho" : "Cancelar y devolver",
      cancelText: "Volver",
      variant: approve ? "confirmation" : "danger",
    })
    if (!confirmed) return
    setBusy(true)
    const res = approve
      ? await post(`/admin/order-reviews/${order.id}`, { action: "approve" })
      : await post(`/admin/orders/${order.id}/cancel`, {})
    if (res?.ok) toast.success(approve ? "Pedido aprobado" : "Pedido cancelado")
    else {
      const error = await res?.json().catch(() => null)
      toast.error(error?.message ?? "No se pudo completar. Probá desde el pedido.")
    }
    await load()
    setBusy(false)
  }

  const saveRules = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    const res = await post("/admin/order-reviews", rules)
    if (res?.ok) {
      toast.success("Guardado")
      await load()
    } else toast.error("No se pudo guardar. Revisá que los números estén dentro del rango.")
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-3">
      <Container className="p-0">
        <div className="px-6 py-4">
          <Heading level="h1">Pedidos para revisar</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Una señal no prueba fraude: mirá el caso antes de decidir. No se pueden preparar hasta que los apruebes.
          </Text>
        </div>
        {failed && <Text className="border-t px-6 py-4">No se pudieron cargar los pedidos.</Text>}
        {orders?.length === 0 && <Text className="border-t px-6 py-4">No hay pedidos para revisar.</Text>}
        {!!orders?.length && (
          <ul className="divide-y border-t">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
                <div className="min-w-0 flex-1 basis-60">
                  <Text size="small" weight="plus">Pedido #{o.display_id}, {money(o)}</Text>
                  <Text size="small" className="text-ui-fg-subtle">{o.reasons.map((r) => r.title).join(". ")}.</Text>
                </div>
                <Button size="small" variant="secondary" aria-pressed={current?.id === o.id} onClick={() => setSelected(o.id)}>
                  Revisar pedido
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Container>

      {current && (
        <Container className="divide-y p-0">
          <Heading level="h2" className="px-6 py-4">Por qué se marcó el pedido #{current.display_id}</Heading>
          {current.reasons.map((r) => (
            <div key={r.title} className="px-6 py-3">
              <Text size="small" weight="plus">{r.title}</Text>
              <Text size="small" className="text-ui-fg-subtle">{r.detail}</Text>
            </div>
          ))}
          <div className="break-words px-6 py-3">
            <Text size="small" weight="plus">{current.name || "Comprador"}</Text>
            <Text size="small" className="text-ui-fg-subtle">
              {[current.dni && `DNI ${current.dni}`, current.phone, current.email, current.address].filter(Boolean).join(", ")}
            </Text>
            <Link className="txt-small text-ui-fg-interactive hover:underline" to={`/orders/${current.id}`}>Ver pedido</Link>
          </div>
          <div className="flex flex-wrap gap-2 px-6 py-4">
            <Button size="small" variant="secondary" disabled={busy} onClick={() => decide(current, false)}>Cancelar y devolver</Button>
            <Button size="small" disabled={busy} onClick={() => decide(current, true)}>Aprobar despacho</Button>
          </div>
        </Container>
      )}

      {rules && (
        <Container className="p-0">
          <form onSubmit={saveRules} className="flex flex-col gap-3 px-6 py-4">
            <Heading level="h2">Qué se marca</Heading>
            {SIGNALS.map(([key, label]) => (
              <div key={key} className="flex items-center gap-2">
                <Checkbox id={key} checked={rules[key]} onCheckedChange={(v) => setRules({ ...rules, [key]: v === true })} />
                <Label htmlFor={key} size="small">{label}</Label>
              </div>
            ))}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {NUMBERS.map(([key, label, min, max]) => (
                <div key={key} className="flex flex-col gap-1">
                  <Label htmlFor={key} size="small" weight="plus">{label}</Label>
                  <Input id={key} type="number" min={min} max={max} required value={rules[key] || ""} onChange={(e) => setRules({ ...rules, [key]: Number(e.target.value) })} />
                </div>
              ))}
            </div>
            <div><Button size="small" type="submit" disabled={busy}>Guardar cambios</Button></div>
          </form>
        </Container>
      )}
    </div>
  )
}

export const config = defineRouteConfig({ label: "Para revisar", icon: ExclamationCircle, nested: "/orders", rank: 0 })

export default RiskPage
