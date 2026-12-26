"use client"

import { createWithdrawal } from "@lib/data/withdrawal"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import { useActionState } from "react"

const WithdrawalForm = () => {
  const [state, action] = useActionState(createWithdrawal, null)

  if (state?.code) {
    return (
      <div role="status" data-testid="withdrawal-code">
        <p>
          Recibimos tu solicitud. Tu código es <strong>{state.code}</strong>.
        </p>
        <p className="text-ui-fg-subtle">Guardalo: identifica tu pedido de revocación.</p>
      </div>
    )
  }

  return (
    <form action={action} className="flex flex-col gap-y-2 max-w-md">
      <Input label="Nombre y apellido" name="name" maxLength={100} required />
      <Input label="Email" name="email" type="email" maxLength={200} required />
      <Input label="Número de pedido" name="order_number" maxLength={30} required />
      <label className="flex flex-col gap-y-1 text-small-regular">
        Comentario (opcional)
        <textarea
          name="message"
          maxLength={1000}
          rows={3}
          className="border border-ui-border-base rounded-md p-3 bg-ui-bg-field"
        />
      </label>
      <ErrorMessage error={state?.error} data-testid="withdrawal-error" />
      <SubmitButton data-testid="withdrawal-submit">Enviar solicitud</SubmitButton>
    </form>
  )
}

export default WithdrawalForm
