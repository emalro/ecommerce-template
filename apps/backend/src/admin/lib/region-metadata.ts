import { useEffect, useState } from "react"

/** La metadata de la región Argentina, donde se guardan los ajustes de la tienda. */
export function useRegionMetadata() {
  const [region, setRegion] = useState<{ id: string; metadata: Record<string, unknown> }>()
  const [failed, setFailed] = useState("")

  useEffect(() => {
    fetch("/admin/regions?fields=id,metadata,*countries&limit=100", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(({ regions }) => {
        const found = regions.find((r: any) => r.countries?.some((c: any) => c.iso_2 === "ar"))
        if (found) setRegion({ id: found.id, metadata: found.metadata ?? {} })
        else setFailed("No hay una región con Argentina. Creala en Ajustes > Regiones.")
      })
      .catch(() => setFailed("No se pudieron cargar los ajustes."))
  }, [])

  // Un valor vacío borra la clave; el resto de la metadata no se toca.
  const save = async (metadata: Record<string, string>) => {
    const res = await fetch(`/admin/regions/${region!.id}`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ metadata }),
    }).catch(() => null)
    return !!res?.ok
  }

  return { region, failed, save }
}
