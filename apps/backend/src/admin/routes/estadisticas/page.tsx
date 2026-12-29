import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChartBar } from "@medusajs/icons"
import { Button, Container, Heading, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { customers, customersCsv, PERIODS, statistics, toCsv } from "../../../lib/statistics"

type Stats = ReturnType<typeof statistics> & { truncated: boolean }

const BAR = "#2a78d6"

const money = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n)

const shortDay = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", { day: "numeric", month: "short" })

const label = (days: number) => (days === 1 ? "Hoy" : `${days} días`)

const Figure = (props: { title: string; value: string; change?: number; unit: string; days: number }) => {
  const previous = props.days === 1 ? "ayer" : `los ${props.days} días anteriores`
  return (
    <Container className="flex-1 basis-40 p-4">
      <Text size="small" className="text-ui-fg-subtle">
        {props.title}
      </Text>
      <Heading level="h1">{props.value}</Heading>
      <Text
        size="small"
        className={
          !props.change
            ? "text-ui-fg-subtle"
            : props.change > 0
              ? "text-ui-tag-green-text"
              : "text-ui-fg-error"
        }
      >
        {props.change === undefined
          ? `Sin ventas para comparar con ${previous}`
          : props.change === 0
            ? `Igual que ${previous}`
            : `${props.change > 0 ? "Subió" : "Bajó"} ${Math.abs(props.change)}${props.unit} contra ${previous}`}
      </Text>
    </Container>
  )
}

const Ranking = (props: { title: string; rows: Stats["payments"]; format: (n: number) => string }) => (
  <Container className="flex flex-1 basis-72 flex-col gap-y-4">
    <Heading level="h2">{props.title}</Heading>
    {props.rows.map((row) => (
      <div key={row.name}>
        <div className="flex justify-between gap-3">
          <Text size="small">{row.name}</Text>
          <Text size="small" weight="plus">
            {props.format(row.total)}
          </Text>
        </div>
        <div
          className="mt-1 h-2 rounded-r"
          style={{ width: `${(row.total / props.rows[0].total) * 100}%`, background: BAR }}
        />
      </div>
    ))}
  </Container>
)

