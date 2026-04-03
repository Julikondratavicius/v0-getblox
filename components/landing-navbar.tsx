export function LandingNavbar() {
  return (
    <nav
      className="fixed top-6 left-1/2 z-50 flex w-[540px] max-w-[calc(100%-2rem)] -translate-x-1/2 items-center justify-between rounded-[40px] bg-[rgba(250,250,248,0.6)] px-6 py-3 backdrop-blur-sm"
      aria-label="Principal"
    >
      <img
        src="/logo.svg"
        alt="Blox"
        className="h-[46px] w-[78px] object-contain"
      />
      <div className="flex items-center gap-5">
        <a
          href="#why"
          className="font-[family-name:var(--font-general-sans)] px-2 py-1 text-sm font-medium text-[#0f3e17]"
        >
          ¿Porqué Blox?
        </a>
        <a
          href="#features"
          className="font-[family-name:var(--font-general-sans)] px-2 py-1 text-sm font-medium text-[#0f3e17]"
        >
          Funcionalidades
        </a>
      </div>
    </nav>
  )
}
