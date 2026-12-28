import { saveBlob } from '@/utils/downloadBlob'

/**
 * Open a PDF the browser already holds, or is about to build, in a new tab.
 *
 * Only for PDFs with no URL of their own (a chart drawn in the page). Anything a
 * backend renders goes through `openPdfPreview`, whose tab has a real URL and so
 * keeps the file's name when it is saved.
 *
 * Call it straight from the click: the tab is opened before the PDF is awaited,
 * because a browser blocks one opened later. If it is blocked anyway, the PDF is
 * downloaded instead.
 *
 * @param {Blob|Promise<Blob>|(() => Blob|Promise<Blob>)} source
 * @returns {Promise<boolean>} whether there was a PDF to show
 */
export const openPdfBlob = async (source, { filename = 'document.pdf' } = {}) => {
  const pending = typeof source === 'function' ? source() : source
  // An API method that opened its own preview has nothing to hand over.
  if (!pending) return false

  const newTab = window.open('', '_blank')
  try {
    const result = await pending
    const blob = result?.blob instanceof Blob ? result.blob : result
    if (!(blob instanceof Blob)) {
      newTab?.close()
      return false
    }
    const file = new File([blob], filename, { type: 'application/pdf' })
    if (!newTab) {
      saveBlob(file, filename)
      return true
    }
    const url = window.URL.createObjectURL(file)
    newTab.location = url
    // Long enough for the viewer to load it and for the reader to save it.
    window.setTimeout(() => window.URL.revokeObjectURL(url), 300000)
    return true
  } catch (error) {
    newTab?.close()
    throw error
  }
}

export default openPdfBlob
