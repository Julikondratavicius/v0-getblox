'use client'

type Props = {
  value: string
  onChange: (value: string) => void
}

/** Campo trampa; no usar type="hidden" ni display:none (bots). */
export function LandingHoneypotInput({ value, onChange }: Props) {
  return (
    <input
      type="text"
      name="website"
      autoComplete="off"
      tabIndex={-1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="pointer-events-none absolute left-[-9999px] opacity-0"
      aria-hidden
    />
  )
}
