// API MiCorreo (manual 2026). Sin usuario de API no hay integración.
import { postalCode } from "./address"

const env = () => ({
  url: process.env.MICORREO_URL || "https://apitest.correoargentino.com.ar/micorreo/v1",
  user: process.env.MICORREO_USER ?? "",
  password: process.env.MICORREO_PASSWORD ?? "",
  email: process.env.MICORREO_EMAIL ?? "",
  accountPassword: process.env.MICORREO_ACCOUNT_PASSWORD ?? "",
})

export class CorreoError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(env().url + path, { ...init, signal: AbortSignal.timeout(8000) })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    throw new CorreoError(body?.message || `Correo respondió ${res.status}`, res.status)
  }
  return body as T
}

let session: { token: string; until: number } | undefined
let account: string | undefined

async function call<T>(path: string, body?: unknown): Promise<T> {
  if (!session || session.until < Date.now()) {
    const { user, password } = env()
    const basic = Buffer.from(`${user}:${password}`).toString("base64")
    const { token } = await request<{ token: string }>("/token", {
      method: "POST",
      headers: { authorization: `Basic ${basic}` },
    })
    // shortcut: se renueva cada 30 min en vez de leer "expires", que viene sin zona horaria.
    session = { token, until: Date.now() + 30 * 60_000 }
  }
  try {
    return await request<T>(path, {
      method: body ? "POST" : "GET",
      headers: {
        authorization: `Bearer ${session.token}`,
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if ((error as CorreoError).status === 401) session = undefined
    throw error
  }
}

async function customerId() {
  const { email, accountPassword } = env()
  account ??= (
    await call<{ customerId: string }>("/users/validate", { email, password: accountPassword })
  ).customerId
  return account
}

export type Box = { weight: number; height: number; width: number; length: number }
type Item = {
  quantity: unknown
  variant?: Partial<Record<keyof Box, number | null>> | null
  product?: { weight?: number | null } | null
}

// shortcut: un producto sin medidas cuenta como 30x20x5 cm y 500 g; cargarlas en cada variante.
const DEFAULT_BOX: Box = { weight: 500, height: 5, width: 20, length: 30 }

export function itemBoxes(items: Item[]) {
  return items.map((item) => ({
    quantity: Number(item.quantity),
    weight: Math.ceil(item.variant?.weight || item.product?.weight || DEFAULT_BOX.weight),
    height: Math.ceil(item.variant?.height || DEFAULT_BOX.height),
    width: Math.ceil(item.variant?.width || DEFAULT_BOX.width),
    length: Math.ceil(item.variant?.length || DEFAULT_BOX.length),
  }))
}

// Un envío es un solo bulto: con varias unidades, Correo calcula el apilado.
export async function parcel(items: Item[]): Promise<Box> {
  const boxes = itemBoxes(items)
  if (boxes.length === 1 && boxes[0].quantity === 1) {
    const { quantity, ...box } = boxes[0]
    return box
  }
  const [result] = await call<{ dimensions: Box }[]>("/rates/calculate", {
    orders: [{ id: 1, dimensions: boxes }],
  })
  const { weight, height, width, length } = result.dimensions
  return {
    weight: Math.ceil(weight),
    height: Math.ceil(height),
    width: Math.ceil(width),
    length: Math.ceil(length),
  }
}

export type DeliveryType = "D" | "S"

export async function quote(items: Item[], destination: string, type: DeliveryType) {
  const origin = process.env.MICORREO_ORIGIN_POSTAL_CODE
  const { rates } = await call<{ rates: { productType: string; price: number }[] }>("/rates", {
    customerId: await customerId(),
    postalCodeOrigin: postalCode(origin),
    postalCodeDestination: postalCode(destination),
    deliveredType: type,
    dimensions: await parcel(items),
  })
  const price = rates.find((r) => r.productType === "CP")?.price
  if (!price) {
    throw new CorreoError("Correo no devolvió tarifa para ese destino", 422)
  }
  return price
}

export type Agency = { code: string; name: string; address: string }

const agencyCache = new Map<string, { agencies: Agency[]; until: number }>()

export async function agencies(province: string): Promise<Agency[]> {
  const cached = agencyCache.get(province)
  if (cached && cached.until > Date.now()) return cached.agencies

  const query = new URLSearchParams({ customerId: await customerId(), provinceCode: province })
  const data = await call<any[]>(`/agencies?${query}`)
  const list = data
    .filter((a) => a.status === "ACTIVE" && a.services?.pickupAvailability)
    .map((a) => {
      const at = a.location?.address ?? {}
      return {
        code: a.code,
        name: a.name,
        address: [`${at.streetName ?? ""} ${at.streetNumber ?? ""}`.trim(), at.city]
          .filter(Boolean)
          .join(", "),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, "es"))
  agencyCache.set(province, { agencies: list, until: Date.now() + 60 * 60_000 })
  return list
}

export async function importShipment(shipment: Record<string, unknown>) {
  await call("/shipping/import", { customerId: await customerId(), ...shipment })
}
