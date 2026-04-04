export function Footer() {
  return (
    <footer className="py-20 px-6 md:px-12">
      <div className="max-w-[1344px] mx-auto">
        <div className="flex flex-col md:flex-row items-start justify-between gap-8 mb-10">
          <div className="flex flex-col gap-3">
            <div className="font-sans font-bold italic text-xl text-foreground">Blox</div>
            <p className="font-sans text-xs text-muted-foreground leading-relaxed max-w-[206px]">
              El sistema operativo del entrenador independiente. Hecho en LATAM.
            </p>
          </div>

          <div className="flex gap-12 flex-wrap">
            <div>
              <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground mb-5">
                Producto
              </div>
              <a href="#funcionalidades" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                Funcionalidades
              </a>
              <a href="#precios" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                Precios
              </a>
              <a href="#" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                Changelog
              </a>
            </div>

            <div>
              <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground mb-5">
                Empresa
              </div>
              <a href="#" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                Sobre nosotros
              </a>
              <a href="#" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                Blog
              </a>
              <a href="#" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                Contacto
              </a>
            </div>

            <div>
              <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground mb-5">
                Seguinos
              </div>
              <a href="#" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                Instagram
              </a>
              <a href="#" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                TikTok
              </a>
              <a href="#" className="block font-sans font-medium text-[13px] text-muted-foreground mb-3 hover:text-primary transition-colors">
                LinkedIn
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-border pt-5 flex items-center justify-between flex-wrap gap-4">
          <span className="font-mono text-[11.5px] text-muted-foreground">
            © 2026 Blox. Todos los derechos reservados.
          </span>
          <span className="font-mono text-[11.5px] text-muted-foreground">
            🌎 Hecho en LATAM
          </span>
        </div>
      </div>
    </footer>
  )
}
