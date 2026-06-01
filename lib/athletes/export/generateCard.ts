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

export function downloadPng(dataUrl: string, filename = 'mi-pr-blox.png') {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.click()
}

export async function shareOrDownload(dataUrl: string, filename = 'mi-pr-blox.png') {
  // Convertir dataURL a File para Web Share API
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
