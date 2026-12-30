"use client"

import { clock } from "@lib/util/clock"
import { ChevronLeft, ChevronRight } from "@medusajs/icons"
import { ReactNode, useEffect, useRef, useState } from "react"

const arrow =
  "flex h-10 w-10 items-center justify-center rounded-circle border border-ui-border-base bg-card"

/** Carrusel de ofertas con cuenta regresiva; cada una desaparece al vencer. */
const TemporaryOffers = ({
  items,
}: {
  items: { id: string; endsAt: string; card: ReactNode }[]
}) => {
  // Sin hora en el servidor: la página es estática y el reloj arranca en el navegador.
  const [now, setNow] = useState<number>()
  const track = useRef<HTMLUListElement>(null)

  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const active = items.filter((i) => !now || Date.parse(i.endsAt) > now)
  if (!active.length) return null

  // Si todas vencen juntas, el contador va una sola vez en el título.
  const shared = active.every((i) => i.endsAt === active[0].endsAt)
  const countdown = (endsAt: string) => (
    <p className="txt-small-plus text-ui-fg-subtle">
      Termina en{" "}
      <span className="tabular-nums text-ui-fg-base" data-testid="offer-countdown">
        {now ? clock(Date.parse(endsAt) - now) : "--:--:--"}
      </span>
    </p>
  )

  const move = (direction: number) =>
    track.current?.scrollBy({
      left: direction * track.current.clientWidth,
      behavior: "smooth",
    })

  return (
    <section
      className="rounded-large border border-ui-border-base bg-card p-4 small:p-5"
      data-testid="temporary-offers"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="text-xl small:text-2xl">Ofertas temporales</h2>
          {shared && countdown(active[0].endsAt)}
        </div>
        <div className="hidden gap-2 small:flex">
          <button type="button" className={arrow} onClick={() => move(-1)} aria-label="Ofertas anteriores">
            <ChevronLeft />
          </button>
          <button type="button" className={arrow} onClick={() => move(1)} aria-label="Más ofertas">
            <ChevronRight />
          </button>
        </div>
      </div>
      <ul ref={track} className="flex snap-x snap-mandatory gap-3 overflow-x-auto no-scrollbar">
        {active.map((item) => (
          <li key={item.id} className="flex w-[46%] shrink-0 snap-start flex-col small:w-[calc((100%-3rem)/5)]">
            {!shared && <div className="mb-2">{countdown(item.endsAt)}</div>}
            <div className="flex-1">{item.card}</div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default TemporaryOffers
