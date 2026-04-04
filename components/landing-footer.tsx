const linkCols = [
  {
    title: 'Producto',
    links: ['Funcionalidades', 'Precios', 'Changelog'],
  },
  {
    title: 'Empresa',
    links: ['Sobre nosotros', 'Blog', 'Contacto'],
  },
  {
    title: 'Seguinos',
    links: ['Instagram', 'TikTok', 'LinkedIn'],
  },
] as const

export function LandingFooter() {
  return (
    <footer className="bg-background px-4 pb-6 pt-20 sm:px-12">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-12">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between lg:gap-12">
          <div className="flex flex-col gap-3">
            <img
              src="/logo-small.svg"
              alt="Blox"
              className="h-[46px] w-[54px] object-contain"
            />
            <p className="w-full max-w-[206px] font-[family-name:var(--font-dm-sans)] text-[12.5px] leading-[1.65] text-muted-foreground">
              El sistema operativo del entrenador independiente. Hecho en LATAM.
            </p>
          </div>
          <div className="flex flex-wrap gap-12">
            {linkCols.map((col) => (
              <div key={col.title} className="flex flex-col gap-3">
                <p className="font-[family-name:var(--font-dm-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
                  {col.title}
                </p>
                <ul className="flex flex-col gap-2">
                  {col.links.map((label) => (
                    <li key={label}>
                      <a
                        href="#"
                        className="font-[family-name:var(--font-dm-sans)] text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-[family-name:var(--font-dm-mono)] text-[11.5px] text-muted-foreground">
            © 2026 Blox. Todos los derechos reservados.
          </p>
          <p className="font-[family-name:var(--font-dm-sans)] text-[11.5px] text-muted-foreground">
            🌎 Hecho en LATAM
          </p>
        </div>
      </div>
    </footer>
  )
}