const save = (content: string, name: string) => {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

const download = (stats: Stats, days: number) => save(toCsv(stats.rows), `pedidos-cobrados-${days}-dias.csv`)

const downloadCustomers = async () => {
  try {
    const res = await fetch("/admin/statistics/customers", { credentials: "include" })
    if (!res.ok) throw new Error()
    const data: { customers: ReturnType<typeof customers>; truncated: boolean } = await res.json()
    save(customersCsv(data.customers), "clientes.csv")
    if (data.truncated) toast.warning("La lista puede estar incompleta: solo cuenta los últimos 2000 registros.")
  } catch {
    toast.error("No se pudo descargar la lista de clientes")
  }
}

const CustomersButton = () => (
  <Button size="small" variant="secondary" onClick={downloadCustomers}>
    Descargar clientes (Excel)
  </Button>
)

const StatisticsPage = () => {
  const [days, setDays] = useState(30)
  const [stats, setStats] = useState<Stats>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // Si se cambia de período antes de que responda, la respuesta vieja se descarta.
    let current = true
    setStats(undefined)
    setFailed(false)
    fetch(`/admin/statistics?days=${days}`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => current && setStats(data))
      .catch(() => current && setFailed(true))
    return () => {
      current = false
    }
  }, [days])

  const change = (now: number, before: number) =>
    before ? Math.round(((now - before) / before) * 100) : undefined
  const max = Math.max(1, ...(stats?.byDay.map((d) => d.total) ?? []))

  return (
    <div className="flex flex-col gap-y-3">
      <Container className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <Heading level="h1">Estadísticas</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Ventas cobradas, con IVA, sin cancelados ni devoluciones.
          </Text>
        </div>
        <div className="flex gap-1" role="group" aria-label="Período">
          {PERIODS.map((p) => (
            <Button
              key={p}
              size="small"
              variant={p === days ? "primary" : "transparent"}
              aria-pressed={p === days}
              onClick={() => setDays(p)}
            >
              {label(p)}
            </Button>
          ))}
        </div>
      </Container>

      {failed && <Container>No se pudieron cargar las estadísticas. Recargá la página.</Container>}
      {!stats && !failed && <Container>Cargando…</Container>}

      {stats && (
        <>
          {stats.truncated && (
            <Container>Solo se cuentan los últimos 2000 pedidos: los totales pueden estar incompletos.</Container>
          )}
          <div className="flex flex-wrap gap-3">
            <Figure title="Facturación" value={money(stats.total)} change={change(stats.total, stats.previous.total)} unit="%" days={days} />
            <Figure title="Pedidos" value={String(stats.orders)} change={change(stats.orders, stats.previous.orders)} unit="%" days={days} />
            <Figure title="Ticket promedio" value={money(stats.average)} change={change(stats.average, stats.previous.average)} unit="%" days={days} />
            <Figure
              title="Compradores que repiten"
              value={`${stats.repeat}%`}
              change={stats.previous.orders ? stats.repeat - stats.previous.repeat : undefined}
              unit=" puntos"
              days={days}
            />
          </div>

          {!!stats.unpaid.orders && (
            <Container className="flex flex-wrap justify-between gap-2">
              <Text size="small">
                Además hay <strong>{money(stats.unpaid.total)} sin cobrar</strong> en {stats.unpaid.orders}{" "}
                {stats.unpaid.orders === 1 ? "pedido" : "pedidos"}.
              </Text>
              <Link to="/pendientes" className="txt-small text-ui-fg-interactive">
                Ver en Pendientes
              </Link>
            </Container>
          )}

          {!stats.orders ? (
            <Container className="flex flex-wrap items-center justify-between gap-3">
              <Text size="small">No hay ventas cobradas en este período.</Text>
              <CustomersButton />
            </Container>
          ) : (
            <>
              {days > 1 && (
                <Container>
                  <Heading level="h2">Facturación por día</Heading>
                  <Text size="small" className="text-ui-fg-subtle">
                    Día de más ventas: {money(max)}
                  </Text>
                  <div className="mt-3 flex h-52 items-end border-b" style={{ gap: days > 30 ? 1 : 4 }}>
                    {stats.byDay.map((d) => (
                      <div
                        key={d.date}
                        className="flex h-full flex-1 items-end"
                        title={`${shortDay(d.date)}: ${money(d.total)}, ${d.orders} ${d.orders === 1 ? "pedido" : "pedidos"}`}
                      >
                        <div className="w-full rounded-t" style={{ height: `${(d.total / max) * 100}%`, background: BAR }} />
                      </div>
                    ))}
                  </div>
                  <div className="text-ui-fg-subtle txt-compact-small mt-1 flex justify-between">
                    <span>{shortDay(stats.byDay[0].date)}</span>
                    <span>{shortDay(stats.byDay[days - 1].date)}</span>
                  </div>
                  <details className="txt-small mt-3">
                    <summary className="text-ui-fg-interactive cursor-pointer">Ver como tabla</summary>
                    <table className="mt-2 w-full">
                      <thead>
                        <tr>
                          <th className="text-left">Día</th>
                          <th className="text-right">Pedidos</th>
                          <th className="text-right">Facturación</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.byDay.map((d) => (
                          <tr key={d.date}>
                            <td>{shortDay(d.date)}</td>
                            <td className="text-right">{d.orders}</td>
                            <td className="text-right">{money(d.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </Container>
              )}

              <div className="flex flex-wrap gap-3">
                <Ranking title="Medios de pago" rows={stats.payments} format={money} />
                <Ranking title="Formas de envío" rows={stats.shipping} format={(n) => `${n} ${n === 1 ? "pedido" : "pedidos"}`} />
              </div>

              <Container className="divide-y p-0">
                <Heading level="h2" className="px-6 py-4">
                  Productos que más facturan
                </Heading>
                {stats.products.map((p) => (
                  <div key={p.id} className="flex flex-wrap justify-between gap-x-4 px-6 py-3">
                    <Link to={`/products/${p.id}`} className="txt-small text-ui-fg-interactive">
                      {p.title}
                    </Link>
                    <Text size="small">
                      <span className="text-ui-fg-subtle">{p.units} {p.units === 1 ? "unidad" : "unidades"}</span>
                      <strong className="ml-4">{money(p.total)}</strong>
                    </Text>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2 px-6 py-3">
                  <Button size="small" variant="secondary" onClick={() => download(stats, days)}>
                    Descargar pedidos del período (Excel)
                  </Button>
                  <CustomersButton />
                </div>
              </Container>
            </>
          )}
        </>
      )}
    </div>
  )
}

export const config = defineRouteConfig({ label: "Estadísticas", icon: ChartBar, rank: 1 })

export default StatisticsPage
