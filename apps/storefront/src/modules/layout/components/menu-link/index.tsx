import { MenuItem } from "@lib/util/store-menu"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/** Enlace del menú: los de afuera se abren en otra pestaña. */
export default function MenuLink({ item, className }: { item: MenuItem; className: string }) {
  return item.href!.startsWith("/") ? (
    <LocalizedClientLink href={item.href!} className={className}>
      {item.label}
    </LocalizedClientLink>
  ) : (
    <a href={item.href} target="_blank" rel="noreferrer" className={className}>
      {item.label}
    </a>
  )
}
