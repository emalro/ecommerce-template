import { Metadata } from "next"

import LoginTemplate from "@modules/account/templates/login-template"

export const metadata: Metadata = {
  title: "Ingresar",
  description: "Ingresá a tu cuenta.",
}

export default function Login() {
  return <LoginTemplate />
}
