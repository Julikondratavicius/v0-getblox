import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/blox/admin/', '/api/', '/entrenar/', '/trainer/', '/admin/', '/login/'],
      },
    ],
    sitemap: 'https://www.getblox.io/sitemap.xml',
    host: 'https://www.getblox.io',
  }
}
