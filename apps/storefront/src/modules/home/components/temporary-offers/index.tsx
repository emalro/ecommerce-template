"use client"

import { ChevronLeft, ChevronRight } from "@medusajs/icons"
import { ReactNode, useEffect, useRef, useState } from "react"

const clock = (ms: number) => {
  const days = Math.floor(ms / 86_400_000)
  const time = [(ms / 3_600_000) % 24, (ms / 60_000) % 60, (ms / 1000) % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":")
  return days ? `${days} d ${time}` : time
}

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
        <h2 className="text-xl small:text-2xl">Ofertas temporales</h2>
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
            <p className="mb-2 txt-small-plus text-ui-fg-subtle">
              Termina en{" "}
              <span className="tabular-nums text-ui-fg-base" data-testid="offer-countdown">
                {now ? clock(Date.parse(item.endsAt) - now) : "--:--:--"}
              </span>
            </p>
            <div className="flex-1">{item.card}</div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default TemporaryOffers
