interface UrgencyStripProps {
  spotsLeft: number
}

export function UrgencyStrip({ spotsLeft }: UrgencyStripProps) {
  return (
    <div className="bg-card border-b border-border py-2.5 px-4 md:px-16 flex items-center justify-center gap-2.5 text-[13px] font-medium text-muted-foreground relative z-40 mt-[72px] flex-wrap">
      <span className="w-[7px] h-[7px] rounded-full bg-destructive animate-pulse-dot shrink-0" />
      <span className="text-destructive font-bold font-mono text-xs tracking-wider">
        Solo {spotsLeft} lugares fundadores disponibles
      </span>
      <span className="text-border-dark mx-1 hidden sm:inline">·</span>
      <span className="hidden sm:inline">Plan Fundador $12 USD/mes — precio bloqueado para siempre</span>
    </div>
  )
}
