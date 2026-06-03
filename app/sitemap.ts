import type { MetadataRoute } from 'next'
import { ciudades } from '@/lib/ciudades-data'
import { stations } from '@/lib/hyrox-stations-data'

const BASE = 'https://www.getblox.io'

const blogPosts = [
  'que-es-hyrox',
  'hyrox-buenos-aires-2026',
  'como-prepararte-para-tu-primer-hyrox',
  'hyrox-vs-crossfit',
  'las-8-estaciones-de-hyrox',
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

  return [
    { url: BASE, lastModified: now, changeFrequency: 'weekly' as const, priority: 1.0 },
    { url: `${BASE}/atletas`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.9 },
    { url: `${BASE}/blog`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${BASE}/ciudades`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${BASE}/hyrox`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE}/hyrox/entrenamiento`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE}/privacidad`, lastModified: now, changeFrequency: 'yearly' as const, priority: 0.3 },
    ...ciudadURLs,
    ...blogURLs,
    ...stationURLs,
  ]
}
