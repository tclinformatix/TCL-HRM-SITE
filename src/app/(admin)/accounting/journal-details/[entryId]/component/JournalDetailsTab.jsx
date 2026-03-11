"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Row, Col, Card, CardBody, CardHeader, Badge, Button, Table, Form, InputGroup, Spinner } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { journalEntryApi, journalLineApi } from "../../../journal-entry/utils/journalApi";
import LoadingComponent from "@/components/LoadingComponent";
import { fmt, toOpt } from "../../../journal-entry/utils/helper";
import SignatoryCard from "./SignatoryCard";
import EntryInfoSection from "./EntryInfoSection";
import LineRow from "./LineRow";
import { signatoryApprovalApi } from "@/utils/erpSignatoryApi";
import ActionConfirmModal from "@/components/modals/ActionConfirmModal";
import Link from "next/link";

// ─── Module-level config ──────────────────────────────────────────────────────

const TASK_ID    = signatoryApprovalApi.taskTypes.journalentry ?? 36;
const EMPTY_LINE = { account: "", cost_center: "", description: "", debit: "0.00", credit: "0.00" };

// Modal actions whose comment field is mandatory before confirming
const COMMENT_REQUIRED = new Set(["reject", "overrideReject"]);

// Entry lifecycle: icon / label used by both action buttons and confirm modals
const ENTRY_ACTIONS = {
    submit:   { icon: "solar:check-circle-broken",       actionName: "Submit",   variant: "success", label: "posted"       },
    resubmit: { icon: "solar:restart-circle-broken",     actionName: "Resubmit", variant: "primary", label: "resubmitted"  },
    reverse:  { icon: "solar:arrow-to-down-left-broken", actionName: "Reverse",  variant: "info",    label: "reversed"     },
};

// Signatory actions — single source of truth for buttons, modals, and API dispatch
const SIGNATORY_ACTIONS = [
    { key: "approve",         actionName: "Approve Posting",          variant: "success", permKey: "canApprove",  useOverride: false, label: "approved"          },
    { key: "reject",          actionName: "Reject Posting",           variant: "danger",  permKey: "canReject",   useOverride: false, label: "rejected"          },
    { key: "overrideApprove", actionName: "Override Approve Posting", variant: "warning", permKey: "canOverride", useOverride: true,  label: "override approved" },
    { key: "overrideReject",  actionName: "Override Reject Posting",  variant: "danger",  permKey: "canOverride", useOverride: true,  label: "override rejected" },
];

const SIGNATORY_KEYS = new Set(SIGNATORY_ACTIONS.map(a => a.key));

const TABLE_COLS = [
    ["#","center"], ["Account","start"], ["Cost Center","start"], ["Description","start"],
    ["Debit","end"], ["Credit","end"],   ["Actions","center"],
];

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Full detail view for a journal entry.
 * @prop {string}   entryId       — journal entry UUID
 * @prop {string}   compId        — company UUID (for line-item dropdowns)
 * @prop {string}   actionId      — signatory action UUID
 * @prop {Function} onBack        — called when Back is clicked
 * @prop {Function} showAlert     — (message, variant?) => void
 * @prop {object}   uiPermissions — { canCreate, canUpdate, canDelete, canApprove, canReject, canOverride }
 */
