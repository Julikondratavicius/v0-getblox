import { BloxSplash } from '@/components/shared/blox-splash'

/**
 * Layout de la web pública. Solo existe para colgar el splash de carga en
 * getblox.io y las páginas de marketing — el resto del chrome lo pone cada
 * página. No toca `<html>` ni `<body>`: de eso se encarga el layout raíz.
 */
export default function LandingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <BloxSplash surface="web" />
      {children}
    </>
  )
}
