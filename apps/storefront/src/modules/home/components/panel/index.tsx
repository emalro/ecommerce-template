import LocalizedClientLink from "@modules/common/components/localized-client-link"

const Panel = ({
  title,
  href,
  link,
  className = "",
  children,
}: {
  title: string
  href?: string
  link?: string
  className?: string
  children: React.ReactNode
}) => (
  <section className={`rounded-large border border-ui-border-base bg-card p-4 small:p-5 ${className}`}>
    <div className="mb-4 flex flex-wrap items-baseline gap-x-4">
      <h2 className="text-xl small:text-2xl">{title}</h2>
      {href && (
        <LocalizedClientLink href={href} className="txt-medium text-accent-link">
          {link}
        </LocalizedClientLink>
      )}
    </div>
    {children}
  </section>
)

export default Panel
