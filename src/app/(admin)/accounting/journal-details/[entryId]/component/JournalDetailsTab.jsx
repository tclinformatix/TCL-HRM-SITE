"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Row, Col, Card, CardBody, CardHeader, Badge, Button, Spinner, Table, Form, InputGroup } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { journalEntryApi, journalLineApi } from "../../../journal-entry/utils/journalApi";
import LoadingComponent from "@/components/LoadingComponent";
import { fmt, toOpt } from "../../../journal-entry/utils/helper";
import SignatoryCard from "./SignatoryCard";
import EntryInfoSection from "./EntryInfoSection";
import LineRow from "./LineRow";
import { signatoryApprovalApi } from "@/utils/erpSignatoryApi";
import { useModal } from "@/hooks/useModalView";
import ActionConfirmModal from "@/components/modals/ActionConfirmModal";

// ─── Constants ────────────────────────────────────────────────────────────────
const EMPTY_LINE = { account: "", cost_center: "", description: "", debit: "0.00", credit: "0.00" };
const TASK_ID    = signatoryApprovalApi.taskTypes.journalentry ?? 36;

// Actions that MUST have a non-empty comment before proceeding
const COMMENT_REQUIRED = new Set(["reject", "overrideReject"]);

// ─── Signatory action config ──────────────────────────────────────────────────
const SIGNATORY_ACTIONS = [
    { key: "approve",         label: "Approve Posting",          variant: "success", permKey: "canApprove",  useOverride: false, loading: "Approving"  },
    { key: "reject",          label: "Reject Posting",           variant: "danger",  permKey: "canReject",   useOverride: false, loading: "Rejecting"  },
    { key: "overrideApprove", label: "Override Approve Posting", variant: "warning", permKey: "canOverride", useOverride: true,  loading: "Overriding" },
    { key: "overrideReject",  label: "Override Reject Posting",  variant: "danger",  permKey: "canOverride", useOverride: true,  loading: "Overriding" },
];

// ─── Entry lifecycle modal config ─────────────────────────────────────────────
const entryModalConfig = (docNo) => ({
    submit:   { icon: "solar:check-circle-broken",       actionName: "Submit",   variant: "success", message: `Post entry "${docNo}" to the approval workflow?`            },
    resubmit: { icon: "solar:restart-circle-broken",     actionName: "Resubmit", variant: "primary", message: `Resubmit entry "${docNo}" for re-approval?`                 },
    reverse:  { icon: "solar:arrow-to-down-left-broken", actionName: "Reverse",  variant: "info",    message: `Reverse entry "${docNo}"? This will create a counter entry.` },
});

/**
 * Full detail view for a journal entry.
 *
 * @prop {string}   entryId       — journal entry UUID
 * @prop {string}   compId        — company UUID (for line-item dropdowns)
 * @prop {string}   actionId      — signatory action UUID
 * @prop {Function} onBack        — called when Back is clicked
 * @prop {Function} showAlert     — (message, variant?) => void
 * @prop {object}   uiPermissions — { canCreate, canUpdate, canDelete, canApprove, canReject, canOverride }
 */
