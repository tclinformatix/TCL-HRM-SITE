import React from 'react';
import CancelButton from '@/components/ui/CancelButton';
import SaveButton from '@/components/ui/SaveButton';
import EditButton from '@/components/ui/EditButton';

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
      <div className="d-flex flex-wrap gap-2 align-items-center">
        {extraActions}
        {canAction && onEdit && (
          <EditButton
            onClick={onEdit}
            label={hasData ? editLabel : addLabel}
            isAdd={!hasData}
          />
        )}
      </div>
    );
  }

  return (
    <div className="d-flex flex-wrap gap-2 align-items-center">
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
