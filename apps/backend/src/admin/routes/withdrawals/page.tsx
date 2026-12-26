import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Table, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Withdrawal = {
  id: string
  code: string
  name: string
  email: string
  order_number: string
  message: string | null
  created_at: string
}

const WithdrawalsPage = () => {
  const [requests, setRequests] = useState<Withdrawal[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch("/admin/withdrawals", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setRequests(data.requests))
      .catch(() => setFailed(true))
  }, [])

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
              {["Fecha", "Código", "Pedido", "Nombre", "Email", "Mensaje"].map((title) => (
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
