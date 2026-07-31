'use client' // solo se usa en browser

import { toPng } from 'html-to-image'

export async function captureCardAsPng(element: HTMLElement): Promise<string> {
  return toPng(element, {
    width: 1080,
    height: 1920,
    pixelRatio: 2,
    cacheBust: true,
    style: {
      transform: 'none',
      transformOrigin: 'top left',
    },
  })
}

/**
 * Genera PNG de alta resolución con capa de ruido adicional para evitar
 * banding de gradientes al comprimir en Instagram.
 * Retorna un Blob listo para Web Share API o descarga directa.
 *
 * El tamaño por defecto es el story vertical (1080×1920). La convocatoria usa
 * 1080×1350, que entra completa en la preview de WhatsApp.
 */
export async function generateCardPng(
  element: HTMLElement,
  size: { width?: number; height?: number } = {},
): Promise<Blob> {
  const dataUrl = await toPng(element, {
    width: size.width ?? 1080,
    height: size.height ?? 1920,
    pixelRatio: 2,
    cacheBust: true,
    style: {
      transform: 'none',
      transformOrigin: 'top left',
    },
  })
  return compositeNoise(dataUrl)
}

function compositeNoise(dataUrl: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('Canvas 2D not available')); return }

      ctx.drawImage(img, 0, 0)

      // Generar ruido aleatorio en canvas pequeño y tilear
      const noiseSize = 512
      const noiseCanvas = document.createElement('canvas')
      noiseCanvas.width = noiseSize
      noiseCanvas.height = noiseSize
      const noiseCtx = noiseCanvas.getContext('2d')!
      const noiseData = noiseCtx.createImageData(noiseSize, noiseSize)
      for (let i = 0; i < noiseData.data.length; i += 4) {
        const v = (Math.random() * 255) | 0
        noiseData.data[i] = v
        noiseData.data[i + 1] = v
        noiseData.data[i + 2] = v
        noiseData.data[i + 3] = 255
      }
      noiseCtx.putImageData(noiseData, 0, 0)

      const pattern = ctx.createPattern(noiseCanvas, 'repeat')!
      ctx.globalAlpha = 0.06
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalAlpha = 1

      canvas.toBlob(
        blob => (blob ? resolve(blob) : reject(new Error('Canvas toBlob falló'))),
        'image/png',
      )
    }
    img.onerror = () => reject(new Error('Error al cargar imagen para composición'))
    img.src = dataUrl
  })
}

export function downloadPng(dataUrl: string, filename = 'mi-pr-blox.png') {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.click()
}

export function downloadBlob(blob: Blob, filename = 'mi-pr-blox.png') {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

export async function shareOrDownload(dataUrl: string, filename = 'mi-pr-blox.png') {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  const file = new File([blob], filename, { type: 'image/png' })

  if (
    typeof navigator.share === 'function' &&
    navigator.canShare?.({ files: [file] })
  ) {
    await navigator.share({
      files: [file],
      title: 'Mi PR en Blox Athletes',
    })
  } else {
    downloadPng(dataUrl, filename)
  }
}