const JournalDetailsTab = ({ uiPermissions, entryId, compId = null, actionId = null, onBack, showAlert }) => {

    // ── Entry + dropdown data ──────────────────────────────────────────────
    const [entry,             setEntry]             = useState(null);
    const [accountOptions,    setAccountOptions]    = useState([]);
    const [costCenterOptions, setCostCenterOptions] = useState([]);
    const [resubmitable,      setResubmitable]      = useState(false);

    // ── Inline line editing ────────────────────────────────────────────────
    const [newLine,       setNewLine]       = useState(EMPTY_LINE);
    const [editingEntry,  setEditingEntry]  = useState(false);
    const [editingLineId, setEditingLineId] = useState(null);
    const [editingData,   setEditingData]   = useState(null);
    const [lineSearch,    setLineSearch]    = useState("");

    // ── Per-line loading states ────────────────────────────────────────────
    const [addingLine,     setAddingLine]     = useState(false);
    const [savingLineId,   setSavingLineId]   = useState(null);   // line.id while saving
    const [deletingLineId, setDeletingLineId] = useState(null);   // line.id while deleting

    // ── Delete line modal ──────────────────────────────────────────────────
    const [lineToDelete, setLineToDelete] = useState(null);
    const deleteLineModal = useModal();

    // ── Global loading flags ───────────────────────────────────────────────
    const [entryLoading,  setEntryLoading]  = useState(false);
    const [utilsLoading,  setUtilsLoading]  = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // ── Modal error + comment/reason states ───────────────────────────────
    const [entryModalError,     setEntryModalError]     = useState("");
    const [signatoryModalError, setSignatoryModalError] = useState("");
    const [signatoryComment,    setSignatoryComment]    = useState("");
    const [reversalReason,      setReversalReason]      = useState("");

    // ── Access checks ──────────────────────────────────────────────────────
    const [canAction,   setCanAction]   = useState(false);
    const [canOverride, setCanOverride] = useState(false);

    // ── Entry lifecycle modals ─────────────────────────────────────────────
    const submitModal   = useModal();
    const resubmitModal = useModal();
    const reverseModal  = useModal();

    // ── Signatory modals (one per action) ─────────────────────────────────
    const signatoryModals = {
        approve:         useModal(),
        reject:          useModal(),
        overrideApprove: useModal(),
        overrideReject:  useModal(),
    };

    // ── Data fetchers ─────────────────────────────────────────────────────

    const loadEntry = useCallback(async () => {
        setEntryLoading(true);
        try {
            const data = await journalEntryApi.get(entryId);
            setEntry(data);
            if (data) loadPermissions(data);
            const a = await journalEntryApi.canResubmitted(entryId);
            if (a) setResubmitable(a.can_resubmit);
        } catch (err) {
            showAlert(err.message || "Failed to load entry", "danger");
        } finally {
            setEntryLoading(false);
        }
    }, [entryId, showAlert]);

    const loadUtils = useCallback(async () => {
        if (!compId) return;
        setUtilsLoading(true);
        try {
            const data = await journalLineApi.getUtils(compId);
            if (Array.isArray(data?.accounts))     setAccountOptions(toOpt(data.accounts, a => a.id, a => a.name));
            if (Array.isArray(data?.cost_centers)) setCostCenterOptions(toOpt(data.cost_centers, c => c.id, c => c.cost_center_name));
        } catch (err) {
            showAlert(err.message || "Failed to load dropdowns", "danger");
        } finally {
            setUtilsLoading(false);
        }
    }, [compId, showAlert]);

    const loadPermissions = async (entry) => {
        setActionLoading(true);
        try {
            const actionRes   = (actionId && entry && entry.status !== "DRAFT") ? await signatoryApprovalApi.canAction(actionId)              : null;
            const overrideRes = (TASK_ID  && entry && entry.status !== "DRAFT") ? await signatoryApprovalApi.canOverride(TASK_ID, entryId)    : null;
            if (actionRes)   setCanAction(actionRes.can_action);
            if (overrideRes) setCanOverride(overrideRes.can_override);
        } catch (err) {
            showAlert(err.message || "Failed to check permissions", "danger");
        } finally {
            setActionLoading(false);
        }
    };

    useEffect(() => { loadEntry(); loadUtils(); }, [loadEntry, loadUtils]);

    // ── Line CRUD ──────────────────────────────────────────────────────────

    const startEdit  = (line) => {
        setEditingLineId(line.id);
        setEditingData({
            account:     String(line.account ?? ""),
            cost_center: String(line.cost_center ?? ""),
            description: line.description || "",
            debit:       line.debit,
            credit:      line.credit,
        });
    };

    const cancelEdit = () => { setEditingLineId(null); setEditingData(null); };

    const handleAddLine = async () => {
        try {
            setAddingLine(true);
            await journalLineApi.create({
                entry_id:       entryId,
                account_id:     newLine.account,
                cost_center_id: newLine.cost_center,
                description:    newLine.description || "",
                debit:          newLine.debit,
                credit:         newLine.credit,
            });
            showAlert("Line added successfully", "success");
            setNewLine(EMPTY_LINE);
            const newLineData = await journalLineApi.get(entryId);
            if (newLineData && Array.isArray(newLineData.journal_lines))
                setEntry(prev => ({ ...prev, lines: newLineData.journal_lines }));
        } catch (err) {
            showAlert(err.message || "Failed to add line", "danger");
        } finally {
            setAddingLine(false);
        }
    };

    const handleSaveLine = async (line) => {
        if (editingData.debit  === "") editingData.debit  = "0";
        if (editingData.credit === "") editingData.credit = "0";
        if (Number(editingData.debit) === 0 && Number(editingData.credit) === 0) {
            showAlert("Either Debit or Credit must be greater than zero", "warning");
            return;
        }
        try {
            setSavingLineId(line.id);
            await journalLineApi.update(line.id, {
                account_id:     editingData.account,
                cost_center_id: editingData.cost_center,
                description:    editingData.description || "",
                debit:          editingData.debit,
                credit:         editingData.credit,
            });
            showAlert("Line updated successfully", "success");
            cancelEdit();
            const newLineData = await journalLineApi.get(entryId);
            if (newLineData && Array.isArray(newLineData.journal_lines))
                setEntry(prev => ({ ...prev, lines: newLineData.journal_lines }));
        } catch (err) {
            showAlert(err.message || "Failed to update line", "danger");
        } finally {
            setSavingLineId(null);
        }
    };

    // Opens the confirm modal instead of window.confirm
    const openDeleteModal = (line) => {
        setLineToDelete(line);
        deleteLineModal.show();
    };

    const handleDeleteLine = async () => {
        if (!lineToDelete) return;
        try {
            setDeletingLineId(lineToDelete.id);
            await journalLineApi.delete(lineToDelete.id);
            showAlert("Line deleted successfully", "success");
            cancelEdit();
            const newLineData = await journalLineApi.get(entryId);
            if (newLineData && Array.isArray(newLineData.journal_lines))
                setEntry(prev => ({ ...prev, lines: newLineData.journal_lines }));
            
        } catch (err) {
            showAlert(err.message || "Failed to delete line", "danger");
        } finally {
            setDeletingLineId(null);
            setLineToDelete(null);
            deleteLineModal.hide();
        }
    };

    // ── Entry lifecycle actions ────────────────────────────────────────────

    const handleEntryAction = useCallback(async (action) => {
        // Mandatory reason for reversal
        if (action === "reverse" && !reversalReason.trim()) {
            setEntryModalError("Reversal reason is required.");
            return;
        }

        const apiCall = {
            submit:   () => journalEntryApi.submitJournal(entry.id),
            resubmit: () => journalEntryApi.resubmit(entry.id),
            reverse:  () => journalEntryApi.reverse(entry.id, { reversal_date: new Date().toLocaleDateString("en-CA"), reason: reversalReason }),
        }[action];

        const label = { submit: "posted", resubmit: "resubmitted", reverse: "reversed" }[action];

        setActionLoading(true);
        try {
            await apiCall();
            showAlert(`Journal entry ${label} successfully`);
            setReversalReason("");
            loadEntry();
            submitModal.hide();
            resubmitModal.hide();
            reverseModal.hide();
        } catch (err) {
            setEntryModalError(err.message || `Failed to ${action} journal entry`);
            setTimeout(() => setEntryModalError(""), 5000);
        } finally {
            setActionLoading(false);
        }
    }, [entry, showAlert, loadEntry, reversalReason]);

    // ── Signatory actions ─────────────────────────────────────────────────

    const hideSignatoryModal = useCallback(() => {
        Object.values(signatoryModals).forEach(m => m.hide());
        setSignatoryModalError("");
        setSignatoryComment("");
    }, []);

    const handleSignatoryAction = useCallback(async (action) => {
        const comment = signatoryComment.trim();

        // Mandatory comment for reject / override-reject
        if (COMMENT_REQUIRED.has(action) && !comment) {
            setSignatoryModalError("A comment is required for this action.");
            return;
        }

        const apiCall = {
            approve:         () => signatoryApprovalApi.approve(actionId, comment),
            reject:          () => signatoryApprovalApi.reject(actionId, comment),
            overrideApprove: () => signatoryApprovalApi.overrideApprove(TASK_ID, entryId, comment),
            overrideReject:  () => signatoryApprovalApi.overrideReject(TASK_ID, entryId, comment),
        }[action];

        const label = {
            approve:         "approved",
            reject:          "rejected",
            overrideApprove: "override approved",
            overrideReject:  "override rejected",
        }[action];

        setActionLoading(true);
        try {
            await apiCall();
            showAlert(`Journal entry ${label} successfully`, "success");
            hideSignatoryModal();
            loadEntry();
        } catch (err) {
            setSignatoryModalError(err.message || `Failed to ${action} journal entry`);
            setTimeout(() => setSignatoryModalError(""), 5000);
        } finally {
            setActionLoading(false);
        }
    }, [signatoryComment, actionId, entryId, showAlert, loadEntry, hideSignatoryModal]);

    // ── Derived values ─────────────────────────────────────────────────────

    const filteredLines = useMemo(() => {
        const q = lineSearch.toLowerCase().trim();
        if (!q) return entry?.lines ?? [];
        return (entry?.lines ?? []).filter(line => (
            line.account_name?.toLowerCase().includes(q)     ||
            line.cost_center_name?.toLowerCase().includes(q) ||
            line.description?.toLowerCase().includes(q)
        ));
    }, [entry?.lines, lineSearch]);

    // Live totals — reflect in-progress edits
    const totals = useMemo(() => {
        const lineTotals = (entry?.lines ?? []).reduce((acc, l) => {
            const isEditing = editingLineId === l.id && editingData;
            return {
                debit:  acc.debit  + parseFloat(isEditing ? editingData.debit  || 0 : l.debit  || 0),
                credit: acc.credit + parseFloat(isEditing ? editingData.credit || 0 : l.credit || 0),
            };
        }, { debit: 0, credit: 0 });

        return {
            debit:  lineTotals.debit  + parseFloat(newLine.debit  || 0),
            credit: lineTotals.credit + parseFloat(newLine.credit || 0),
        };
    }, [entry?.lines, editingLineId, editingData, newLine]);

    const isBalanced  = totals.debit.toFixed(2) === totals.credit.toFixed(2);
    const isDraft     = entry?.status === "DRAFT";
    const signatories = useMemo(() => entry?.signatory_details ?? {}, [entry]);

    // ── Guards ─────────────────────────────────────────────────────────────

    if (entryLoading || utilsLoading)
        return <LoadingComponent subName="Accounting" title="Journal Voucher Details" message="Loading entry details…" />;

    if (!entry) return null;

    // Active entry modal config (compact — avoids triple ternaries in JSX)
    const activeEntryAction = submitModal.open ? "submit" : resubmitModal.open ? "resubmit" : "reverse";
    const activeCfg         = entryModalConfig(entry?.doc_no || "DRAFT")[activeEntryAction];

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <>
            <div className="p-3">

                {/* ── Page Header ────────────────────────────────────────── */}
                <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-3">
                        <Button variant="outline-secondary" size="sm" onClick={onBack}>
                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" /> Back
                        </Button>
                        <div>
                            <h5 className="mb-0 fw-bold">Voucher No: {entry.doc_no || "DRAFT"}</h5>
                        </div>
                    </div>
                </div>

                <Row className="g-3">

                    {/* ── Entry Information ──────────────────────────────── */}
                    <Col xs={12}>
                        <EntryInfoSection
                            onEditingChange={setEditingEntry}
                            entry={entry}
                            uiPermissions={uiPermissions}
                            onSaved={loadEntry}
                            showAlert={showAlert}
                        />
                    </Col>

                    {/* ── Journal Lines ──────────────────────────────────── */}
                    <Col xs={12}>
                        <Card className="border">
                            <CardHeader className="py-2 border-bottom">
                                <div className="d-flex align-items-center justify-content-between gap-2">
                                    <span className="fw-medium d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:list-broken" className="fs-16 text-primary" />
                                        Journal Lines
                                        <Badge bg="primary" pill>{entry.lines?.length ?? 0}</Badge>
                                    </span>
                                    <InputGroup size="sm" style={{ width: 240 }}>
                                        <InputGroup.Text className="bg-light border-end-0">
                                            <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            className="border-start-0 bg-light"
                                            placeholder="Account, cost centre, description…"
                                            value={lineSearch}
                                            onChange={e => setLineSearch(e.target.value)}
                                        />
                                        {lineSearch && (
                                            <Button variant="outline-secondary" onClick={() => setLineSearch("")}>
                                                <IconifyIcon icon="solar:close-circle-broken" />
                                            </Button>
                                        )}
                                    </InputGroup>
                                </div>
                            </CardHeader>
                            <CardBody className="p-0">
                                <div className="table-responsive">
                                    <Table className="align-middle mb-0 table-hover table-bordered">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                {[
                                                    ["#",           "center"],
                                                    ["Account",     "start"],
                                                    ["Cost Center", "start"],
                                                    ["Description", "start"],
                                                    ["Debit",       "end"],
                                                    ["Credit",      "end"],
                                                    ["Actions",     "center"],
                                                ].map(([h, align]) => (
                                                    <th key={h} className="small fw-semibold text-muted py-2" style={{ whiteSpace: "nowrap", textAlign: align }}>
                                                        {h}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredLines.map(line =>
                                                editingLineId === line.id && uiPermissions.canUpdate ? (
                                                    <LineRow
                                                        key={line.id}
                                                        mode="edit"
                                                        formData={editingData}
                                                        onChange={(f, v) => setEditingData(p => ({ ...p, [f]: v }))}
                                                        onSubmit={() => handleSaveLine(line)}
                                                        onCancel={cancelEdit}
                                                        accountOptions={accountOptions}
                                                        costCenterOptions={costCenterOptions}
                                                        actionLoading={savingLineId === line.id}
                                                    />
                                                ) : (
                                                    <LineRow
                                                        key={line.id}
                                                        mode="read"
                                                        line={line}
                                                        entryStatus={entry.status}
                                                        onEdit={startEdit}
                                                        onDelete={openDeleteModal}
                                                        isSaving={savingLineId === line.id}
                                                        isDeleting={deletingLineId === line.id}
                                                    />
                                                )
                                            )}

                                            {uiPermissions.canCreate && isDraft && (
                                                <LineRow
                                                    mode="new"
                                                    formData={newLine}
                                                    onChange={(f, v) => setNewLine(p => ({ ...p, [f]: v }))}
                                                    onSubmit={handleAddLine}
                                                    accountOptions={accountOptions}
                                                    costCenterOptions={costCenterOptions}
                                                    actionLoading={addingLine}
                                                />
                                            )}

                                            <tr className="table-light fw-bold">
                                                <td colSpan={4} className="text-end pe-3 text-muted small">Totals</td>
                                                <td className="text-end text-success">{fmt(totals.debit)}</td>
                                                <td className="text-end text-danger">{fmt(totals.credit)}</td>
                                                <td />
                                            </tr>
                                        </tbody>
                                    </Table>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* ── Action Buttons ─────────────────────────────────── */}
                    <Col xs={12} className="d-flex align-items-center justify-content-between">
                        <h4 className="fw-bold px-2 px-1">Journal Posting Signatory Layer</h4>
                        <div className="d-flex align-items-center justify-content-end gap-2">

                            {!resubmitable && isDraft && uiPermissions.canUpdate && (
                                <Button
                                    variant="success"
                                    disabled={actionLoading || !isBalanced || editingEntry}
                                    onClick={submitModal.show}
                                    title="Submit Journal"
                                >
                                    {actionLoading
                                        ? <><Spinner size="sm" animation="border" className="me-1" /> Submitting...</>
                                        : <><IconifyIcon icon="solar:check-circle-broken" className="me-1" /> Submit</>
                                    }
                                </Button>
                            )}
                            {resubmitable && uiPermissions.canUpdate && (
                                <Button variant="primary" disabled={actionLoading} onClick={resubmitModal.show}>
                                    {actionLoading
                                        ? <><Spinner size="sm" animation="border" className="me-1" /> Resubmitting...</>
                                        : <><IconifyIcon icon="solar:restart-broken" className="me-1" /> Resubmit</>
                                    }
                                </Button>
                            )}
                            {entry.status === "POSTED" && (
                                <Button variant="info" disabled={actionLoading} onClick={reverseModal.show}>
                                    {actionLoading
                                        ? <><Spinner size="sm" animation="border" className="me-1" /> Loading...</>
                                        : <><IconifyIcon icon="solar:restart-broken" className="me-1" /> Reverse</>
                                    }
                                </Button>
                            )}

                            {/* Signatory buttons — config-driven */}
                            {!isDraft && SIGNATORY_ACTIONS.map(({ key, label, variant, permKey, useOverride }) => {
                                const hasAccess = useOverride ? canOverride : canAction;
                                if (!hasAccess || !uiPermissions[permKey]) return null;
                                if (entry.status === "POSTED" && key !== "overrideReject") return null;
                                if (canAction && (key === "overrideApprove" || key === "overrideReject")) return null;
                                return (
                                    <Button
                                        key={key}
                                        variant={variant}
                                        disabled={actionLoading}
                                        onClick={() => signatoryModals[key].show()}
                                    >
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                        {label}
                                    </Button>
                                );
                            })}
                        </div>
                    </Col>

                    {/* ── Signatories ────────────────────────────────────── */}
                    <Col xs={12}>
                        <SignatoryCard signatory_details={signatories} />
                    </Col>

                </Row>
            </div>

            {/* ── Entry lifecycle modal ─────────────────────────────────── */}
            {(submitModal.open || resubmitModal.open || reverseModal.open) && (
                <ActionConfirmModal
                    show
                    onHide={() => { submitModal.hide(); resubmitModal.hide(); reverseModal.hide(); setEntryModalError(""); setReversalReason(""); }}
                    {...activeCfg}
                    onConfirm={() => handleEntryAction(activeEntryAction)}
                    submitting={actionLoading}
                    error={entryModalError}
                >
                    {reverseModal.open && (
                        <Form.Control
                            as="textarea"
                            required
                            placeholder="Reason for reversal *"
                            value={reversalReason}
                            onChange={e => { setReversalReason(e.target.value); setEntryModalError(""); }}
                            isInvalid={!!entryModalError && !reversalReason.trim()}
                        />
                    )}
                </ActionConfirmModal>
            )}

            {/* ── Signatory action modals ───────────────────────────────── */}
            {SIGNATORY_ACTIONS.map(({ key, label, variant, loading }) =>
                signatoryModals[key].open && (
                    <ActionConfirmModal
                        key={key}
                        show
                        onHide={hideSignatoryModal}
                        onConfirm={() => handleSignatoryAction(key)}
                        actionName={label}
                        actionTimeName={loading}
                        variant={variant}
                        message={`${label} entry "${entry?.doc_no || "DRAFT"}"?`}
                        submitting={actionLoading}
                        error={signatoryModalError}
                    >
                        <Form.Control
                            type="text"
                            placeholder={COMMENT_REQUIRED.has(key) ? "Comment is required *" : "Write Comment (optional)"}
                            value={signatoryComment}
                            onChange={e => { setSignatoryComment(e.target.value); setSignatoryModalError(""); }}
                            isInvalid={!!signatoryModalError && COMMENT_REQUIRED.has(key) && !signatoryComment.trim()}
                        />
                        {COMMENT_REQUIRED.has(key) && (
                            <Form.Control.Feedback type="invalid">
                                Comment is required to {key === "reject" ? "reject" : "override reject"} an entry.
                            </Form.Control.Feedback>
                        )}
                    </ActionConfirmModal>
                )
            )}

            {/* ── Delete line confirm modal ─────────────────────────────── */}
            {deleteLineModal.open && lineToDelete && (
                <ActionConfirmModal
                    show
                    onHide={() => { deleteLineModal.hide(); setLineToDelete(null); }}
                    icon="solar:trash-bin-minimalistic-broken"
                    actionName="Delete Line"
                    variant="danger"
                    message={`Delete line #${lineToDelete.line_no} (${lineToDelete.account_name})? This cannot be undone.`}
                    onConfirm={handleDeleteLine}
                    submitting={deletingLineId === lineToDelete?.id}
                />
            )}
        </>
    );
};

export default JournalDetailsTab;