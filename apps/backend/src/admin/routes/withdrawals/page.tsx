import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Table, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Withdrawal = {
  id: string
  code: string
  name: string
  email: string
  order_number: string
  message: string | null
  created_at: string
  resolved_at: string | null
}

const WithdrawalsPage = () => {
  const [requests, setRequests] = useState<Withdrawal[]>()
  const [failed, setFailed] = useState(false)

  const load = () =>
    fetch("/admin/withdrawals", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setRequests(data.requests))
      .catch(() => setFailed(true))

  useEffect(() => {
    load()
  }, [])

  const resolve = async (id: string) => {
    const res = await fetch(`/admin/withdrawals/${id}`, {
      method: "POST",
      credentials: "include",
    }).catch(() => null)
    if (res?.ok) await load()
    else toast.error("No se pudo marcar como resuelta")
  }

  return (
    <Container className="p-0">
      <div className="px-6 py-4">
        <Heading level="h1">Arrepentimientos</Heading>
        {failed && <Text>No se pudieron cargar las solicitudes.</Text>}
        {requests?.length === 0 && <Text>Todavía no hay solicitudes.</Text>}
      </div>
      {!!requests?.length && (
        <Table>
          <Table.Header>
            <Table.Row>
              {["Fecha", "Código", "Pedido", "Nombre", "Email", "Mensaje", "Estado"].map((title) => (
                <Table.HeaderCell key={title}>{title}</Table.HeaderCell>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {requests.map((r) => (
              <Table.Row key={r.id}>
                <Table.Cell>{new Date(r.created_at).toLocaleString("es-AR")}</Table.Cell>
                <Table.Cell>{r.code}</Table.Cell>
                <Table.Cell>{r.order_number}</Table.Cell>
                <Table.Cell>{r.name}</Table.Cell>
                <Table.Cell>{r.email}</Table.Cell>
                <Table.Cell>{r.message}</Table.Cell>
                <Table.Cell>
                  {r.resolved_at ? (
                    "Resuelta"
                  ) : (
                    <Button size="small" variant="secondary" onClick={() => resolve(r.id)}>
                      Marcar resuelta
                    </Button>
                  )}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Arrepentimientos" })

export default WithdrawalsPage
