import { useState, useEffect, useCallback } from "react";
import { Card, CardBody, CardHeader, Badge, Button, Form } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { signatoryApprovalApi } from "@/utils/erpSignatoryApi";
import ActionConfirmModal from "@/components/modals/ActionConfirmModal";
import { useModal } from "@/hooks/useModalView";
import RecordHistoryModal from "@/components/modals/RecordHistoryModal";

// ─── Config ───────────────────────────────────────────────────────────────────

const TASK_ID = signatoryApprovalApi.taskTypes.journalentry ?? 36;

const SIGNATORY_ACTIONS = [
    { key: "approve",         actionName: "Approve",          variant: "success", permKey: "canApprove",  useOverride: false, label: "approved"          },
    { key: "reject",          actionName: "Reject",           variant: "danger",  permKey: "canReject",   useOverride: false, label: "rejected"          },
    { key: "overrideApprove", actionName: "Override Approve", variant: "warning", permKey: "canOverride", useOverride: true,  label: "override approved" },
    { key: "overrideReject",  actionName: "Override Reject",  variant: "danger",  permKey: "canOverride", useOverride: true,  label: "override rejected" },
];

const COMMENT_REQUIRED = new Set(["reject", "overrideReject"]);
const SIGNATORY_KEYS   = new Set(SIGNATORY_ACTIONS.map(a => a.key));

const STATUS_MAP = {
    Pending:  { bg: "warning",   text: "dark",  icon: "solar:clock-circle-broken"    },
    Approved: { bg: "success",   text: "white", icon: "solar:check-circle-broken"    },
    Rejected: { bg: "danger",    text: "white", icon: "solar:close-circle-broken"    },
    default:  { bg: "secondary", text: "white", icon: "solar:question-circle-broken" },
};
const getStatus = (s) => STATUS_MAP[s] ?? STATUS_MAP.default;

// ─── Employee row ─────────────────────────────────────────────────────────────

// ─── Employee row ─────────────────────────────────────────────────────────────

const EmployeeRow = ({ emp, showStatus, canAct, uiPermissions, onAction, actionLoading }) => {
    const approver           = emp.sequence_approver_informtion ?? {};
    const { bg, text, icon } = getStatus(emp.status);
    const isPending          = emp.status === "Pending";

    const recordHistoryModal = useModal();

    return (
        <>
            <div className="d-flex align-items-center justify-content-between gap-2 py-1">
                <div className="min-w-0">
                    <div className="fw-medium lh-sm text-truncate" style={{ fontSize: 13 }}>
                        {approver.full_name || "—"}
                    </div>
                    <div className="text-muted" style={{ fontSize: 11 }}>ID: {approver.id}</div>
                    {emp?.action_by_information?.comments && (
                        <div className="text-muted small">Comment: {emp.action_by_information.comments}</div>
                    )}
                </div>

                <div className="d-flex align-items-center gap-2 flex-shrink-0">
                    {/* Normal approve/reject — only if this employee is actionable and pending */}
                    {canAct && isPending && (
                        <>
                            {uiPermissions.canApprove && (
                                <Button size="sm" variant="success" disabled={actionLoading}
                                    onClick={() => onAction("approve", emp.pk)}
                                    style={{ fontSize: 10, padding: "2px 6px", lineHeight: 1.5 }}>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />Approve
                                </Button>
                            )}
                            {uiPermissions.canReject && (
                                <Button size="sm" variant="danger" disabled={actionLoading}
                                    onClick={() => onAction("reject", emp.pk)}
                                    style={{ fontSize: 10, padding: "2px 6px", lineHeight: 1.5 }}>
                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />Reject
                                </Button>
                            )}
                        </>
                    )}

                    {showStatus ? (
                        <Badge bg={bg} text={text} className="d-flex align-items-center gap-1" style={{ fontSize: 10 }}>
                            <IconifyIcon icon={icon} /> {emp.status}
                        </Badge>
                    ) : (
                        <span className="text-muted" style={{ fontSize: 11 }}>—</span>
                    )}

                    {uiPermissions.canAuditView && (
                        <Button
                            size="sm"
                            disabled={actionLoading}
                            onClick={recordHistoryModal.show}
                            title="View History"
                            className="rounded-pill"
                            style={{ fontSize: 10, padding: "2px 4px", lineHeight: 1.5, backgroundColor: "#C0C0C0", borderColor: "#C0C0C0", color: "#fff" }}
                        >
                            <IconifyIcon icon="solar:info-circle-broken" style={{ color: "#000" }} />
                        </Button>
                    )}
                </div>
            </div>
            <RecordHistoryModal
                show={recordHistoryModal.open}
                title={`Action History for ${approver.full_name || "this approver"}`}
                fetchData={() => signatoryApprovalApi.getHistory(emp.pk)}
                onHide={recordHistoryModal.hide}
            />
        </>
    );
};

