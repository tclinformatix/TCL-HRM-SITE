'use client';

/**
 * The mode picker for Budget Item bulk upload — rendered in `BulkUploadModal`'s
 * `settings` slot. Budget item uploads are document-shaped and always target one
 * Budget Header, chosen by the caller (`budgetHeaderId`); this only decides HOW the
 * upload treats that header's lines:
 *
 *   update    - edit the current draft version in place. Requires a draft header.
 *   revision  - supersede the approved version and start a new draft from a copy.
 *               Requires an approved header.
 *
 * Neither mode submits for approval — that stays a deliberate action on the normal
 * budget screen. Mirrors the two-mode contract in
 * `budgeting_and_estimation/bulk_upload/specs/budget_item.py`.
 */
import { Alert, Form } from 'react-bootstrap';

const BudgetBulkUploadSettings = ({ headerStatus = '', mode, onModeChange }) => {
    const normalizedStatus = String(headerStatus || '').toLowerCase();
    const isDraft = normalizedStatus === 'draft';
    const isApproved = normalizedStatus === 'approved';

    return (
        <div>
            <Form.Label className="fs-13 fw-semibold mb-2">How should this upload be applied?</Form.Label>
            <div className="d-flex flex-column gap-2 mb-2">
                <Form.Check
                    type="radio"
                    id="bulk-mode-update"
                    name="budget-bulk-mode"
                    className="fs-13"
                    checked={mode === 'update'}
                    disabled={!isDraft}
                    onChange={() => onModeChange('update')}
                    label={
                        <span>
                            Update existing budget
                            <span className="text-muted fs-12"> — edit the current draft version&apos;s lines</span>
                        </span>
                    }
                />
                <Form.Check
                    type="radio"
                    id="bulk-mode-revision"
                    name="budget-bulk-mode"
                    className="fs-13"
                    checked={mode === 'revision'}
                    disabled={!isApproved}
                    onChange={() => onModeChange('revision')}
                    label={
                        <span>
                            Create new revision
                            <span className="text-muted fs-12"> — supersede the approved version and start a new draft</span>
                        </span>
                    }
                />
            </div>
            {!isDraft && !isApproved ? (
                <Alert variant="warning" className="fs-12 py-2 mb-0">
                    This budget is {headerStatus || 'in an unknown status'} — bulk upload needs a Draft header
                    (to update) or an Approved header (to start a revision).
                </Alert>
            ) : null}
        </div>
    );
};

export default BudgetBulkUploadSettings;
