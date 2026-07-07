'use client'

type Props = {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export function BloxAdminPageHeading({ title, subtitle, actions }: Props) {
  return (
    <div
      className="mb-6 flex flex-wrap items-start justify-between gap-4"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-[#0C0E0C]">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-2xl text-sm text-[#667069]">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
