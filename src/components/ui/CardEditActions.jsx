import React from 'react';
import CancelButton from '@/components/ui/CancelButton';
import SaveButton from '@/components/ui/SaveButton';
import AppButton from '@/components/ui/AppButton';

/**
 * CardEditActions: Reusable action buttons component for card headers.
 * Handles toggling between Edit state (Cancel & Save) and View state (History buttons & Edit Info).
 */
const CardEditActions = ({
  isEditing = false,
  onEdit,
  onCancel,
  onSave,
  submitting = false,
  canUpdate = true,
  canCreate = false,
  hasData = true,
  editLabel = 'Edit Info',
  addLabel = 'Add Info',
  saveLabel = 'Save',
  cancelLabel = 'Cancel',
  extraActions = null,
  saveType = 'button',
}) => {
  if (!isEditing) {
    const canAction = hasData ? canUpdate : (canCreate || canUpdate);
    return (
      <div className="d-flex gap-2 align-items-center">
        {extraActions}
        {canAction && onEdit && (
          <AppButton
            variant="outline-primary"
            size="xs"
            onClick={onEdit}
            icon="solar:pen-2-bold"
            type="button"
            className="px-2.5 fw-semibold rounded-2"
            style={{ height: '30px', fontSize: '0.78rem' }}
          >
            {hasData ? editLabel : addLabel}
          </AppButton>
        )}
      </div>
    );
  }

  return (
    <div className="d-flex gap-2 align-items-center">
      <CancelButton
        onClick={onCancel}
        disabled={submitting}
        label={cancelLabel}
      />
      <SaveButton
        onClick={onSave}
        loading={submitting}
        disabled={submitting}
        label={saveLabel}
        type={saveType}
      />
    </div>
  );
};

export default CardEditActions;
