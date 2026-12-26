"use client"

import { claimGuestOrders } from "@lib/data/orders"
import { Button, Heading, Text } from "@modules/common/components/ui"
import { useState, useTransition } from "react"

export default function ClaimOrders() {
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof claimGuestOrders>
  > | null>(null)
  const [pending, startTransition] = useTransition()

  return (
    <div className="flex flex-col gap-y-3 items-start">
      <Heading level="h3" className="!text-sm font-semibold text-neutral-950">
        ¿Compraste sin cuenta?
      </Heading>
      <p className="text-small-regular text-neutral-500">
        Buscamos las compras hechas con tu email y te mandamos un enlace para
        sumarlas a tu cuenta.
      </p>
      <Button
        variant="secondary"
        isLoading={pending}
        onClick={() =>
          startTransition(async () => setResult(await claimGuestOrders()))
        }
      >
        Buscar compras hechas con mi email
      </Button>
      {result && (
        <Text role="status" className="text-base-regular">
          {result.error ??
            (result.sent
              ? `Encontramos ${result.sent === 1 ? "1 compra" : `${result.sent} compras`}. Revisá tu correo para confirmar.`
              : "No encontramos compras sin vincular con tu email.")}
        </Text>
      )}
    </div>
  )
}
