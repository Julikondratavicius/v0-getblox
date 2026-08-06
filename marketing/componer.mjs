#!/usr/bin/env node
/**
 * BLOX — compositor de posts.
 *
 * Toma una captura del producto y la mete dentro de un mockup de marca del
 * tamaño exacto que pide la red. La salida es un HTML autocontenido (la imagen
 * va embebida como data URI), así que se abre en cualquier navegador y el
 * screenshot del viewport ya es el asset final: sin reescalar, sin exportar.
 *
 * Uso:
 *   node marketing/componer.mjs \
 *     --img capturas/dashboard-mobile.png \
 *     --titulo "Sabés quién <em>faltó</em> hoy" \
 *     --kicker "Panel del coach" \
 *     --bajada "Sin planillas. Sin perseguir por WhatsApp." \
 *     --formato feed --dispositivo telefono
 *
 * Flags:
 *   --img          (obligatorio) ruta a la captura. Relativa a marketing/ o absoluta.
 *   --titulo       (obligatorio) titular. Acepta <em>palabra</em> para pintar en menta.
 *   --kicker       volanta chica arriba. Default: vacío.
 *   --bajada       una línea de apoyo. Default: vacío.
 *   --formato      feed (1080x1350) | story (1080x1920) | cuadrado (1080x1080). Default: feed.
 *   --dispositivo  telefono | web | ninguno. Default: se deduce del alto/ancho de la captura.
 *   --url          texto de la barra del navegador (solo --dispositivo web). Default: app.getblox.io
 *   --pie          handle del pie. Default: getblox.io
 *   --fondo        oscuro | claro. Default: oscuro.
 *   --salida       nombre del archivo en marketing/salida/. Default: derivado del titular.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = dirname(fileURLToPath(import.meta.url))
const PLANTILLA = join(RAIZ, 'plantillas', 'post.html')
const SALIDA_DIR = join(RAIZ, 'salida')

const FORMATOS = {
  feed:     { ancho: 1080, alto: 1350 },
  story:    { ancho: 1080, alto: 1920 },
  cuadrado: { ancho: 1080, alto: 1080 },
}

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
}

// ── Parseo de flags ─────────────────────────────────────────────────────────
function parsearArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (!token.startsWith('--')) continue
    const clave = token.slice(2)
    const siguiente = argv[i + 1]
    if (siguiente === undefined || siguiente.startsWith('--')) {
      args[clave] = 'true'
    } else {
      args[clave] = siguiente
      i++
    }
  }
  return args
}

function morir(mensaje) {
  console.error(`\n  ✗ ${mensaje}\n`)
  process.exit(1)
}

// ── Lee los primeros bytes del PNG/JPEG para sacar ancho y alto ─────────────
// Sirve para deducir si la captura es de celu o de escritorio sin dependencias.
function medirImagen(buffer) {
  // PNG: firma de 8 bytes, después IHDR con ancho/alto en big-endian
  if (buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47) {
    return { ancho: buffer.readUInt32BE(16), alto: buffer.readUInt32BE(20) }
  }
  // JPEG: recorrer los marcadores SOFn
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let i = 2
    while (i < buffer.length - 9) {
      if (buffer[i] !== 0xff) { i++; continue }
      const marcador = buffer[i + 1]
      const largo = buffer.readUInt16BE(i + 2)
      // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
      const esSOF = marcador >= 0xc0 && marcador <= 0xcf
        && ![0xc4, 0xc8, 0xcc].includes(marcador)
      if (esSOF) {
        return { alto: buffer.readUInt16BE(i + 5), ancho: buffer.readUInt16BE(i + 7) }
      }
      i += 2 + largo
    }
  }
  return null
}

function escaparHtml(texto) {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// Permite <em> en el titular (para pintar una palabra en menta) y escapa el resto.
function titularSeguro(texto) {
  return escaparHtml(texto)
    .replace(/&lt;em&gt;/g, '<em>')
    .replace(/&lt;\/em&gt;/g, '</em>')
}

function slugificar(texto) {
  return texto
    .replace(/<[^>]+>/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 52) || 'post'
}

// ── Programa ────────────────────────────────────────────────────────────────
const args = parsearArgs(process.argv.slice(2))

if (!args.img) morir('Falta --img (la captura del producto).')
if (!args.titulo) morir('Falta --titulo.')

const formatoNombre = (args.formato ?? 'feed').toLowerCase()
const formato = FORMATOS[formatoNombre]
if (!formato) {
  morir(`--formato "${formatoNombre}" no existe. Opciones: ${Object.keys(FORMATOS).join(', ')}.`)
}

const rutaImg = resolve(RAIZ, args.img)
if (!existsSync(rutaImg)) morir(`No encuentro la captura: ${rutaImg}`)

const ext = extname(rutaImg).toLowerCase()
const mime = MIME[ext]
if (!mime) morir(`Formato de imagen no soportado: "${ext}". Usá png, jpg, webp o avif.`)

const bytes = readFileSync(rutaImg)
const dataUri = `data:${mime};base64,${bytes.toString('base64')}`
const medida = medirImagen(bytes)

// Si no dijeron dispositivo, lo deducimos: vertical y angosta → celu.
let dispositivo = (args.dispositivo ?? '').toLowerCase()
if (!dispositivo) {
  if (!medida) {
    dispositivo = 'telefono'
  } else {
    dispositivo = medida.alto / medida.ancho > 1.2 ? 'telefono' : 'web'
  }
}
if (!['telefono', 'web', 'ninguno'].includes(dispositivo)) {
  morir(`--dispositivo "${dispositivo}" no existe. Opciones: telefono, web, ninguno.`)
}

const url = args.url ?? 'app.getblox.io'
const alt = escaparHtml(args.kicker ?? args.titulo).replace(/<[^>]+>/g, '')

const marcos = {
  telefono: `<div class="telefono">
        <div class="pantalla">
          <div class="isla"></div>
          <img src="${dataUri}" alt="${alt}">
        </div>
      </div>`,
  web: `<div class="web">
        <div class="barra"><i></i><i></i><i></i><span class="url">${escaparHtml(url)}</span></div>
        <div class="pantalla"><img src="${dataUri}" alt="${alt}"></div>
      </div>`,
  ninguno: `<div class="web" style="background:transparent;box-shadow:none">
        <div class="pantalla" style="border-radius:22px"><img src="${dataUri}" alt="${alt}"></div>
      </div>`,
}

const reemplazos = {
  ANCHO: String(formato.ancho),
  ALTO: String(formato.alto),
  FORMATO: formatoNombre,
  VARIANTE: (args.fondo ?? 'oscuro').toLowerCase() === 'claro' ? 'fondo-claro' : '',
  KICKER: escaparHtml(args.kicker ?? ''),
  TITULO: titularSeguro(args.titulo),
  TITULO_TEXTO: escaparHtml(args.titulo.replace(/<[^>]+>/g, '')),
  BAJADA: escaparHtml(args.bajada ?? ''),
  PIE: escaparHtml(args.pie ?? 'getblox.io'),
  DISPOSITIVO: marcos[dispositivo],
}

let html = readFileSync(PLANTILLA, 'utf8')
for (const [clave, valor] of Object.entries(reemplazos)) {
  html = html.replaceAll(`{{${clave}}}`, valor)
}

const sobrantes = html.match(/\{\{[A-Z_]+\}\}/g)
if (sobrantes) morir(`La plantilla quedó con placeholders sin llenar: ${[...new Set(sobrantes)].join(', ')}`)

mkdirSync(SALIDA_DIR, { recursive: true })
const nombre = args.salida
  ? basename(args.salida, '.html')
  : `${formatoNombre}-${slugificar(args.titulo)}`
const rutaSalida = join(SALIDA_DIR, `${nombre}.html`)
writeFileSync(rutaSalida, html, 'utf8')

console.log(`
  ✓ Post compuesto
    archivo      ${rutaSalida}
    formato      ${formatoNombre} — ${formato.ancho}x${formato.alto}
    dispositivo  ${dispositivo}${args.dispositivo ? '' : ' (deducido)'}
    captura      ${basename(rutaImg)}${medida ? ` — ${medida.ancho}x${medida.alto}` : ''}

  Para exportar el PNG: abrilo con el viewport en ${formato.ancho}x${formato.alto}
  y capturá. El lienzo mide exacto, así que la captura ES el asset.
`)
