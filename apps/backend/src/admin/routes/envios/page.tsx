import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Checkbox, Container, Heading, Table, Text, toast } from "@medusajs/ui"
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
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>
                <Checkbox
                  aria-label="Seleccionar todos los pendientes"
                  checked={!!pending.length && selected.length === pending.length}
                  onCheckedChange={(on) => setSelected(on ? pending.map((o) => o.id) : [])}
                />
              </Table.HeaderCell>
              {["Pedido", "Fecha", "Destinatario", "Destino", "Estado"].map((title) => (
                <Table.HeaderCell key={title}>{title}</Table.HeaderCell>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {orders.map((o) => (
              <Table.Row key={o.id}>
                <Table.Cell>
                  <Checkbox
                    aria-label={`Seleccionar pedido ${o.display_id}`}
                    disabled={!!o.sent_at}
                    checked={selected.includes(o.id)}
                    onCheckedChange={(on) =>
                      setSelected(on ? [...selected, o.id] : selected.filter((id) => id !== o.id))
                    }
                  />
                </Table.Cell>
                <Table.Cell>
                  <a className="underline" href={`/app/orders/${o.id}`}>
                    #{o.display_id}
                  </a>
                </Table.Cell>
                <Table.Cell>{new Date(o.created_at).toLocaleDateString("es-AR")}</Table.Cell>
                <Table.Cell>{o.recipient}</Table.Cell>
                <Table.Cell>{o.destination}</Table.Cell>
                <Table.Cell>{o.sent_at ? "En MiCorreo" : "Pendiente"}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Envíos" })

export default ShipmentsPage
