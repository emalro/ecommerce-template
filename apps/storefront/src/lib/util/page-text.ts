// Formato de las páginas que se editan en el panel. Copia de backend/src/lib/page-text.ts
// (las dos apps no comparten paquete); un test del backend compara que coincidan.
export type Block =
  | { type: "title" | "p"; text: string }
  | { type: "list"; items: string[] }
  | { type: "image"; alt: string; src: string }

export function parsePageText(source: string): Block[] {
  const blocks: Block[] = []
  let open = false
  for (const raw of source.split("\n")) {
    const line = raw.trim()
    const last = blocks[blocks.length - 1]
    const image = line.match(/^!\[([^\]]*)\]\(((?:https?:\/\/|\/).+)\)$/)
    if (!line) open = false
    else if (image) {
      blocks.push({ type: "image", alt: image[1], src: image[2] })
      open = false
    } else if (line.startsWith("## ")) {
      blocks.push({ type: "title", text: line.slice(3) })
      open = false
    } else if (line.startsWith("- ")) {
      if (open && last?.type === "list") last.items.push(line.slice(2))
      else blocks.push({ type: "list", items: [line.slice(2)] })
      open = true
    } else {
      if (open && last?.type === "p") last.text += ` ${line}`
      else blocks.push({ type: "p", text: line })
      open = true
    }
  }
  return blocks
}
