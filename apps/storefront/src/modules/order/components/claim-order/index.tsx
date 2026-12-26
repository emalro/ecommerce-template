"use client"

import { claimOrder } from "@lib/data/orders"
import { Button, Heading, Text } from "@modules/common/components/ui"
import { useState, useTransition } from "react"

// Vincula con un clic y no al abrir la página: los antivirus de correo abren los enlaces.
export default function ClaimOrder({ id, token }: { id: string; token: string }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof claimOrder>> | null>(null)
  const [pending, startTransition] = useTransition()

  return (
    <div className="flex flex-col gap-y-4 items-start max-w-xl mx-auto px-4 mt-10 mb-20">
      <Heading level="h1" className="text-xl">
        Sumar una compra a tu cuenta
      </Heading>
      <Text className="text-zinc-600">
        Aceptá solo si fuiste vos quien lo pidió. Si no, cerrá esta página: el pedido
        queda como está.
      </Text>
      {!result?.success && (
        <Button
          size="large"
          isLoading={pending}
          onClick={() => startTransition(async () => setResult(await claimOrder(id, token)))}
        >
          Sumar a mi cuenta
        </Button>
      )}
      {result && (
        <Text role="status" className={result.success ? "text-emerald-600" : "text-red-500"}>
          {result.success ? "Listo, ya está en Mi cuenta > Pedidos." : result.error}
        </Text>
      )}
    </div>
  )
}
