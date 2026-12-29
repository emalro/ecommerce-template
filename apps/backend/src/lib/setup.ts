export type SetupStepId =
  | "contact"
  | "cover"
  | "products"
  | "legal"
  | "transfer"
  | "mercadopago"
  | "correo"
  | "email"

/**
 * Qué falta para vender. Los datos de la demo no cuentan como propios.
 * De las variables del servidor solo sale si están cargadas, nunca su valor.
 */
export function setupSteps(
  metadata: Record<string, unknown>,
  env: Record<string, string | undefined>,
  thumbnails: (string | null | undefined)[]
): Record<SetupStepId, boolean> {
  const text = (key: string) => String(metadata[key] ?? "").trim()
  const email = text("contact_email")
  const alias = text("transfer_alias")
  const cbu = text("transfer_cbu")
  const cover = text("hero_image")

  return {
    contact: !!text("store_name") && !!email && !email.endsWith(".example"),
    cover: (!!cover && cover !== "/portada.jpg") || !!text("accent_color"),
    products: thumbnails.length > 0 && !thumbnails.some((url) => url?.includes("/static/demo-")),
    legal: !!text("page_terms") && !!text("page_privacy"),
    transfer: (!!alias && !alias.includes(".demo.")) || /[1-9]/.test(cbu),
    mercadopago: !!env.MERCADOPAGO_ACCESS_TOKEN,
    correo: !!env.MICORREO_USER,
    email: !!env.SMTP_URL,
  }
}
