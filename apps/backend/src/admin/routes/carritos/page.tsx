import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ShoppingCart } from "@medusajs/icons"
import { Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Cart = {
  id: string
  email: string
  currency: string
  total: number
  last_activity: string
  reminder_sent_at: string | null
  items: { title: string; variant: string; quantity: number }[]
}

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(amount)

const ago = (date: string) => {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000)
  return `hace ${days} ${days === 1 ? "día" : "días"}`
}

const products = (cart: Cart) =>
  cart.items
    .map((i) => `${i.quantity > 1 ? `${i.quantity} x ` : ""}${i.title}${i.variant ? ` (${i.variant})` : ""}`)
    .join(", ")

const CartsPage = () => {
  const [carts, setCarts] = useState<Cart[]>()
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const prompt = usePrompt()

  const load = () =>
    fetch("/admin/abandoned-carts", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setCarts(data.carts))
      .catch(() => setFailed(true))

  useEffect(() => {
    load()
  }, [])

  const remind = async (cart: Cart) => {
    const confirmed = await prompt({
      title: "Enviar recordatorio",
      description: `Se manda un email a ${cart.email}. Solo se puede enviar una vez.`,
      confirmText: "Enviar",
      cancelText: "Cancelar",
      variant: "confirmation",
    })
    if (!confirmed) return

    setBusy(true)
    try {
      const res = await fetch(`/admin/abandoned-carts/${cart.id}/remind`, {
        method: "POST",
        credentials: "include",
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message)
      toast.success("Recordatorio enviado")
    } catch (error) {
      toast.error((error as Error).message || "No se pudo enviar. Probá de nuevo.")
    } finally {
      await load()
      setBusy(false)
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h1">Carritos abandonados</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Con email, sin comprar hace más de un día, de los últimos 30 días.
        </Text>
      </div>
      {failed && <Text className="px-6 py-4">No se pudieron cargar los carritos. Recargá la página.</Text>}
      {carts?.length === 0 && <Text className="px-6 py-4">No hay carritos abandonados.</Text>}
      {!!carts?.length && (
        <ul className="divide-y">
          {carts.map((cart) => (
            <li key={cart.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
              <div className="min-w-0 flex-[1_1_240px]">
                <Text size="small" weight="plus" className="break-words">{cart.email}</Text>
                <Text size="small" className="text-ui-fg-subtle">{products(cart)}</Text>
                <Text size="small" className="text-ui-fg-subtle">Dejado {ago(cart.last_activity)}</Text>
              </div>
              <Text size="small" weight="plus">{money(cart.total, cart.currency)}</Text>
              {cart.reminder_sent_at ? (
                <Text size="small" className="text-ui-fg-subtle min-w-44">
                  Recordatorio enviado el{" "}
                  {new Date(cart.reminder_sent_at).toLocaleDateString("es-AR", { day: "numeric", month: "short" })}
                </Text>
              ) : (
                <Button variant="secondary" size="small" className="min-w-44" disabled={busy} onClick={() => remind(cart)}>
                  Enviar recordatorio
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Carritos abandonados",
  icon: ShoppingCart,
  nested: "/orders",
  rank: 3,
})

export default CartsPage
