// Campos de Ajustes > Apariencia y ventas. Se guardan en la metadata de la región Argentina.
type Kind = "text" | "email" | "phone" | "color" | "image" | "logo" | "cuit" | "cbu" | "number" | "boolean" | "textarea"

export type Field = { key: string; label: string; kind?: Kind; hint?: string; defaultOn?: boolean }

export const TABS = ["Marca", "Ventas", "Cobros y contacto", "Envíos y devoluciones"] as const

export const SECTIONS: { tab: (typeof TABS)[number]; title: string; hint?: string; fields: Field[] }[] = [
  {
    tab: "Marca",
    title: "Marca",
    fields: [
      { key: "store_name", label: "Nombre de la tienda" },
      { key: "store_logo", label: "Logo", kind: "logo", hint: "PNG, JPG o WebP. Sale en el recibo de entrega." },
      { key: "accent_color", label: "Color de los botones", kind: "color", hint: "Ej: #7a1f4d. También se usa en enlaces y contadores." },
    ],
  },
  {
    tab: "Marca",
    title: "Portada de la tienda",
    hint: "Es la última imagen del carrusel. Si no hay campañas, la única.",
    fields: [
      { key: "hero_title", label: "Título de la portada", hint: "Vacío: usa el nombre." },
      { key: "hero_subtitle", label: "Subtítulo" },
      { key: "hero_button", label: "Texto del botón", hint: "Vacío: Ver productos." },
      { key: "hero_image", label: "Foto para escritorio", kind: "image" },
      { key: "hero_image_mobile", label: "Foto para celular (opcional)", kind: "image" },
    ],
  },
  {
    tab: "Ventas",
    title: "Ventas",
    fields: [
      {
        key: "free_shipping_from",
        label: "Envío gratis desde ($)",
        kind: "number",
        hint: "Descuenta el envío al comprar. Vacío: no hay envío gratis.",
      },
      {
        key: "installments_interest_free",
        label: "Cuotas sin interés",
        kind: "number",
        hint: "Solo si las tenés activadas en Mercado Pago. Vacío: no se muestran.",
      },
      {
        key: "size_guide",
        label: "Guía de talles",
        kind: "textarea",
        hint: "Una fila por línea, columnas separadas por coma. La primera son los títulos.",
      },
    ],
  },
  {
    tab: "Cobros y contacto",
    title: "Contacto",
    fields: [
      { key: "contact_email", label: "Email", kind: "email", hint: "También recibe los avisos." },
      { key: "contact_whatsapp", label: "WhatsApp", kind: "phone", hint: "Con código de país." },
    ],
  },
  {
    tab: "Ventas",
    title: "Datos que se piden al comprar",
    hint: "Nombre y apellido se piden siempre.",
    fields: [
      { key: "require_dni", label: "Exigir DNI", kind: "boolean", defaultOn: true },
      { key: "require_phone", label: "Exigir teléfono", kind: "boolean", defaultOn: true },
      { key: "require_terms", label: "Pedir que acepte los términos antes de pagar", kind: "boolean", defaultOn: true },
    ],
  },
  {
    tab: "Cobros y contacto",
    title: "Datos fiscales",
    hint: "Salen en el recibo de entrega.",
    fields: [
      { key: "legal_name", label: "Razón social" },
      { key: "cuit", label: "CUIT", kind: "cuit" },
    ],
  },
  {
    tab: "Cobros y contacto",
    title: "Transferencia bancaria",
    fields: [
      { key: "transfer_alias", label: "Alias" },
      { key: "transfer_cbu", label: "CBU o CVU", kind: "cbu", hint: "22 números." },
      { key: "transfer_holder", label: "Titular" },
    ],
  },
  {
    tab: "Envíos y devoluciones",
    title: "Envíos y devoluciones",
    hint: "Es lo que informan esas páginas. No cambia lo que se cobra al comprar. Si falta un número, no se muestran los datos.",
    fields: [
      { key: "shipping_rate", label: "Costo de envío informado ($)", kind: "number" },
      { key: "handling_days_min", label: "Preparación, días mínimos", kind: "number" },
      { key: "handling_days_max", label: "Preparación, días máximos", kind: "number" },
      { key: "transit_days_min", label: "Viaje, días mínimos", kind: "number" },
      { key: "transit_days_max", label: "Viaje, días máximos", kind: "number" },
      { key: "return_window_days", label: "Días para devolver", kind: "number" },
      { key: "free_returns", label: "La devolución es gratis", kind: "boolean" },
    ],
  },
]

const RULES: Partial<Record<Kind, [(value: string) => boolean, string]>> = {
  email: [(v) => /^\S+@\S+\.\S+$/.test(v), "No parece un email"],
  phone: [(v) => /^\+?[\d\s()-]{8,}$/.test(v), "Solo números, con código de país"],
  color: [(v) => /^#[0-9a-f]{6}$/i.test(v), "Usá el formato #7a1f4d"],
  image: [(v) => /^(https?:\/\/|\/)\S+$/.test(v), "Tiene que empezar con https:// o /"],
  logo: [(v) => /^https?:\/\/\S+$/.test(v), "Volvé a subir el logo"],
  cuit: [(v) => /^\d{2}-?\d{8}-?\d$/.test(v), "Tienen que ser 11 números"],
  cbu: [(v) => /^\d{22}$/.test(v), "Tienen que ser 22 números"],
  number: [(v) => /^\d+$/.test(v), "Un número entero, sin puntos"],
}

export function validateStore(values: Record<string, string>) {
  const errors: Record<string, string> = {}
  for (const { key, kind } of SECTIONS.flatMap((s) => s.fields)) {
    const rule = kind && RULES[kind]
    const value = (values[key] ?? "").trim()
    if (rule && value && !rule[0](value)) errors[key] = rule[1]
  }
  for (const range of ["handling_days", "transit_days"]) {
    const [min, max] = [values[`${range}_min`], values[`${range}_max`]]
    if (min && max && Number(min) > Number(max)) {
      errors[`${range}_max`] ??= "No puede ser menor que el mínimo"
    }
  }
  return errors
}
