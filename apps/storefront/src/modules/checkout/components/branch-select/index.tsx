import { Agency, listCorreoAgencies } from "@lib/data/fulfillment"
import NativeSelect from "@modules/common/components/native-select"
import { useEffect, useState } from "react"

export default function BranchSelect({
  province,
  value,
  onSelect,
}: {
  province: string
  value: string
  onSelect: (code: string) => void
}) {
  const [agencies, setAgencies] = useState<Agency[] | null>()

  useEffect(() => {
    listCorreoAgencies(province).then(setAgencies)
  }, [province])

  if (agencies === undefined) {
    return <p className="text-small-regular">Buscando sucursales...</p>
  }
  if (!agencies?.length) {
    return (
      <p role="alert" className="text-small-regular">
        No encontramos sucursales en tu provincia. Elegí envío a domicilio.
      </p>
    )
  }

  return (
    <NativeSelect
      aria-label="Sucursal de Correo Argentino"
      placeholder="Elegí una sucursal"
      value={value}
      onChange={(e) => e.target.value && onSelect(e.target.value)}
      data-testid="correo-branch-select"
    >
      {agencies.map((a) => (
        <option key={a.code} value={a.code}>
          {a.name} - {a.address}
        </option>
      ))}
    </NativeSelect>
  )
}