// ─── Layer card ───────────────────────────────────────────────────────────────

const LayerCard = ({ seq, employees, actionablePks, canOverride, uiPermissions, onAction, actionLoading }) => {
    const actor              = employees.find(e => e.status === "Approved" || e.status === "Rejected");
    const layerStatus        = actor?.status ?? "Pending";
    const { bg, text, icon } = getStatus(layerStatus);

    // Override is task-level — show once per layer if any employee in this layer has override permission.
    // Exclude employees who can already act normally (they use normal approve/reject).
    const overridableEmp     = employees.find(emp => canOverride.has(emp.pk) && !actionablePks.has(emp.pk));
    const showOverride       = !!overridableEmp && uiPermissions.canOverride;

    // Backend raises error if last_approval is already in that state, so hide accordingly.
    // Use the last employee's status in this layer as the proxy for the last_approval status.
    const lastEmpStatus      = employees[employees.length - 1]?.status;
    const canOverrideApprove = showOverride && lastEmpStatus !== "Approved";
    const canOverrideReject  = showOverride && lastEmpStatus !== "Rejected";

    return (
        <div className="border rounded-3 overflow-auto">
            <div className={`d-flex align-items-center justify-content-between px-3 py-2 bg-${bg} bg-opacity-10 border-bottom`}>
                <span className="fw-semibold d-flex align-items-center gap-2" style={{ fontSize: 13 }}>
                    <span
                        className={`rounded-circle bg-${bg} text-${text} d-flex align-items-center justify-content-center fw-bold flex-shrink-0`}
                        style={{ width: 22, height: 22, fontSize: 11 }}
                    >
                        {seq}
                    </span>
                    Layer {seq}
                    <span className="text-muted fw-normal" style={{ fontSize: 11 }}>
                        · {employees.length} {employees.length === 1 ? "approver" : "approvers"}
                    </span>
                </span>
                <div className="d-flex align-items-center gap-2">
                    {/* Override buttons shown ONCE per layer, task-level action */}
                    {layerStatus != 'Approved' && canOverrideApprove && (
                        <Button size="sm" variant="warning" disabled={actionLoading}
                            onClick={() => onAction("overrideApprove", null)}
                            style={{ fontSize: 10, padding: "2px 6px", lineHeight: 1.5 }}>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />Override Approve
                        </Button>
                    )}
                    {layerStatus != 'Rejected' && canOverrideReject && (
                        <Button size="sm" variant="danger" disabled={actionLoading}
                            onClick={() => onAction("overrideReject", null)}
                            style={{ fontSize: 10, padding: "2px 6px", lineHeight: 1.5 }}>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />Override Reject
                        </Button>
                    )}
                    <Badge bg={bg} text={text} className="d-flex align-items-center gap-1" style={{ fontSize: 10 }}>
                        <IconifyIcon icon={icon} /> {layerStatus}
                    </Badge>
                </div>
            </div>

            <div className="px-3 py-2 d-flex flex-column gap-1">
                {employees.map(emp => (
                    <EmployeeRow
                        key={emp.sequence_approver_informtion?.id ?? Math.random()}
                        emp={emp}
                        showStatus={!actor || emp === actor}
                        canAct={actionablePks.has(emp.pk)}
                        uiPermissions={uiPermissions}
                        onAction={onAction}
                        actionLoading={actionLoading}
                    />
                ))}
                {(actor ?? employees[0])?.action_at && (
                    <div className="text-muted d-flex align-items-center gap-1 mt-1 pt-1 border-top" style={{ fontSize: 11 }}>
                        <IconifyIcon icon="solar:calendar-broken" />
                        {(actor ?? employees[0]).action_at}
                    </div>
                )}
            </div>
        </div>
    );
};

// ─── Main panel ───────────────────────────────────────────────────────────────

