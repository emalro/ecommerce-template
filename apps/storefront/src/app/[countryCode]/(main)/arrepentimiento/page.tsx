import { Metadata } from "next"

import { PolicyPage } from "@modules/policies/templates"
import WithdrawalForm from "@modules/policies/withdrawal-form"

export const metadata: Metadata = {
  title: "Botón de arrepentimiento",
  description: "Revocá tu compra sin registrarte.",
}

export default function WithdrawalPage() {
  return (
    <PolicyPage title="Botón de arrepentimiento">
      <p>
        Podés arrepentirte de tu compra dentro de los 10 días corridos desde que
        recibís el producto o hacés la compra, lo último que ocurra. No hace falta
        tener cuenta ni explicar el motivo.
      </p>
      <WithdrawalForm />
    </PolicyPage>
  )
}
