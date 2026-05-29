/**
 * POST /api/ping-search-engines
 * Notifica a IndexNow (Bing/Yandex/Google partners) y hace ping al sitemap de Google/Bing.
 * Llamar después de cada deploy via Vercel Deploy Hook o manualmente.
 *
 * Protegido por PING_SECRET en variables de entorno.
 * Si PING_SECRET no está definido, solo funciona en development.
 */
import { NextRequest, NextResponse } from 'next/server'

const BASE         = 'https://www.getblox.io'
const INDEXNOW_KEY = 'blox-indexnow-2026-getblox'

const URLS_TO_INDEX = [
  BASE,
  `${BASE}/atletas`,
]

export async function POST(request: NextRequest) {
  // Protección básica
  const secret = process.env.PING_SECRET
  const authHeader = request.headers.get('authorization')
  const isDev = process.env.NODE_ENV === 'development'

  if (!isDev) {
    if (!secret || authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
  }

  const results: Record<string, string> = {}

  // ── 1. IndexNow — notificación inmediata (Bing, Yandex, Naver, Seznam) ────
  try {
    const indexNowPayload = {
      host: 'www.getblox.io',
      key: INDEXNOW_KEY,
      keyLocation: `${BASE}/${INDEXNOW_KEY}.txt`,
      urlList: URLS_TO_INDEX,
    }
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(indexNowPayload),
    })
    results.indexnow = `${res.status} ${res.statusText}`
  } catch (e) {
    results.indexnow = `error: ${e instanceof Error ? e.message : 'unknown'}`
  }

  // ── 2. Bing IndexNow (endpoint directo) ────────────────────────────────────
  try {
    const res = await fetch('https://www.bing.com/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: 'www.getblox.io',
        key: INDEXNOW_KEY,
        keyLocation: `${BASE}/${INDEXNOW_KEY}.txt`,
        urlList: URLS_TO_INDEX,
      }),
    })
    results.bing_indexnow = `${res.status} ${res.statusText}`
  } catch (e) {
    results.bing_indexnow = `error: ${e instanceof Error ? e.message : 'unknown'}`
  }

  // ── 3. Google sitemap ping (deprecated pero sigue funcionando) ─────────────
  try {
    const res = await fetch(
      `https://www.google.com/ping?sitemap=${encodeURIComponent(`${BASE}/sitemap.xml`)}`,
      { method: 'GET' },
    )
    results.google_ping = `${res.status} ${res.statusText}`
  } catch (e) {
    results.google_ping = `error: ${e instanceof Error ? e.message : 'unknown'}`
  }

  // ── 4. Bing sitemap ping ───────────────────────────────────────────────────
  try {
    const res = await fetch(
      `https://www.bing.com/ping?sitemap=${encodeURIComponent(`${BASE}/sitemap.xml`)}`,
      { method: 'GET' },
    )
    results.bing_ping = `${res.status} ${res.statusText}`
  } catch (e) {
    results.bing_ping = `error: ${e instanceof Error ? e.message : 'unknown'}`
  }

  return NextResponse.json({ ok: true, pinged: URLS_TO_INDEX, results })
}

export async function GET() {
  return NextResponse.json({ error: 'Usar POST' }, { status: 405 })
}
