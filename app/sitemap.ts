import type { MetadataRoute } from 'next'
import { ciudades } from '@/lib/ciudades-data'
import { stations } from '@/lib/hyrox-stations-data'
import { CATEGORIAS } from '@/lib/rankings-ba2026'

const BASE = 'https://www.getblox.io'

const blogPosts = [
  'resultados-hyrox-buenos-aires-2026',
  'que-es-hyrox',
  'hyrox-buenos-aires-2026',
  'como-prepararte-para-tu-primer-hyrox',
  'hyrox-vs-crossfit',
  'las-8-estaciones-de-hyrox',
  'que-tiempo-es-bueno-en-hyrox',
  'hyrox-individual-vs-doubles',
  'como-mejorar-el-sled-push-en-hyrox',
  'errores-mas-comunes-en-hyrox',
  'mejores-gimnasios-hyrox-argentina',
  'como-bajar-de-1h30-en-hyrox',
  'como-bajar-de-1h15-en-hyrox',
  'nutricion-para-hyrox',
  'recuperacion-para-hyrox',
  'running-para-hyrox',
  'fuerza-para-hyrox',
]

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()

  const ciudadURLs = ciudades.map((c) => ({
    url: `${BASE}/ciudades/${c.slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  const blogURLs = blogPosts.map((slug) => ({
    url: `${BASE}/blog/${slug}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }))

  const stationURLs = stations.map((s) => ({
    url: `${BASE}/hyrox/entrenamiento/${s.slug}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))

  const rankingURLs = CATEGORIAS.map((c) => ({
    url: `${BASE}/rankings/${c.id}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }))

  return [
    { url: BASE, lastModified: now, changeFrequency: 'weekly' as const, priority: 1.0 },
    { url: `${BASE}/coaches`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.9 },
    { url: `${BASE}/atletas`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.9 },
    { url: `${BASE}/marcas`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: `${BASE}/blog`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${BASE}/ciudades`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${BASE}/hyrox`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE}/hyrox/entrenamiento`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE}/rankings`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${BASE}/privacidad`, lastModified: now, changeFrequency: 'yearly' as const, priority: 0.3 },
    ...ciudadURLs,
    ...blogURLs,
    ...stationURLs,
    ...rankingURLs,
  ]
}
