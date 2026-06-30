'use client'

import SignatoryCard from '@/components/signatory/SignatoryCard'

/**
 * SignatoryTimeline — Planning & Forecasting approval-layer progress + approve/reject/override
 * actions (frontend doc `00 §5`, `00 §7`).
 *
 * This is a thin alias over the app's canonical `SignatoryCard`, so every signatory-gated planning
 * record (ScopeBaseline, ScopeChangeRequest, BudgetVersion, Risk acceptance, RiskResponse,
 * DecisionLog, NonConformanceReport, AuditFinding, Contract, InterimPaymentCertificate,
 * SubcontractorRABill, WIPReliefDocument, VariationOrder) renders the same proven approval UI.
 *
 * Usage (after a record's `submit` action creates the approval rows): pass the record's own
 * `signatory_details` + `signatory_history` (returned on its get/detail endpoint), the record UUID
 * as `objectId`, the backend model name (e.g. "ScopeBaseline"), the record `status`, the
 * action-gating `uiPermissions`, and an `onActionSuccess` callback to re-fetch the record.
 *
 *   <SignatoryTimeline
 *     signatory_details={record.signatory_details}
 *     signatory_history={record.signatory_history}
 *     objectId={record.id}
 *     modelName="ScopeBaseline"
 *     status={record.status}
 *     uiPermissions={can}
 *     onActionSuccess={refetch}
 *   />
 *
 * The component resolves the content type via `signatoryApprovalApi.getContentType(modelName)` and
 * renders nothing when the record has no signatories assigned.
 */
const SignatoryTimeline = (props) => <SignatoryCard {...props} />

export default SignatoryTimeline
