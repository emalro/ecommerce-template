import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useEffect } from "react"

// El panel arranca en inglés y no tiene opción para cambiar el idioma por defecto.
// Se pone en español una sola vez por navegador; después manda lo que elija cada uno.
const DefaultLanguage = () => {
  useEffect(() => {
    if (localStorage.getItem("lng_default")) {
      return
    }
    localStorage.setItem("lng_default", "es")
    localStorage.setItem("lng", "es")
    document.cookie = "lng=es; path=/; max-age=31536000; samesite=lax"
    window.location.reload()
  }, [])

  return null
}

export const config = defineWidgetConfig({ zone: "login.before" })

export default DefaultLanguage
