import { Metadata } from "next"

import { getStorePolicies } from "@lib/data/store-policies"
import { PoliciesUnavailable, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Política de devoluciones",
  description: "Cómo devolver productos y pedir el reintegro.",
}

export default async function ReturnsPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const { current } = await getStorePolicies(countryCode)

  return (
    <PolicyPage title="Política de devoluciones">
      {current ? (
        <>
          <p>
            Podés devolver productos dentro de los {current.returnWindowDays} días desde la entrega. Las devoluciones se envían por correo.
          </p>
          <p>
            {current.freeReturns
              ? "El envío de devolución es gratis."
              : "El envío de devolución corre por cuenta del comprador."}
          </p>
        </>
      ) : (
        <PoliciesUnavailable />
      )}
    </PolicyPage>
  )
}
