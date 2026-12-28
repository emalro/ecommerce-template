"use client"

import { clock } from "@lib/util/clock"
import { useEffect, useState } from "react"

const Countdown = ({ endsAt }: { endsAt: string }) => {
  // Sin hora en el servidor: la página es estática y el reloj arranca en el navegador.
  const [now, setNow] = useState<number>()

  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (now && Date.parse(endsAt) <= now) return <span>Campaña finalizada</span>

  return (
    <span>
      Termina en{" "}
      <span className="tabular-nums">{now ? clock(Date.parse(endsAt) - now) : "--:--:--"}</span>
    </span>
  )
}

export default Countdown
