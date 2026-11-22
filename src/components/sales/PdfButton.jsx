'use client'

import AppButton from '@/components/ui/AppButton'
import { openDocumentPdf } from '@/components/sales/salesHelpers'
import { showToast } from '@/utils/toast'

const ICON = 'solar:printer-minimalistic-broken'

/**
 * A button that opens a document's server PDF in a new tab (X-07). Render it only when the user
 * holds the feature's `export` action — the ERP refuses the PDF otherwise.
 *
 * Returned as a plain `AppButton` element (not wrapped in a component) so `DetailsPageHeader`,
 * which folds `extraActions` into its Actions menu by reading each child's `onClick` / `icon`
 * props, sees a clickable item with its icon.
 */
export const pdfButton = ({ key = 'pdf', source, id, path, query, label = 'PDF', variant = 'soft-secondary',
  disabled = false }) => (
  <AppButton key={key} variant={variant} size="sm" icon={ICON} disabled={disabled}
    onClick={() => openDocumentPdf(path ? { path, query } : { source, id }, (message) => showToast(message, 'danger'))}>
    <span>{label}</span>
  </AppButton>
)

const PdfButton = (props) => pdfButton(props)

export default PdfButton
