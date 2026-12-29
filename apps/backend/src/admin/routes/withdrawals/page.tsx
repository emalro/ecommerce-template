import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArrowUturnLeft } from "@medusajs/icons"
import { Button, Container, Heading, StatusBadge, Text, toast } from "@medusajs/ui"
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
        <Text size="small" className="text-ui-fg-subtle">
          Compradores que pidieron cancelar la compra desde el Botón de arrepentimiento.
        </Text>
      </div>
      {failed && <Text className="px-6 py-4">No se pudieron cargar las solicitudes.</Text>}
      {requests?.length === 0 && (
        <div className="px-6 py-10 text-center">
          <Text weight="plus">No hay solicitudes</Text>
          <Text size="small" className="text-ui-fg-subtle">
            Cuando llegue una, va a aparecer acá y en Pendientes con su código.
          </Text>
        </div>
      )}
      {!!requests?.length && (
        <ul className="divide-y border-t">
          {[...requests.filter((r) => !r.resolved_at), ...requests.filter((r) => r.resolved_at)].map(
            (r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-6 py-4">
                <div className="min-w-0 flex-1 basis-60 break-words">
                  <Text size="small" weight="plus">
                    Pedido {r.order_number}, {r.name}
                  </Text>
                  <Text size="small" className="text-ui-fg-subtle">
                    <a className="underline" href={`mailto:${r.email}`}>
                      {r.email}
                    </a>
                  </Text>
                  {r.message && <Text size="small">{r.message}</Text>}
                  <Text size="small" className="text-ui-fg-subtle">
                    {new Date(r.created_at).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", hourCycle: "h23" })}. Código {r.code}
                  </Text>
                </div>
                {r.resolved_at ? (
                  <StatusBadge color="green">Resuelta</StatusBadge>
                ) : (
                  <Button size="small" variant="secondary" onClick={() => resolve(r.id)}>
                    Marcar resuelta
                  </Button>
                )}
              </li>
            )
          )}
        </ul>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Arrepentimientos", icon: ArrowUturnLeft, nested: "/orders", rank: 2 })

export default WithdrawalsPage
