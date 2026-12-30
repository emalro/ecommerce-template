"use client"

/** Permite cambiar la respuesta al aviso de cookies: la olvida y recarga. */
export default function CookiePreferences() {
  return (
    <button
      type="button"
      className="hover:text-ui-fg-base"
      onClick={() => {
        try {
          localStorage.removeItem("cookie-consent")
        } catch {}
        location.reload()
      }}
    >
      Preferencias de cookies
    </button>
  )
}
