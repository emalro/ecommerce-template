import { defineRouteConfig } from "@medusajs/admin-sdk"
import { TruckFast } from "@medusajs/icons"
import { Button, Checkbox, Container, Heading, StatusBadge, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Order = {
  id: string
  display_id: number
  created_at: string
  recipient: string
  destination: string
  sent_at: string | null
}

const ShipmentsPage = () => {
  const [orders, setOrders] = useState<Order[]>()
  const [configured, setConfigured] = useState(true)
  const [selected, setSelected] = useState<string[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [failed, setFailed] = useState(false)
  const [sending, setSending] = useState(false)

  const load = () =>
    fetch("/admin/correo/orders", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        setOrders(data.orders)
        setConfigured(data.configured)
      })
      .catch(() => setFailed(true))

  useEffect(() => {
    load()
  }, [])

  const send = async () => {
    setSending(true)
    setErrors([])
    const res = await fetch("/admin/correo/import", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ order_ids: selected }),
    }).catch(() => null)
    if (res?.ok) {
      const { results } = await res.json()
      const problems = results.filter((r: { error: string | null }) => r.error)
      setErrors(problems.map((r: any) => `Pedido #${r.display_id}: ${r.error}`))
      const sent = results.length - problems.length
      if (sent) toast.success(`${sent} cargado(s) en MiCorreo`)
      setSelected([])
      await load()
    } else {
      toast.error("No se pudo enviar a MiCorreo")
    }
    setSending(false)
  }

  const pending = orders?.filter((o) => !o.sent_at) ?? []

  return (
    <Container className="p-0">
      <div className="flex items-center justify-between gap-4 px-6 py-4">
        <div>
          <Heading level="h1">Envíos</Heading>
          <Text size="small">
            Pedidos con Correo Argentino. Después de cargarlos, el rótulo se saca desde{" "}
            <a
              className="underline"
              href="https://www.correoargentino.com.ar/MiCorreo/public/"
              target="_blank"
              rel="noreferrer"
            >
              MiCorreo
            </a>
            .
          </Text>
        </div>
        <Button size="small" isLoading={sending} disabled={!selected.length} onClick={send}>
          Enviar a MiCorreo
        </Button>
      </div>
      <div className="px-6">
        {failed && <Text>No se pudieron cargar los pedidos.</Text>}
        {!configured && <Text>Faltan las credenciales de MiCorreo en el archivo .env.</Text>}
        {orders?.length === 0 && <Text>Todavía no hay pedidos con Correo Argentino.</Text>}
        {errors.map((error) => (
          <Text key={error} className="text-ui-fg-error">
            {error}
          </Text>
        ))}
      </div>
      {!!orders?.length && (
        <ul className="divide-y border-t">
          {!!pending.length && (
            <li className="px-6 py-3">
              <label className="flex items-center gap-3">
                <Checkbox
                  checked={selected.length === pending.length}
                  onCheckedChange={(on) => setSelected(on ? pending.map((o) => o.id) : [])}
                />
                <Text size="small">Seleccionar los pendientes ({pending.length})</Text>
              </label>
            </li>
          )}
          {[...pending, ...orders.filter((o) => o.sent_at)].map((o) => (
            <li key={o.id} className="flex items-start gap-3 px-6 py-3">
              <Checkbox
                className="mt-0.5"
                aria-label={`Seleccionar pedido ${o.display_id}`}
                disabled={!!o.sent_at}
                checked={selected.includes(o.id)}
                onCheckedChange={(on) =>
                  setSelected(on ? [...selected, o.id] : selected.filter((id) => id !== o.id))
                }
              />
              <div className="min-w-0 flex-1">
                <Text size="small" weight="plus">
                  <a className="underline" href={`/app/orders/${o.id}`}>
                    #{o.display_id}
                  </a>{" "}
                  {o.recipient}
                </Text>
                <Text size="small" className="text-ui-fg-subtle">
                  {o.destination}
                </Text>
                <Text size="small" className="text-ui-fg-subtle">
                  {new Date(o.created_at).toLocaleDateString("es-AR")}
                </Text>
              </div>
              <StatusBadge color={o.sent_at ? "green" : "orange"}>
                {o.sent_at ? "En MiCorreo" : "Pendiente"}
              </StatusBadge>
            </li>
          ))}
        </ul>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Envíos", icon: TruckFast, nested: "/orders", rank: 1 })

export default ShipmentsPage
