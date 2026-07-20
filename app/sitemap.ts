import type { MetadataRoute } from 'next'
import { ciudades } from '@/lib/ciudades-data'
import { stations } from '@/lib/hyrox-stations-data'
import { CATEGORIAS } from '@/lib/rankings-ba2026'
import { blogPostSlugs } from '@/lib/blog/posts'

const BASE = 'https://www.getblox.io'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()

  const ciudadURLs = ciudades.map((c) => ({
    url: `${BASE}/ciudades/${c.slug}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  const blogURLs = blogPostSlugs.map((slug) => ({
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
    { url: `${BASE}/partners`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE}/blog`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${BASE}/ciudades`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${BASE}/hyrox`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE}/hyrox/entrenamiento`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE}/rankings`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.9 },
    ...ciudadURLs,
    ...blogURLs,
    ...stationURLs,
    ...rankingURLs,
  ]
}
