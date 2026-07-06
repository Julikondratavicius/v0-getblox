import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: __dirname,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['framer-motion', 'lucide-react'],
  },

  // ── Security headers ────────────────────────────────────────────────────────
  // Protección contra clickjacking, MIME sniffing, y leakage de Referer.
  // Content-Security-Policy se omite por ahora porque los inline scripts de GA
  // y el uso extensivo de estilos inline requieren un CSP más elaborado.
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Previene que la página sea embebida en iframes de otros sitios (clickjacking)
          { key: 'X-Frame-Options', value: 'DENY' },
          // Previene MIME type sniffing (descarga de archivos maliciosos como ejecutables)
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // No filtra la URL completa como Referer a dominios de terceros
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Deshabilita features de browser que no se usan
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
}

export default nextConfig