const JournalDetailsTab = ({ uiPermissions, entryId, compId = null, actionId = null, onBack, showAlert }) => {

    // ── Data ───────────────────────────────────────────────────────────────
    const [entry,             setEntry]             = useState(null);
    const [accountOptions,    setAccountOptions]    = useState([]);
    const [costCenterOptions, setCostCenterOptions] = useState([]);
    const [resubmitable,      setResubmitable]      = useState(false);

    // ── Line editing ───────────────────────────────────────────────────────
    const [newLine,       setNewLine]       = useState(EMPTY_LINE);
    const [editingEntry,  setEditingEntry]  = useState(false);
    const [editingLineId, setEditingLineId] = useState(null);
    const [editingData,   setEditingData]   = useState(null);
    const [lineSearch,    setLineSearch]    = useState("");

    // ── Loading — grouped by concern ──────────────────────────────────────
    const [loading, setLoading] = useState({ entry: false, utils: false, action: false, adding: false, export: false });
    const [lineOp,  setLineOp]  = useState({ saving: null, deleting: null }); // hold line.id while in-flight

    // ── Single active-modal state replaces 8 individual useModal hooks ────
    // Values: null | "submit" | "resubmit" | "reverse" | "deleteLine" | "approve" | "reject" | "overrideApprove" | "overrideReject"

    const [activeModal,    setActiveModal]    = useState(null);
    const [lineToDelete,   setLineToDelete]   = useState(null);
    const [modalError,     setModalError]     = useState("");
    const [comment,        setComment]        = useState("");   // signatory comment
    const [reversalReason, setReversalReason] = useState("");

    // ── Permissions ────────────────────────────────────────────────────────
    const [canAction,   setCanAction]       = useState(false);
    const [actionMessage, setActionMessage] = useState(null);
    const [canOverride, setCanOverride]     = useState(false);

    // ── Helpers ────────────────────────────────────────────────────────────
    const setLoad    = (key, val) => setLoading(p => ({ ...p, [key]: val }));
    const closeModal = () => { setActiveModal(null); setModalError(""); setComment(""); };

    // Re-fetches only the lines array and patches entry in-place
    const refreshLines = useCallback(async () => {
        const data = await journalLineApi.get(entryId);
        if (data?.journal_lines) setEntry(prev => ({ ...prev, lines: data.journal_lines }));
    }, [entryId]);

    // ── Fetchers ───────────────────────────────────────────────────────────

    const loadEntry = useCallback(async () => {
        setLoad("entry", true);
        try {
            const [data, resubRes] = await Promise.all([
                journalEntryApi.get(entryId),
                journalEntryApi.canResubmitted(entryId),
            ]);
            setEntry(data);
            if (resubRes) setResubmitable(resubRes.can_resubmit);

            // Permissions only relevant outside DRAFT
            if (data?.status !== "DRAFT") {
                setLoad("action", true);
                try {
                    const [actionRes, overrideRes] = await Promise.all([
                        actionId ? signatoryApprovalApi.canAction(actionId)           : null,
                        TASK_ID  ? signatoryApprovalApi.canOverride(TASK_ID, entryId) : null,
                    ]);
                    if (actionRes)   {
                        setCanAction(actionRes.can_action);
                        if(actionRes.ids && actionRes.ids["sequence 1"]) {
                            setActionMessage(
                                <span>{actionRes.message}. To load 
                                    <Link 
                                        style={{color: "blue"}} 
                                        href={`/accounting/journal-details/${entryId}/?action=${actionRes.ids["sequence 1"]}`}
                                    > Click </Link>.
                                </span>
                            )
                        }
                    }
                    if (overrideRes) setCanOverride(overrideRes.can_override);
                } finally {
                    setLoad("action", false);
                }
            }
        } catch (err) {
            showAlert(err.message || "Failed to load entry", "danger");
        } finally {
            setLoad("entry", false);
        }
    }, [entryId, actionId, showAlert]);

    const loadUtils = useCallback(async () => {
        if (!compId) return;
        setLoad("utils", true);
        try {
            const data = await journalLineApi.getUtils(compId);
            if (data?.accounts)     setAccountOptions(toOpt(data.accounts,      a => a.id, a => a.name));
            if (data?.cost_centers) setCostCenterOptions(toOpt(data.cost_centers, c => c.id, c => c.cost_center_name));
        } catch (err) {
            showAlert(err.message || "Failed to load dropdowns", "danger");
        } finally {
            setLoad("utils", false);
        }
    }, [compId, showAlert]);

    useEffect(() => { loadEntry(); loadUtils(); }, [loadEntry, loadUtils]);

    // ── Line CRUD ──────────────────────────────────────────────────────────

    const startEdit  = (line) => {
        setEditingLineId(line.id);
        setEditingData({ account: String(line.account ?? ""), cost_center: String(line.cost_center ?? ""), description: line.description || "", debit: line.debit, credit: line.credit });
    };
    const cancelEdit = () => { setEditingLineId(null); setEditingData(null); };

    const handleAddLine = async () => {
        setLoad("adding", true);
        try {
            await journalLineApi.create({ entry_id: entryId, account_id: newLine.account, cost_center_id: newLine.cost_center, description: newLine.description || "", debit: newLine.debit, credit: newLine.credit });
            showAlert("Line added successfully", "success");
            setNewLine(EMPTY_LINE);
            await refreshLines();
        } catch (err) {
            showAlert(err.message || "Failed to add line", "danger");
        } finally {
            setLoad("adding", false);
        }
    };

    const handleSaveLine = async (line) => {
        const d = { ...editingData, debit: editingData.debit || "0", credit: editingData.credit || "0" };
        if (Number(d.debit) === 0 && Number(d.credit) === 0) { showAlert("Either Debit or Credit must be greater than zero", "warning"); return; }
        setLineOp(p => ({ ...p, saving: line.id }));
        try {
            await journalLineApi.update(line.id, { account_id: d.account, cost_center_id: d.cost_center, description: d.description || "", debit: d.debit, credit: d.credit });
            showAlert("Line updated successfully", "success");
            cancelEdit();
            await refreshLines();
        } catch (err) {
            showAlert(err.message || "Failed to update line", "danger");
        } finally {
            setLineOp(p => ({ ...p, saving: null }));
        }
    };

    const handleDeleteLine = async () => {
        setLineOp(p => ({ ...p, deleting: lineToDelete.id }));
        try {
            await journalLineApi.delete(lineToDelete.id);
            showAlert("Line deleted successfully", "success");
            cancelEdit();
            await refreshLines();
        } catch (err) {
            showAlert(err.message || "Failed to delete line", "danger");
        } finally {
            setLineOp(p => ({ ...p, deleting: null }));
            setLineToDelete(null);
            closeModal();
        }
    };

    // ── Entry lifecycle (submit / resubmit / reverse) ─────────────────────

    const handleEntryAction = useCallback(async (action) => {
        if (action === "reverse" && !reversalReason.trim()) { setModalError("Reversal reason is required."); return; }

        const apiMap = {
            submit:   () => journalEntryApi.submitJournal(entry.id),
            resubmit: () => journalEntryApi.resubmit(entry.id),
            reverse:  () => journalEntryApi.reverse(entry.id, { reversal_date: new Date().toLocaleDateString("en-CA"), reason: reversalReason }),
        };

        setLoad("action", true);
        try {
            await apiMap[action]();
            showAlert(`Journal entry ${ENTRY_ACTIONS[action].label} successfully`);
            setReversalReason("");
            closeModal();
            loadEntry();
        } catch (err) {
            setModalError(err.message || `Failed to ${action} entry`);
        } finally {
            setLoad("action", false);
        }
    }, [entry, reversalReason, showAlert, loadEntry]);

    const handleExport = async () => {
        const vou = entry;
        if( !vou || !vou.id ) return;
        try{
            setLoading(prev => ({...prev, export: true}));
            const blob = await journalEntryApi.getExport(vou.id);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;

            const filename = `${vou.doc_no || ''}_voucher_report_${vou.date || ''}.pdf`;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            showAlert(`${filename} report exported successfullt`, 'success');
        } catch(error){
            showAlert(error?.message || 'Failed to export journal voucher', 'danger');
        } finally{
            setLoading(prev => ({...prev, export: false}));
        }
    }

    // ── Signatory (approve / reject / overrides) ──────────────────────────

    const handleSignatoryAction = useCallback(async (action) => {
        const c = comment.trim();
        if (COMMENT_REQUIRED.has(action) && !c) { setModalError("A comment is required for this action."); return; }

        const apiMap = {
            approve:         () => signatoryApprovalApi.approve(actionId, c),
            reject:          () => signatoryApprovalApi.reject(actionId, c),
            overrideApprove: () => signatoryApprovalApi.overrideApprove(TASK_ID, entryId, c),
            overrideReject:  () => signatoryApprovalApi.overrideReject(TASK_ID, entryId, c),
        };

        const { label } = SIGNATORY_ACTIONS.find(a => a.key === action);
        setLoad("action", true);
        try {
            await apiMap[action]();
            showAlert(`Journal entry ${label} successfully`, "success");
            closeModal();
            loadEntry();
        } catch (err) {
            setModalError(err.message || `Failed to ${action} entry`);
        } finally {
            setLoad("action", false);
        }
    }, [comment, actionId, entryId, showAlert, loadEntry]);

    // ── Derived values ─────────────────────────────────────────────────────

    const filteredLines = useMemo(() => {
        const q = lineSearch.toLowerCase().trim();
        if (!q) return entry?.lines ?? [];
        return (entry?.lines ?? []).filter(l =>
            l.account_name?.toLowerCase().includes(q) ||
            l.cost_center_name?.toLowerCase().includes(q) ||
            l.description?.toLowerCase().includes(q)
        );
    }, [entry?.lines, lineSearch]);

    const totals = useMemo(() => {
        const base = (entry?.lines ?? []).reduce((acc, l) => {
            const live = editingLineId === l.id && editingData;
            return {
                debit:  acc.debit  + parseFloat(live ? editingData.debit  || 0 : l.debit  || 0),
                credit: acc.credit + parseFloat(live ? editingData.credit || 0 : l.credit || 0),
            };
        }, { debit: 0, credit: 0 });
        return { debit: base.debit + parseFloat(newLine.debit || 0), credit: base.credit + parseFloat(newLine.credit || 0) };
    }, [entry?.lines, editingLineId, editingData, newLine]);

    const isBalanced = totals.debit.toFixed(2) === totals.credit.toFixed(2);
    const isDraft    = entry?.status === "DRAFT";

    // ── Modal type resolution ──────────────────────────────────────────────
    const isEntryModal     = activeModal && activeModal in ENTRY_ACTIONS;
    const isSignatoryModal = activeModal && SIGNATORY_KEYS.has(activeModal);
    const isDeleteModal    = activeModal === "deleteLine";
    const activeSignCfg    = isSignatoryModal ? SIGNATORY_ACTIONS.find(a => a.key === activeModal) : null;

    // ── Guards ─────────────────────────────────────────────────────────────

    if (loading.entry || loading.utils)
        return <LoadingComponent subName="Accounting" title="Journal Voucher Details" message="Loading entry details…" />;
    if (!entry) return null;

    const docNo = entry.doc_no || "DRAFT";

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <>
            <div className="p-3">

                {/* ── Page Header ────────────────────────────────────────── */}
                <section className="d-flex align-items-center justify-content-between">
                    <div className="d-flex align-items-center gap-3 mb-3">
                        <Button variant="outline-secondary" size="sm" onClick={onBack}>
                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" /> Back
                        </Button>
                        <h5 className="mb-0 fw-bold">Voucher No: {docNo}</h5>
                    </div>
                </section>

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
                                                {TABLE_COLS.map(([h, align]) => (
                                                    <th key={h} className="small fw-semibold text-muted py-2" style={{ whiteSpace: "nowrap", textAlign: align }}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredLines.map(line =>
                                                editingLineId === line.id && uiPermissions.canUpdate ? (
                                                    <LineRow key={line.id} mode="edit"
                                                        formData={editingData}
                                                        onChange={(f, v) => setEditingData(p => ({ ...p, [f]: v }))}
                                                        onSubmit={() => handleSaveLine(line)}
                                                        onCancel={cancelEdit}
                                                        accountOptions={accountOptions}
                                                        costCenterOptions={costCenterOptions}
                                                        actionLoading={lineOp.saving === line.id}
                                                    />
                                                ) : (
                                                    <LineRow key={line.id} mode="read"
                                                        line={line}
                                                        entryStatus={entry.status}
                                                        onEdit={startEdit}
                                                        onDelete={l => { setLineToDelete(l); setActiveModal("deleteLine"); }}
                                                        isSaving={lineOp.saving === line.id}
                                                        isDeleting={lineOp.deleting === line.id}
                                                    />
                                                )
                                            )}

                                            {uiPermissions.canCreate && isDraft && (
                                                <LineRow mode="new"
                                                    formData={newLine}
                                                    onChange={(f, v) => setNewLine(p => ({ ...p, [f]: v }))}
                                                    onSubmit={handleAddLine}
                                                    accountOptions={accountOptions}
                                                    costCenterOptions={costCenterOptions}
                                                    actionLoading={loading.adding}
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
                        <h4 className="fw-bold px-1">Journal Posting Signatory Layer</h4>
                        <div className="d-flex flex-column align-items-end gap-1">
                            <div className="d-flex gap-2">
                                {uiPermissions.canExport &&
                                    <Button variant="info" onClick={handleExport} disabled={!entry || loading.export}>
                                        {loading.export 
                                            ? <span><Spinner size='sm'/> Exporting</span>
                                            : <span><IconifyIcon icon="solar:export-broken" /> Export</span>}
                                    </Button>
                                }
                                {!resubmitable && isDraft && uiPermissions.canUpdate && (
                                    <Button variant="success" disabled={loading.action || !isBalanced || editingEntry} onClick={() => setActiveModal("submit")}>
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" /> Submit
                                    </Button>
                                )}
                                {resubmitable && uiPermissions.canUpdate && (
                                    <Button variant="primary" disabled={loading.action} onClick={() => setActiveModal("resubmit")}>
                                        <IconifyIcon icon="solar:restart-broken" className="me-1" /> Resubmit
                                    </Button>
                                )}
                                {entry.status === "POSTED" && (
                                    <Button variant="info" disabled={loading.action} onClick={() => setActiveModal("reverse")}>
                                        <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reverse
                                    </Button>
                                )}

                                {/* Signatory buttons — fully driven by SIGNATORY_ACTIONS config */}
                                {!isDraft && SIGNATORY_ACTIONS.map(({ key, actionName, variant, permKey, useOverride }) => {
                                    const hasAccess = useOverride ? canOverride : canAction;
                                    if (!hasAccess || !uiPermissions[permKey]) return null;
                                    if (entry.status === "POSTED" && key !== "overrideReject") return null;
                                    if (canAction && (key === "overrideApprove" || key === "overrideReject")) return null;
                                    return (
                                        <Button key={key} variant={variant} disabled={loading.action} onClick={() => setActiveModal(key)}>
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />{actionName}
                                        </Button>
                                    );
                                })}
                            </div>
                            {actionMessage && <div className="text-muted small">{actionMessage}</div>}
                        </div>
                    </Col>

                    {/* ── Signatories ────────────────────────────────────── */}
                    <Col xs={12}>
                        <SignatoryCard signatory_details={entry.signatory_details ?? {}} />
                    </Col>

                </Row>
            </div>

            {/* ── Entry lifecycle modal (submit / resubmit / reverse) ───── */}
            {isEntryModal && (
                <ActionConfirmModal
                    show
                    onHide={() => { closeModal(); setReversalReason(""); }}
                    icon={ENTRY_ACTIONS[activeModal].icon}
                    actionName={ENTRY_ACTIONS[activeModal].actionName}
                    variant={ENTRY_ACTIONS[activeModal].variant}
                    message={
                        activeModal === "submit"   ? `Post entry "${docNo}" to the approval workflow?`             :
                        activeModal === "resubmit" ? `Resubmit entry "${docNo}" for re-approval?`                  :
                                                     `Reverse entry "${docNo}"? This will create a counter entry.`
                    }
                    onConfirm={() => handleEntryAction(activeModal)}
                    submitting={loading.action}
                    error={modalError}
                >
                    {activeModal === "reverse" && (
                        <Form.Control
                            as="textarea"
                            placeholder="Reason for reversal *"
                            value={reversalReason}
                            onChange={e => { setReversalReason(e.target.value); setModalError(""); }}
                            isInvalid={!!modalError && !reversalReason.trim()}
                            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleEntryAction("reverse"); } }}
                        />
                    )}
                </ActionConfirmModal>
            )}

            {/* ── Signatory modal (approve / reject / overrides) ────────── */}
            {isSignatoryModal && (
                <ActionConfirmModal
                    show
                    onHide={closeModal}
                    actionName={activeSignCfg.actionName}
                    variant={activeSignCfg.variant}
                    message={`${activeSignCfg.actionName} entry "${docNo}"?`}
                    onConfirm={() => handleSignatoryAction(activeModal)}
                    submitting={loading.action}
                    error={modalError}
                >
                    <Form.Control
                        type="text"
                        placeholder={COMMENT_REQUIRED.has(activeModal) ? "Comment is required *" : "Write Comment (optional)"}
                        value={comment}
                        onChange={e => { setComment(e.target.value); setModalError(""); }}
                        isInvalid={!!modalError && COMMENT_REQUIRED.has(activeModal) && !comment.trim()}
                        onKeyDown={e => { if (e.key === "Enter") handleSignatoryAction(activeModal); }}
                    />
                    {COMMENT_REQUIRED.has(activeModal) && (
                        <Form.Control.Feedback type="invalid">
                            A comment is required to {activeModal === "reject" ? "reject" : "override reject"} this entry.
                        </Form.Control.Feedback>
                    )}
                </ActionConfirmModal>
            )}

            {/* ── Delete line confirm modal ──────────────────────────────── */}
            {isDeleteModal && lineToDelete && (
                <ActionConfirmModal
                    show
                    onHide={() => { closeModal(); setLineToDelete(null); }}
                    icon="solar:trash-bin-minimalistic-broken"
                    actionName="Delete Line"
                    variant="danger"
                    message={`Delete line #${lineToDelete.line_no} (${lineToDelete.account_name})? This cannot be undone.`}
                    onConfirm={handleDeleteLine}
                    submitting={lineOp.deleting === lineToDelete?.id}
                />
            )}
        </>
    );
};

export default JournalDetailsTab;