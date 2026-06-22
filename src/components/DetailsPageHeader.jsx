import React from 'react'
import { Col, Row, Spinner } from 'react-bootstrap'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DetailsPageActions from '@/components/DetailsPageActions'

/**
 * A highly reusable Page Header component for Details/Overview pages.
 * Handles Back Button, dynamic title (view vs edit mode), subTitles, edit buttons,
 * save/cancel edit actions, custom extra actions, and integrates DetailsPageActions.
 */
const DetailsPageHeader = ({
  title = '',
  subTitle = '',
  onBack,
  isEditing = false,
  setIsEditing,
  canUpdate = false,
  editLabel = 'Edit',
  editIcon = 'solar:pen-2-broken',
  editVariant = 'soft-warning',
  submitting = false,
  onSubmitEdit,
  onCancelEdit,
  extraActions,
  saveDisabled = false,

  // DetailsPageActions props
  canDelete = false,
  canHistory = false,
  showDelete = true,
  showHistory = true,
  onDelete,
  onDeleteSuccess,
  onDeleteConfirm,
  historyFetchData,
  historyModelName = '',
  deleteTitle = 'Confirm Deletion',
  deleteMessage = 'Are you sure you want to delete this item?',
  deleteItemName = '',
  deleteLabel = 'Delete',
  historyLabel = 'History',
  deleteVariant = 'soft-danger',
  historyVariant = 'soft-secondary',
  size = 'sm',
  className = '',
}) => {
  const hasActions = canDelete || canHistory || onDelete || historyFetchData

  // Determine dynamic title for edit mode
  let displayTitle = title
  if (isEditing && typeof title === 'string') {
    if (!title.toLowerCase().startsWith('edit:')) {
      displayTitle = `Edit: ${title}`
    }
  }

  return (
    <Row className="mb-3">
      <Col xl={12}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          {/* Left section: Back navigation & Title area */}
          <div className="d-flex align-items-center gap-3 flex-nowrap">
            {onBack && <BackButton onClick={onBack} />}
            <div>
              <h5 className="mb-0">{displayTitle}</h5>
              {subTitle && (
                <small className="text-muted font-monospace">{subTitle}</small>
              )}
            </div>
          </div>

          {/* Right section: Action Buttons */}
          <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
            {!isEditing ? (
              <>
                {/* Render custom page-specific action buttons (e.g. Submit, Reverse GRN) */}
                {extraActions}

                {/* Standard Edit Button */}
                {canUpdate && setIsEditing && (
                  <AppButton
                    variant={editVariant}
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap gap-1"
                    onClick={() => setIsEditing(true)}
                  >
                    <IconifyIcon icon={editIcon} className="fs-16" />
                    <span>{editLabel}</span>
                  </AppButton>
                )}

                {/* Delete and History Modals & Buttons */}
                {hasActions && (
                  <DetailsPageActions
                    canDelete={canDelete}
                    canHistory={canHistory}
                    showDelete={showDelete}
                    showHistory={showHistory}
                    onDelete={onDelete}
                    onDeleteSuccess={onDeleteSuccess}
                    onDeleteConfirm={onDeleteConfirm}
                    historyFetchData={historyFetchData}
                    historyModelName={historyModelName}
                    deleteTitle={deleteTitle}
                    deleteMessage={deleteMessage}
                    deleteItemName={deleteItemName}
                    deleteLabel={deleteLabel}
                    historyLabel={historyLabel}
                    deleteVariant={deleteVariant}
                    historyVariant={historyVariant}
                    size={size}
                    className={className}
                  />
                )}
              </>
            ) : (
              <>
                {/* Save Changes Button */}
                {onSubmitEdit && (
                  <AppButton
                    variant="primary"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap gap-1"
                    onClick={onSubmitEdit}
                    disabled={submitting || saveDisabled}
                  >
                    {submitting ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                    )}
                    <span>Save Changes</span>
                  </AppButton>
                )}

                {/* Cancel Edit Button */}
                {onCancelEdit && (
                  <AppButton
                    variant="light"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={onCancelEdit}
                    disabled={submitting}
                  >
                    Cancel
                  </AppButton>
                )}
              </>
            )}
          </div>
        </div>
      </Col>
    </Row>
  )
}

export default DetailsPageHeader
