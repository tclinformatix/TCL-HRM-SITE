"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Row, Col, Card, CardBody, CardHeader, Badge, Button, Table, Form, InputGroup, Spinner } from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { erpStore } from '@/store/erpStore';
import { accountingApi } from '@/store/modules/erp/accountingEndpoints';
import LoadingComponent from "@/components/LoadingComponent";
import { fmt, toOpt } from "../../../voucher-management/utils/helper";
import SignatoryCard from "./SignatoryCard";
import EntryInfoSection from "./EntryInfoSection";
import LineRow from "./LineRow";
import ActionConfirmModal from "@/components/modals/ActionConfirmModal";

// ─── Module-level config ──────────────────────────────────────────────────────

const EMPTY_LINE = { account: "", cost_center: "", description: "", debit: "0.00", credit: "0.00" };

const COMMENT_REQUIRED = new Set(["reject", "overrideReject"]);

const ENTRY_ACTIONS = {
    submit:   { icon: "solar:check-circle-broken",       actionName: "Submit",   variant: "success", label: "posted"      },
    resubmit: { icon: "solar:restart-circle-broken",     actionName: "Resubmit", variant: "primary", label: "resubmitted" },
    reverse:  { icon: "solar:arrow-to-down-left-broken", actionName: "Reverse",  variant: "info",    label: "reversed"    },
};

const TABLE_COLS = [
    //["#","center"], 
    ["Account","start"], ["Cost Center","start"], ["Description","start"],
    ["Debit","end"], ["Credit","end"],   ["Actions","center"],
];

// ─── Component ────────────────────────────────────────────────────────────────

