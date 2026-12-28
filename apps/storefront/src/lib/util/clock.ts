export const clock = (ms: number) => {
  const days = Math.floor(ms / 86_400_000)
  const time = [(ms / 3_600_000) % 24, (ms / 60_000) % 60, (ms / 1000) % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":")
  return days ? `${days} d ${time}` : time
}
