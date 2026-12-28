/**
 * Export a chart or any on-screen panel as a PNG or a PDF.
 *
 * Both writers are pulled in with `await import(...)` rather than a top-level
 * import: jsPDF and html2canvas together are most of a megabyte, and nobody who
 * never clicks Download should pay for them on first paint.
 *
 * Capture order matters. An ApexCharts instance can hand back a rendered PNG
 * directly, which is sharper and far faster than rasterising its SVG through
 * the DOM, so that path is tried first and html2canvas is the fallback for
 * everything else (plain HTML panels, tables, the Gantt).
 */

import { openPdfBlob } from '@/utils/openPdfBlob'

/** `Cost mix` + `PMP10201` → `PMP10201-cost-mix-2026-09-22`. */
export const exportFileName = (title, scope) => {
  const slug = (s) =>
    String(s || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  const stamp = new Date().toISOString().slice(0, 10)
  return [slug(scope), slug(title), stamp].filter(Boolean).join('-') || `export-${stamp}`
}

const triggerDownload = (href, filename) => {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/**
 * The ApexCharts instance drawn inside `node`, if there is one.
 *
 * Apex stamps the chart id onto the canvas element as `apexcharts<id>`, so the
 * id can be recovered from the DOM and callers need not thread it through —
 * an explicit `apexId` still wins when a panel holds more than one chart.
 */
const apexIdWithin = (node, apexId) => {
  if (apexId) return apexId
  const el = node?.querySelector?.('.apexcharts-canvas')
  if (!el) return null
  const cls = [...el.classList].find((c) => c.startsWith('apexcharts') && c !== 'apexcharts-canvas')
  return cls ? cls.replace(/^apexcharts/, '') : null
}

/**
 * Rasterise `node` to a canvas.
 *
 * An ApexCharts chart is exported through its own renderer when one is found:
 * it produces a sharper image than rasterising the live SVG, and it is the
 * path Apex itself keeps working across versions.
 */
const toCanvas = async (node, apexId) => {
  const id = apexIdWithin(node, apexId)
  if (id && typeof window !== 'undefined' && window.ApexCharts?.getChartByID) {
    const chart = window.ApexCharts.getChartByID(id)
    if (chart?.dataURI) {
      const { imgURI } = await chart.dataURI({ scale: 2 })
      if (imgURI) {
        const img = new Image()
        img.src = imgURI
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        // Apex renders on transparency; a PDF page is white, a PNG dropped into
        // a document is usually not, so flatten onto white either way.
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0)
        return canvas
      }
    }
  }

  // Chart.js draws straight onto a <canvas>; copying those pixels is both
  // sharper and far cheaper than asking html2canvas to re-lay-out the page.
  const canvases = node?.querySelectorAll?.('canvas')
  if (canvases?.length === 1 && canvases[0].width > 0) {
    const src = canvases[0]
    const canvas = document.createElement('canvas')
    canvas.width = src.width
    canvas.height = src.height
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(src, 0, 0)
    return canvas
  }

  const { default: html2canvas } = await import('html2canvas')
  return html2canvas(node, {
    scale: 2,
    backgroundColor: '#ffffff',
    logging: false,
    useCORS: true,
    // The capture happens in a cloned document, so anything that only exists
    // for interaction (a dropdown, the download button itself) is stripped
    // there rather than hidden in the live page the user is looking at.
    onclone: (doc) => doc.querySelectorAll('[data-export-hide]').forEach((el) => el.remove()),
  })
}

export const exportVisualAsPng = async (node, filename, apexId) => {
  const canvas = await toCanvas(node, apexId)
  triggerDownload(canvas.toDataURL('image/png'), `${filename}.png`)
}

const buildVisualPdf = async (node, apexId, title) => {
  const canvas = await toCanvas(node, apexId)
  const { jsPDF } = await import('jspdf')

  // Landscape or portrait, whichever wastes less paper on this shape.
  const landscape = canvas.width >= canvas.height
  const pdf = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  const margin = 32
  const headerH = title ? 34 : 0

  if (title) {
    pdf.setFontSize(13)
    pdf.text(String(title), margin, margin + 6)
    pdf.setFontSize(8)
    pdf.setTextColor(120)
    pdf.text(new Date().toLocaleString(), margin, margin + 20)
    pdf.setTextColor(0)
  }

  const availW = pageW - margin * 2
  const availH = pageH - margin * 2 - headerH
  const scale = Math.min(availW / canvas.width, availH / canvas.height)
  const w = canvas.width * scale
  const h = canvas.height * scale

  // JPEG, not PNG: a rasterised chart is photographic enough that lossless
  // encoding only makes the file several times larger for no visible gain.
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG',
    (pageW - w) / 2, margin + headerH, w, h)
  return pdf.output('blob')
}

/** Opens the PDF in a new tab; call it straight from the click (see `openPdfBlob`). */
export const exportVisualAsPdf = (node, filename, apexId, { title } = {}) =>
  openPdfBlob(() => buildVisualPdf(node, apexId, title), { filename: `${filename}.pdf` })
