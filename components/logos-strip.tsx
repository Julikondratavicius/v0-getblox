export function LogosStrip() {
  const logos = [
    'Smartfit', 'Megatlon', 'Virgin Active', 'Domicilio', 
    'Online', 'Parques', 'Clubs privados', 'Consultorios'
  ]

  return (
    <div className="overflow-hidden py-5 border-t border-b border-border bg-card">
      <div className="text-center font-mono text-[0.56rem] tracking-[0.2em] uppercase text-muted-foreground mb-3.5">
        Entrenadores que trabajan en
      </div>
      <div className="flex gap-14 w-max animate-marquee">
        {[...logos, ...logos].map((logo, i) => (
          <span 
            key={i} 
            className="font-mono text-[0.68rem] font-medium text-muted-foreground whitespace-nowrap tracking-wider flex items-center gap-2"
          >
            <span className="w-3 h-px bg-current opacity-35" />
            {logo}
          </span>
        ))}
      </div>
    </div>
  )
}