const SignatoryCard = ({ signatory_details = {}, entryId, uiPermissions = {}, onActionSuccess }) => {

    const [actionablePks, setActionablePks] = useState(new Set());
    const [canOverride,   setCanOverride]   = useState(new Set());
    const [activeModal,   setActiveModal]   = useState(null);
    const [selectedPk,    setSelectedPk]    = useState(null);
    const [comment,       setComment]       = useState("");
    const [modalError,    setModalError]    = useState("");
    const [actionLoading, setActionLoading] = useState(false);

    const closeModal = () => { setActiveModal(null); setModalError(""); setComment(""); setSelectedPk(null); };

    // ── Fetch which pks the current user can act on ────────────────────────
    useEffect(() => {
        const allEmps = Object.values(signatory_details).flat();
        if (allEmps.length === 0) return;

        const allPks = allEmps.map(e => e.pk);

        const fetchPermissions = async () => {
            try {
                const [actionResults, overrideRes] = await Promise.all([
                    Promise.all(allPks.map(pk => signatoryApprovalApi.canAction(pk).catch(() => null))),
                    Promise.all(allPks.map(pk => signatoryApprovalApi.canOverride(pk, TASK_ID, entryId).catch(() => null))),
                ]);
                setActionablePks(new Set(allPks.filter((_, i) => actionResults[i]?.can_action)));
                setCanOverride(new Set(allPks.filter((_, i) => overrideRes[i]?.can_override)));
                //console.log(new Set(allPks.filter((_, i) => overrideRes[i]?.can_override)));
            } catch {
                // silently fail — buttons just won't show
            }
        };

        fetchPermissions();
    }, [signatory_details, entryId]);

    // ── Open modal ─────────────────────────────────────────────────────────
    const handleOpenModal = useCallback((action, pk) => {
        setSelectedPk(pk);
        setActiveModal(action);
    }, []);

    // ── Confirm action ─────────────────────────────────────────────────────
    const handleConfirm = useCallback(async () => {
        const c = comment.trim();
        if (COMMENT_REQUIRED.has(activeModal) && !c) {
            setModalError("A comment is required for this action.");
            return;
        }

        const apiMap = {
            approve:         () => signatoryApprovalApi.approve(selectedPk, c),
            reject:          () => signatoryApprovalApi.reject(selectedPk, c),
            overrideApprove: () => signatoryApprovalApi.overrideApprove(TASK_ID, entryId, c),
            overrideReject:  () => signatoryApprovalApi.overrideReject(TASK_ID, entryId, c),
        };

        const { label } = SIGNATORY_ACTIONS.find(a => a.key === activeModal);
        setActionLoading(true);
        try {
            await apiMap[activeModal]();
            closeModal();
            onActionSuccess?.();
        } catch (err) {
            setModalError(err.message || `Failed to ${label} entry`);
        } finally {
            setActionLoading(false);
        }
    }, [comment, activeModal, selectedPk, entryId, onActionSuccess]);

    // ── Derived ────────────────────────────────────────────────────────────
    const layers         = Object.entries(signatory_details);
    const totalLayers    = layers.length;
    const resolvedLayers = layers.filter(([, emps]) => emps.some(e => e.status === "Approved" || e.status === "Rejected")).length;
    const activeSignCfg  = activeModal && SIGNATORY_KEYS.has(activeModal) ? SIGNATORY_ACTIONS.find(a => a.key === activeModal) : null;

    return (
        <>
            <Card className="border h-100">
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">
                        <span className="fw-medium d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16 text-primary" />
                            Signatories
                        </span>
                        {totalLayers > 0 && <span className="text-muted small">{resolvedLayers}/{totalLayers} layers</span>}
                    </div>
                </CardHeader>
                <CardBody className="d-flex flex-column gap-1">
                    {layers.length === 0
                        ? <span className="text-muted small">No signatories assigned.</span>
                        : layers.map(([seq, employees]) => (
                            <LayerCard
                                key={seq} seq={seq} employees={employees}
                                actionablePks={actionablePks}
                                canOverride={canOverride}
                                uiPermissions={uiPermissions}
                                onAction={handleOpenModal}
                                actionLoading={actionLoading}
                            />
                        ))
                    }
                </CardBody>
            </Card>

            {activeSignCfg && (
                <ActionConfirmModal
                    show
                    onHide={closeModal}
                    actionName={activeSignCfg.actionName}
                    variant={activeSignCfg.variant}
                    message={`${activeSignCfg.actionName} this signatory entry?`}
                    onConfirm={handleConfirm}
                    submitting={actionLoading}
                    error={modalError}
                >
                    <Form.Control
                        type="text"
                        placeholder={COMMENT_REQUIRED.has(activeModal) ? "Comment is required *" : "Write comment (optional)"}
                        value={comment}
                        onChange={e => { setComment(e.target.value); setModalError(""); }}
                        isInvalid={!!modalError && COMMENT_REQUIRED.has(activeModal) && !comment.trim()}
                        onKeyDown={e => { if (e.key === "Enter") handleConfirm(); }}
                    />
                    {COMMENT_REQUIRED.has(activeModal) && (
                        <Form.Control.Feedback type="invalid">
                            A comment is required to {activeModal === "reject" ? "reject" : "override reject"} this entry.
                        </Form.Control.Feedback>
                    )}
                </ActionConfirmModal>
            )}
        </>
    );
};

export default SignatoryCard;