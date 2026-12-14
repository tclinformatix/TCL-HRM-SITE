import React, { useState, useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'
import BackButton from '@/components/ui/BackButton'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsActionsRenderer from '@/core/components/details/DetailsActionsRenderer'
import StatusBadge from '@/components/ui/StatusBadge'
import GuideButton from '@/guidance/components/GuideButton'
import { guideAnchor } from '@/guidance/anchor'

/**
 * Recursively extracts action objects and interactive button configurations from React nodes / JSX fragments,
 * allowing custom buttons passed to `extraActions` and `postActions` to be seamlessly consolidated
 * into the main "Actions" dropdown. Non-action nodes (e.g. modals) are preserved in `rawNodes`.
 */
function extractItemsFromNode(node) {
  if (!node) return { dropdownItems: [], rawNodes: [] }
  const dropdownItems = []
  const rawNodes = []

  const traverse = (element) => {
    if (!element) return
    if (Array.isArray(element)) {
      element.forEach(traverse)
      return
    }
    if (element.type === React.Fragment) {
      React.Children.forEach(element.props?.children, traverse)
      return
    }
    if (React.isValidElement(element)) {
      const props = element.props || {}
      const hasOnClick = typeof props.onClick === 'function'

      // If this element has no onClick and has children, traverse into children
      if (!hasOnClick && props.children) {
        React.Children.forEach(props.children, traverse)
        return
      }

      let labelText = ''
      if (typeof props.label === 'string') {
        labelText = props.label
      } else if (typeof props.title === 'string') {
        labelText = props.title
      } else if (typeof props['aria-label'] === 'string') {
        labelText = props['aria-label']
      } else if (typeof props.children === 'string' || typeof props.children === 'number') {
        labelText = String(props.children).trim()
      } else if (Array.isArray(props.children)) {
        labelText = props.children
          .map((c) => {
            if (typeof c === 'string' || typeof c === 'number') return String(c).trim()
            if (React.isValidElement(c)) {
              if (typeof c.props?.children === 'string') return c.props.children.trim()
              if (typeof c.props?.title === 'string') return c.props.title.trim()
            }
            return ''
          })
          .filter(Boolean)
          .join(' ')
          .trim()
      } else if (React.isValidElement(props.children)) {
        if (typeof props.children.props?.children === 'string') {
          labelText = props.children.props.children.trim()
        } else if (typeof props.children.props?.title === 'string') {
          labelText = props.children.props.title.trim()
        }
      }

      // Extract icon from props or from children
      let extractedIcon = props.icon
      if (!extractedIcon && React.isValidElement(props.children)) {
        if (props.children.props?.icon) {
          extractedIcon = props.children.props.icon
        }
      } else if (!extractedIcon && Array.isArray(props.children)) {
        const iconChild = props.children.find((c) => React.isValidElement(c) && c.props?.icon)
        if (iconChild) {
          extractedIcon = iconChild.props.icon
        }
      }

      // Explicit standalone flag bypasses dropdown extraction
      if (props.standalone || props['data-standalone'] || props.ignoreDropdown || props.keepStandalone) {
        rawNodes.push(element)
        return
      }

      // Check if element has onClick or identifiable label / icon
      const isCustomActionComponent = !!(props.basePath || props.recordId || props.label || props.title || hasOnClick)

      if (hasOnClick || labelText || extractedIcon || isCustomActionComponent) {
        let iconColor = ''
        const variant = String(props.variant || '')
        if (variant.includes('danger')) iconColor = 'text-danger'
        else if (variant.includes('success')) iconColor = 'text-success'
        else if (variant.includes('warning')) iconColor = 'text-warning'
        else if (variant.includes('info')) iconColor = 'text-info'
        else if (variant.includes('secondary')) iconColor = 'text-secondary'
        else if (variant.includes('primary')) iconColor = 'text-primary'

        if (!hasOnClick && !labelText && !extractedIcon) {
          // If it's a custom composite component (like DownloadApplicationButton), render it as customRender item
          dropdownItems.push({
            id: props.id || element.key || Math.random().toString(),
            label: props.label || 'Action',
            category: 'record',
            customRender: () => React.cloneElement(element, { asDropdownItem: true }),
          })
        } else {
          dropdownItems.push({
            id: props.id || element.key || labelText || Math.random().toString(),
            label: labelText || 'Action',
            icon: extractedIcon,
            iconColor: iconColor,
            disabled: props.disabled,
            loading: props.loading,
            onClick: props.onClick,
            visible: props.visible !== false,
            category: variant.includes('danger') ? 'danger' : 'record',
            customRender: (!labelText && !extractedIcon) ? () => React.cloneElement(element, { asDropdownItem: true }) : undefined,
          })
        }
      } else {
        rawNodes.push(element)
      }
    } else if (typeof element === 'object' && element !== null && (element.label || element.onClick)) {
      dropdownItems.push(element)
    }
  }

  traverse(node)
  return { dropdownItems, rawNodes }
}

/**
 * A highly reusable Page Header component for Details/Overview pages.
 * Handles Back Button, dynamic title (view vs edit mode), subTitles, edit buttons,
 * save/cancel edit actions, custom extra actions, and delegates action rendering to DetailsActionsRenderer.
 */
const DetailsPageHeader = ({
  record,
  can,
  api,
  modelName = '',
  title = '',
  subTitle = '',
  customStatus,
  onBack,
  fallbackUrl,
  isEditing = false,
  setIsEditing,
  canUpdate,
  editLabel = 'Edit',
  editIcon = 'solar:pen-2-broken',
  editVariant = 'soft-warning',
  submitting = false,
  onSubmitEdit,
  onCancelEdit,
  standaloneActions,
  extraActions,
  postActions,
  saveDisabled = false,

  // Guidance: `guideKey` shows the "?" for a detail sub-guide; `guideId` anchors the header
  guideKey,
  guideId,

  // Workflow props
  enableWorkflow,
  workflowType = 'submit-reverse', // 'submit-reverse' or 'submit-resubmit'
  onWorkflowSuccess,
  requireReversalReason = true,
  reverseLabel = 'Reverse',
  reverseIcon = 'solar:restart-broken',
  confirmSave = false,

  // Delete props
  onDelete,
  onDeleteSuccess,
  onDeleteConfirm,
  deleteTitle = 'Confirm Deletion',
  deleteMessage = 'Are you sure you want to delete this item?',
  deleteItemName,
  canDelete,
  showDelete = true,

  // History props
  canHistory,
  historyFetchData,
  historyModelName = '',
  showHistory = true,

  canSubmit,
  canFinalize,
  submitLabel,
  finalizeLabel,
  finalizeIcon,
  deleteLabel = 'Delete',
  historyLabel = 'Record Audit History',
  deleteVariant = 'soft-danger',
  historyVariant = 'soft-secondary',
  submitIcon = 'solar:check-circle-broken',
  resubmitIcon = 'solar:check-circle-broken',
  exportPdfInNewTab = false,
  exportLabel,
  size = 'sm',
  className = '',
  actions,
  onExportPdf,
  onExportExcel,

  // Dropdown props
  asDropdown = true,
  actionsDropdownLabel = 'Actions',
  actionsDropdownIcon = 'solar:menu-dots-bold',
  actionsDropdownVariant = 'soft-primary',
  extraDropdownItems = [],

  // Signatory props
  signatory_details,
  signatory_history,
  signatoryTaskId,
  signatoryModelName,
  signatoryObjectId,
  signatoryStatus,
  isHrm = false,
  taskType,
  showSignatory = true,
  onSignatorySuccess,
}) => {
  const resolvedEnableWorkflow = enableWorkflow !== undefined ? enableWorkflow : !!onWorkflowSuccess
  // Resolve fallbacks dynamically using record, can, and modelName if provided
  const recordName = record?.name || record?.title || record?.po_no || record?.transfer_no || record?.adjustment_no || record?.count_no || record?.received_no || record?.grn_no || record?.inspection_no || record?.issue_no || record?.note_no || record?.debit_note_no || record?.opening_stock_no || record?.reference_no || record?.requisition_no || record?.no || record?.code || ''

  const resolvedTitle = title || recordName || ''
  const resolvedSubTitle = subTitle || record?.code || record?.subTitle || record?.symbol || ''
  const resolvedCanUpdate = canUpdate !== undefined ? canUpdate : undefined
  const resolvedCanDelete = canDelete !== undefined ? canDelete : undefined
  const resolvedCanHistory = canHistory || can?.auditView || false
  const resolvedDeleteItemName = deleteItemName || recordName || ''

  const resolvedHistoryModelName = historyModelName || 
    (modelName ? `${modelName}: ${recordName}` : '')

  const resolvedDeleteTitle = deleteTitle !== 'Confirm Deletion' ? deleteTitle : 
    (modelName ? `Delete ${modelName}` : 'Confirm Deletion')

  const resolvedDeleteMessage = deleteMessage !== 'Are you sure you want to delete this item?' ? deleteMessage :
    (modelName ? `Are you sure you want to permanently delete this ${modelName.toLowerCase()}?` : 'Are you sure you want to delete this item?')

  const [showConfirmSave, setShowConfirmSave] = useState(false)

  // Extract extraActions into dropdown items when asDropdown is true
  const { dropdownItems: extractedExtraItems, rawNodes: extraRawNodes } = useMemo(
    () => (asDropdown ? extractItemsFromNode(extraActions) : { dropdownItems: [], rawNodes: [] }),
    [asDropdown, extraActions]
  )

  const combinedExtraDropdownItems = useMemo(() => {
    const existing = Array.isArray(extraDropdownItems) ? extraDropdownItems : []
    return [...extractedExtraItems, ...existing]
  }, [extractedExtraItems, extraDropdownItems])

  // Determine dynamic title for edit mode
  let displayTitle = resolvedTitle
  if (isEditing && typeof resolvedTitle === 'string') {
    if (!resolvedTitle.toLowerCase().startsWith('edit:')) {
      displayTitle = `Edit: ${resolvedTitle}`
    }
  }

  const handleSaveClick = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (confirmSave) {
      setShowConfirmSave(true)
    } else if (onSubmitEdit) {
      onSubmitEdit(e)
    }
  }

  const handleConfirmSave = () => {
    setShowConfirmSave(false)
    if (onSubmitEdit) {
      onSubmitEdit({ preventDefault: () => {} })
    }
  }

  const pathname = usePathname()

  // Auto-resolve a sensible fallbackUrl if none provided (e.g. /business-company/company/3 -> /business-company/company)
  const resolvedFallbackUrl = useMemo(() => {
    if (fallbackUrl) return fallbackUrl
    if (!pathname) return '/'
    const segments = pathname.split('/').filter(Boolean)
    if (segments.length > 1) {
      return '/' + segments.slice(0, -1).join('/')
    }
    return '/'
  }, [fallbackUrl, pathname])

  // Find record status: prioritize customStatus, then exact record.status, then fallback keys
  const recordStatus = customStatus !== undefined 
    ? customStatus 
    : (record?.status ?? record?.comparison_status ?? record?.requisition_status ?? (record ? record[Object.keys(record).find(k => k.toLowerCase().endsWith('status'))] : null))

  return (
    <>
      <Row className="pt-2 pt-md-3 mb-3">
        <Col xl={12}>
          <div
            className={`details-header-inner ${onBack === false ? 'details-header-no-back' : ''}`.trim()}
            {...guideAnchor(guideId)}
          >
            {/* Left section: Back navigation & Title area */}
            <div className="details-header-left">
              {onBack !== false && (
                <div className="details-header-back">
                  <BackButton
                    fallbackUrl={resolvedFallbackUrl}
                    onClick={typeof onBack === 'function' ? onBack : undefined}
                  />
                </div>
              )}
              <div className="details-header-main details-header-animated">
                <div className="details-header-title-row">
                  {displayTitle && (
                    <h5 className="details-header-title mb-0 fw-bold">{displayTitle}</h5>
                  )}
                  {(guideKey || recordStatus) && (
                    <div className="details-header-meta">
                      {guideKey && <GuideButton guideKey={guideKey} />}
                      {recordStatus && (
                        <StatusBadge value={recordStatus} status_display={record?.status_display} />
                      )}
                    </div>
                  )}
                </div>

                {resolvedSubTitle && (
                  <div className="details-header-subtitle mt-1">
                    {typeof resolvedSubTitle === 'string' && resolvedSubTitle.trim().length > 36 ? (
                      <p className="text-muted fs-13 mb-0 text-break" style={{ lineHeight: 1.45 }}>
                        {resolvedSubTitle}
                      </p>
                    ) : (
                      <small className="text-muted font-monospace text-break">{resolvedSubTitle}</small>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right section: Action Buttons */}
            <div className="details-header-actions responsive-actions">
              {!isEditing ? (
                <>
                  {/* Standalone actions rendered directly outside dropdown */}
                  {standaloneActions}

                  {/* If not in dropdown mode, render flat extraActions */}
                  {!asDropdown && extraActions}
                  {asDropdown && extraRawNodes}

                  {/* Render postActions before Actions dropdown so Actions dropdown is always the most right-aligned button */}
                  {postActions}

                  <DetailsActionsRenderer
                    record={record}
                    can={can}
                    api={api}
                    id={record?.id || record?.pk}
                    modelName={modelName}
                    actions={actions}
                    onWorkflowSuccess={onWorkflowSuccess}
                    enableWorkflow={resolvedEnableWorkflow}
                    requireReversalReason={requireReversalReason}
                    reverseLabel={reverseLabel}
                    reverseIcon={reverseIcon}
                    workflowType={workflowType}
                    isEditing={isEditing}
                    setIsEditing={setIsEditing}
                    editLabel={editLabel}
                    editIcon={editIcon}
                    editVariant={editVariant}
                    onDelete={onDelete}
                    onDeleteSuccess={onDeleteSuccess}
                    onDeleteConfirm={onDeleteConfirm}
                    deleteTitle={resolvedDeleteTitle}
                    deleteMessage={resolvedDeleteMessage}
                    deleteItemName={resolvedDeleteItemName}
                    deleteLabel={deleteLabel}
                    deleteVariant={deleteVariant}
                    historyFetchData={historyFetchData}
                    historyModelName={resolvedHistoryModelName}
                    historyLabel={historyLabel}
                    historyVariant={historyVariant}
                    canSubmit={canSubmit}
                    canFinalize={canFinalize}
                    submitLabel={submitLabel}
                    finalizeLabel={finalizeLabel}
                    finalizeIcon={finalizeIcon}
                    canUpdate={resolvedCanUpdate}
                    canDelete={resolvedCanDelete}
                    canHistory={resolvedCanHistory}
                    showDelete={showDelete}
                    showHistory={showHistory}
                    submitIcon={submitIcon}
                    resubmitIcon={resubmitIcon}
                    exportPdfInNewTab={exportPdfInNewTab}
                    exportLabel={exportLabel}
                    size={size}
                    className={className}
                    onExportPdf={onExportPdf}
                    onExportExcel={onExportExcel}
                    asDropdown={asDropdown}
                    actionsDropdownLabel={actionsDropdownLabel}
                    actionsDropdownIcon={actionsDropdownIcon}
                    actionsDropdownVariant={actionsDropdownVariant}
                    guideId={guideId}
                    extraDropdownItems={combinedExtraDropdownItems}
                    signatory_details={signatory_details}
                    signatory_history={signatory_history}
                    signatoryTaskId={signatoryTaskId}
                    signatoryModelName={signatoryModelName}
                    signatoryObjectId={signatoryObjectId}
                    signatoryStatus={signatoryStatus}
                    isHrm={isHrm}
                    taskType={taskType}
                    showSignatory={showSignatory}
                    onSignatorySuccess={onSignatorySuccess}
                  />
                </>
              ) : (
                <>
                  {/* Save Changes Button */}
                  {onSubmitEdit && (
                    <AppButton
                      variant="primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={handleSaveClick}
                      disabled={submitting || saveDisabled}
                      icon="solar:diskette-broken"
                      loading={submitting}
                    >
                      <span>Save Changes</span>
                    </AppButton>
                  )}

                  {/* Cancel Button */}
                  {setIsEditing && (
                    <AppButton
                      variant="outline-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={() => {
                        setIsEditing(false)
                        if (onCancelEdit) onCancelEdit()
                      }}
                      disabled={submitting}
                    >
                      <span>Cancel</span>
                    </AppButton>
                  )}
                </>
              )}
            </div>
          </div>
        </Col>
      </Row>

      {/* Confirmation Modal for Edit Save */}
      {confirmSave && (
        <ActionConfirmModal
          show={showConfirmSave}
          onHide={() => setShowConfirmSave(false)}
          onConfirm={handleConfirmSave}
          actionName="Save Changes"
          variant="primary"
          message={`Are you sure you want to save changes to this ${modelName ? modelName.toLowerCase() : 'record'}?`}
          icon="solar:diskette-broken"
          itemName={recordName}
          submitting={submitting}
        />
      )}
    </>
  )
}

export default DetailsPageHeader
