"use client"

import { requestPasswordReset, updatePassword } from "@lib/data/customer"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useActionState } from "react"

// Sin token pide el enlace; con el token del enlace cambia la contraseña.
export default function ResetPassword({ token }: { token?: string }) {
  const [state, action] = useActionState(
    token ? updatePassword.bind(null, token) : requestPasswordReset,
    null
  )

  return (
    <div className="max-w-sm mx-auto flex flex-col gap-y-4 px-4 py-12">
      <h1 className="text-large-semi uppercase">
        {token ? "Contraseña nueva" : "Recuperar contraseña"}
      </h1>
      {state?.success ? (
        <p role="status" className="text-base-regular">
          {token
            ? "Listo, ya podés ingresar con tu contraseña nueva."
            : "Si hay una cuenta con ese email, te enviamos un enlace."}
        </p>
      ) : (
        <form action={action} className="flex flex-col gap-y-4">
          {token ? (
            <Input
              label="Contraseña nueva"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          ) : (
            <Input label="Email" name="email" type="email" autoComplete="email" required />
          )}
          <ErrorMessage error={state?.error} />
          <SubmitButton>{token ? "Guardar contraseña" : "Enviarme el enlace"}</SubmitButton>
        </form>
      )}
      <LocalizedClientLink href="/account" className="text-small-regular underline">
        Volver a ingresar
      </LocalizedClientLink>
    </div>
  )
}
