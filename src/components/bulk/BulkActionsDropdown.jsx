'use client'

/**
 * The single toolbar entry point for a module's bulk operations.
 *
 * One dropdown rather than three buttons, so adding bulk upload to a page does not
 * push its existing actions off the row. Built on the shared `RichActionDropdown`.
 *
 * `can` is the object returned by `useModulePermissions`, so the kebab-case action
 * names map to `canBulkUploadExcel` / `canBulkUploadCsv` / `canBulkUploadJson` /
 * `canBulkSubmit`. Bulk Upload is enabled if the user holds *any* format permission —
 * the modal then disables the individual format cards it cannot use, with a reason.
 *
 * Nothing here is hidden for lack of permission; it is shown disabled, naming what is
 * missing. Hiding produced the worst possible report — "the Bulk button does nothing" —
 * because the menu still opened, on nothing the user could act on.
 */
import React, { useMemo } from 'react'
import RichActionDropdown from '@/components/ui/RichActionDropdown'
import { guideAnchor } from '@/guidance/anchor'

const BulkActionsDropdown = ({
  can = {},
  onUpload,
  onHistory,
  onSubmit,
  /** Optional extra module-specific bulk items (e.g. Bulk Update) rendered before Bulk Upload. */
  extraItems = [],
  /** Optional guidance anchor for the Bulk dropdown trigger wrapper. */
  guideId,
  /** Optional guidance anchor for the Bulk Upload menu item. */
  uploadGuideId,
  /** Usually `!company` — nothing here works without a company selected. */
  disabled = false,
  /** Number of rows currently selected, for the bulk-submit label. */
  selectedCount = 0,
  label = 'Bulk',
  variant = 'soft-info',
  pill = true,
  style,
  className,
}) => {
  const canUpload = Boolean(
    can?.bulkUploadExcel ||
    can?.bulkUploadCsv ||
    can?.bulkUploadJson ||
    can?.bulk_upload_excel ||
    can?.bulk_upload_csv ||
    can?.bulk_upload_json ||
    can?.bulkUpload ||
    can?.bulk_upload ||
    can?.['bulk-upload']
  );

  const items = useMemo(() => [
    ...(Array.isArray(extraItems) ? extraItems : []),
    {
      label: 'Bulk Upload',
      ...(uploadGuideId ? { guideId: uploadGuideId } : {}),
      subtitle: 'Download a template, fill it in, upload',
      icon: 'solar:cloud-upload-broken',
      iconVariant: 'primary',
      onClick: onUpload,
      visible: Boolean(onUpload),
      disabled: disabled || !canUpload,
      disabledReason: !canUpload
        ? 'You do not have any bulk upload permission for this module'
        : 'Select a company first',
    },
    {
      label: selectedCount ? `Bulk Submit (${selectedCount})` : 'Bulk Submit',
      subtitle: selectedCount
        ? 'Send the selected drafts for approval'
        : 'Select draft records first',
      icon: 'solar:file-send-broken',
      iconVariant: 'success',
      onClick: onSubmit,
      visible: Boolean(onSubmit),
      disabled: disabled || !can.bulkSubmit || selectedCount === 0,
      disabledReason: !can.bulkSubmit
        ? 'You do not have the bulk submit permission for this module'
        : disabled
          ? 'Select a company first'
          : 'Select at least one draft record',
    },
    {
      label: 'Upload History',
      subtitle: 'Past uploads, results and error reports',
      icon: 'solar:clock-circle-broken',
      iconVariant: 'secondary',
      onClick: onHistory,
      // Reading past jobs follows view permission
      visible: Boolean(onHistory && can?.view),
      disabled,
      disabledReason: 'Select a company first',
    },
  ], [can.bulkSubmit, can.view, canUpload, disabled, extraItems, onHistory, onSubmit, onUpload, selectedCount, uploadGuideId])

  if (!items.some((item) => item.visible)) return null

  const dropdown = (
    <RichActionDropdown
      id="bulk-actions-dropdown"
      label={label}
      icon="solar:layers-minimalistic-broken"
      variant={variant}
      // The toggle stays enabled even when nothing inside is actionable. Disabling it
      // was worse: a greyed button that will not open cannot tell you why, so
      // "select a company first" became "the bulk button is broken". Opening onto
      // rows that state their own reason is the only version that explains itself.
      items={items}
      pill={pill}
      style={style}
      className={className}
    />
  )

  return guideId ? (
    <span className="d-inline-flex" {...guideAnchor(guideId)}>
      {dropdown}
    </span>
  ) : dropdown
}

export default BulkActionsDropdown