const JournalDetailsTab = ({ uiPermissions, entryId, compId = null, onBack, showAlert }) => {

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

    // ── Loading ────────────────────────────────────────────────────────────
    const [loading, setLoading] = useState({ entry: false, utils: false, action: false, adding: false, export: false });
    const [lineOp,  setLineOp]  = useState({ saving: null, deleting: null });

    // ── Modal state ────────────────────────────────────────────────────────
    const [activeModal,    setActiveModal]    = useState(null);
    const [lineToDelete,   setLineToDelete]   = useState(null);
    const [modalError,     setModalError]     = useState("");
    const [reversalReason, setReversalReason] = useState("");

    // ── Helpers ────────────────────────────────────────────────────────────
    const setLoad    = (key, val) => setLoading(p => ({ ...p, [key]: val }));
    const closeModal = () => { setActiveModal(null); setModalError(""); };

    const refreshLines = useCallback(async () => {
        const data = await erpStore.dispatch(
            accountingApi.endpoints.getJournalLines.initiate(entryId),
        ).unwrap();
        if (data?.journal_lines) setEntry(prev => ({ ...prev, lines: data.journal_lines }));
    }, [entryId]);

    // ── Fetchers ───────────────────────────────────────────────────────────

    const loadEntry = useCallback(async () => {
        setLoad("entry", true);
        try {
            const [data, resubRes] = await Promise.all([
                erpStore.dispatch(accountingApi.endpoints.getJournalEntry.initiate(entryId)).unwrap(),
                erpStore.dispatch(accountingApi.endpoints.canResubmitJournalEntry.initiate(entryId)).unwrap(),
            ]);
            setEntry(data);
            if (resubRes) setResubmitable(resubRes.can_resubmit);
        } catch (err) {
            showAlert(err.message || "Failed to load entry", "danger");
        } finally {
            setLoad("entry", false);
        }
    }, [entryId, showAlert]);

    const loadUtils = useCallback(async () => {
        if (!compId) return;
        setLoad("utils", true);
        try {
            const data = await erpStore.dispatch(
                accountingApi.endpoints.getJournalLineUtils.initiate(compId),
            ).unwrap();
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
            await erpStore.dispatch(
                accountingApi.endpoints.createJournalLine.initiate({
                    entry_id: entryId,
                    account_id: newLine.account,
                    cost_center_id: newLine.cost_center,
                    description: newLine.description || "",
                    debit: newLine.debit,
                    credit: newLine.credit,
                }),
            ).unwrap();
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
            await erpStore.dispatch(
                accountingApi.endpoints.updateJournalLine.initiate({
                    id: line.id,
                    body: {
                        account_id: d.account,
                        cost_center_id: d.cost_center,
                        description: d.description || "",
                        debit: d.debit,
                        credit: d.credit,
                    },
                }),
            ).unwrap();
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
            await erpStore.dispatch(
                accountingApi.endpoints.deleteJournalLine.initiate(lineToDelete.id),
            ).unwrap();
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
            submit:   () => erpStore.dispatch(accountingApi.endpoints.submitJournalEntry.initiate(entry.id)).unwrap(),
            resubmit: () => erpStore.dispatch(accountingApi.endpoints.resubmitJournalEntry.initiate(entry.id)).unwrap(),
            reverse:  () => erpStore.dispatch(
                accountingApi.endpoints.reverseJournalEntry.initiate({
                    id: entry.id,
                    body: { reversal_date: new Date().toLocaleDateString("en-CA"), reason: reversalReason },
                }),
            ).unwrap(),
        };

        setLoad("action", true);
        try {
            await apiMap[action]();
            showAlert(`Voucher entry ${ENTRY_ACTIONS[action].label} successfully`);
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
        if (!entry?.id) return;
        try {
            setLoad("export", true);
            const blob = await erpStore.dispatch(
                accountingApi.endpoints.getJournalEntryExport.initiate(entry.id),
            ).unwrap();
            const url  = window.URL.createObjectURL(blob);
            window.open(url, "_blank");
            showAlert("Voucher report opened in a new tab", "success");
        } catch (error) {
            showAlert(error?.message || "Failed to export voucher", "danger");
        } finally {
            setLoad("export", false);
        }
    };

    // ── Derived values ─────────────────────────────────────────────────────

    const filteredLines = useMemo(() => {
        const lines = Array.isArray(entry?.lines) ? entry.lines : [];
        const q = lineSearch.toLowerCase().trim();
        if (!q) return lines;
        return lines.filter(l =>
            l.account_name?.toLowerCase().includes(q) ||
            l.cost_center_name?.toLowerCase().includes(q) ||
            l.description?.toLowerCase().includes(q)
        );
    }, [entry?.lines, lineSearch]);

    const totals = useMemo(() => {
        const base = (Array.isArray(entry?.lines) ? entry.lines : []).reduce((acc, l) => {
            const live = editingLineId === l.id && editingData;
            return {
                debit:  acc.debit  + parseFloat(live ? editingData.debit  || 0 : l.debit  || 0),
                credit: acc.credit + parseFloat(live ? editingData.credit || 0 : l.credit || 0),
            };
        }, { debit: 0, credit: 0 });
        return { debit: base.debit + parseFloat(newLine.debit || 0), credit: base.credit + parseFloat(newLine.credit || 0) };
    }, [entry?.lines, editingLineId, editingData, newLine]);

    const isBalanced   = totals.debit.toFixed(2) === totals.credit.toFixed(2);
    const isDraft      = entry?.status === "DRAFT";
    const isEntryModal = activeModal && activeModal in ENTRY_ACTIONS;
    const isDeleteModal = activeModal === "deleteLine";

    // ── Guards ─────────────────────────────────────────────────────────────

    if (loading.entry || loading.utils)
        return <LoadingComponent subName="Accounting" title="Voucher Details" message="Loading entry details…" />;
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

                    {/* ── Voucher Information ──────────────────────────────── */}
                    <Col xs={12}>
                        <EntryInfoSection
                            onEditingChange={setEditingEntry}
                            entry={entry}
                            uiPermissions={uiPermissions}
                            onSaved={loadEntry}
                            showAlert={showAlert}
                        />
                    </Col>

                    {/* ── Voucher Lines ──────────────────────────────────── */}
                    <Col xs={12}>
                        <Card className="border">
                            <CardHeader className="py-2 border-bottom">
                                <div className="d-flex align-items-center justify-content-between gap-2">
                                    <span className="fw-medium d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:list-broken" className="fs-16 text-primary" />
                                        Voucher Lines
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
                                                <td colSpan={3} className="text-end pe-3 text-muted small">Totals</td>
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
                        {entry.signatory_details?.["1"] && <h4 className="fw-bold px-1">Voucher Posting Signatory Layer</h4>}
                        <div className="d-flex flex-column align-items-end gap-1 ms-auto">
                            <div className="d-flex gap-2">
                                {uiPermissions.canExport && (
                                    <Button variant="info" onClick={handleExport} disabled={!entry || loading.export}>
                                        {loading.export
                                            ? <span><Spinner size="sm" /> Exporting</span>
                                            : <span><IconifyIcon icon="solar:download-broken" /> Export</span>}
                                    </Button>
                                )}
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
                            </div>
                        </div>
                    </Col>

                    {/* ── Signatories ────────────────────────────────────── */}
                    {entry.signatory_details?.["1"] && (
                        <Col xs={12}>
                            <SignatoryCard
                                signatory_details={entry.signatory_details ?? {}}
                                entryId={entryId}
                                uiPermissions={uiPermissions}
                                onActionSuccess={loadEntry}
                            />
                        </Col>
                    )}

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
                        activeModal === "submit"   ? `Post voucher "${docNo}" to the approval workflow?`              :
                        activeModal === "resubmit" ? `Resubmit voucher "${docNo}" for re-approval?`                   :
                                                     `Reverse voucher "${docNo}"? This will create a counter entry.`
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

            {/* ── Delete line confirm modal ──────────────────────────────── */}
            {isDeleteModal && lineToDelete && (
                <ActionConfirmModal
                    show
                    onHide={() => { closeModal(); setLineToDelete(null); }}
                    icon="solar:trash-bin-minimalistic-broken"
                    actionName="Delete Line"
                    variant="danger"
                    message={`Delete Code #${lineToDelete.account_code} (${lineToDelete.account_name})? This cannot be undone.`}
                    onConfirm={handleDeleteLine}
                    submitting={lineOp.deleting === lineToDelete?.id}
                />
            )}
        </>
    );
};

export default JournalDetailsTab;