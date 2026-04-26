"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { usePagePermissions } from "@/hooks/usePermissions";
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import LoadingComponent from "@/components/LoadingComponent";
import TableView from "@/components/TableView";
import { signatoryEngineApi } from '../../../../utils/erpSignatoryApi';
import {
    Alert, Button, Card, CardBody, CardHeader,
    Col, Form, InputGroup, Pagination, Row,
} from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import HistoryViewModal from '../../../../components/modals/HistoryViewModal';
import RecordHistoryModal from '../../../../components/modals/RecordHistoryModal';
import SignatoryEngineModal from "./components/SignatoryEngineModal";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";

const EMPTY_MESSAGE = { show: false, text: "", variant: "success" };

// ─────────────────────────────────────────────────────────────────────────────
// Column definitions
// Each column can optionally define render(value, record) => ReactNode.
// If render is omitted, the table falls back to plain text.
// ─────────────────────────────────────────────────────────────────────────────
const ENGINE_COLUMNS = [
    {
        key:    "name",
        label:  "Name"
    },
    {
        key:   "task_type",
        label: "Task Type",
        render: (value) => (
            <span className="text-dark fw-medium">{value ?? "—"}</span>
        ),
    },
    {
        key:   "company_name",
        label: "Company",
        //width: 180,
        render: (value) => (
            <span className="text-muted">{value ?? "All Companies"}</span>
        ),
    }
];

// ─────────────────────────────────────────────────────────────────────────────
// SignatoryEngine
// ─────────────────────────────────────────────────────────────────────────────
const SignatoryEngine = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // ── Permissions ───────────────────────────────────────────────────────────
    const {
        loading: permissionsLoading,
        hasPermission,
        isSuperUser,
    } = usePagePermissions(
        "erp-signatory-engine",
        ["view", "create", "update", "delete", "audit-view", "audit-view-model"],
    );

    const uiPermissions = useMemo(() => ({
        canView:      hasPermission("view"),
        canCreate:    hasPermission("create"),
        canUpdate:    hasPermission("update"),
        canDelete:    hasPermission("delete"),
        canAuditView: hasPermission("audit-view"),
        canAuditViewModel: hasPermission("audit-view-model"),
        superUser: isSuperUser,
    }), [hasPermission, isSuperUser]);

    // ── Data state ────────────────────────────────────────────────────────────
    const [engineRecords,  setEngineRecords]  = useState([]);
    const [selectedEngine, setSelectedEngine] = useState();
    const [companies,      setCompanies]      = useState([]);
    const [contents,       setContents]       = useState([]);
    const [dataLoading,    setDataLoading]    = useState(false);
    const [companyFilter,  setCompanyFilter]  = useState();
    const [contentFilter,  setContentFilter]  = useState();

    // ── UI state ──────────────────────────────────────────────────────────────
    const [message,                 setMessage]                 = useState(EMPTY_MESSAGE);
    const [search,                  setSearch]                  = useState("");
    const [submitting,              setSubmitting]              = useState(false);
    const [showModal,               setShowModal]               = useState(false);
    const [modalMode,               setModalMode]               = useState("create"); // or "edit"
    const [showDeleteModal,         setShowDeleteModal]         = useState(false);
    const [showHistoryModal,        setShowHistoryModal]        = useState(false);
    const [showRecordHistoryModal,  setShowRecordHistoryModal]  = useState(false);

    // ── Flash message ─────────────────────────────────────────────────────────
    const showMessage = useCallback((text, variant = "success") => {
        setMessage({ show: true, text, variant });
        const id = setTimeout(() => setMessage(EMPTY_MESSAGE), 4000);
        return () => clearTimeout(id);
    }, []);

    const dismissMessage = useCallback(() => setMessage(EMPTY_MESSAGE), []);

    // ── Fetch on mount ────────────────────────────────────────────────────────
    const fetchUtils = async () => {
        setDataLoading(true);

        try {
            const [utilsRes] = await Promise.allSettled([
                signatoryEngineApi.getUtils(),
            ]);

            if (utilsRes.value && Array.isArray(utilsRes.value.companies)) {
                const fetchedCompanies = utilsRes.value.companies;
                setCompanies(fetchedCompanies);

                // Auto-select logic
                const companyIdFromUrl = searchParams.get('company');
                let targetCompanyId = companyIdFromUrl;

                // If no company in URL, pick first one
                if (!targetCompanyId && fetchedCompanies.length > 0) {
                    targetCompanyId = fetchedCompanies[0].id.toString();
                }

                if (targetCompanyId) {
                    // Check if selected company exists in list
                    const exists = fetchedCompanies.some(c => String(c.id) === String(targetCompanyId));
                    if (exists) {
                        setCompanyFilter(targetCompanyId);
                        fetchDatas(targetCompanyId);
                        
                        // Sync URL if it was auto-selected (not from URL originally)
                        if (!companyIdFromUrl) {
                            const params = new URLSearchParams(searchParams.toString());
                            params.set('company', targetCompanyId);
                            router.replace(`${pathname}?${params.toString()}`);
                        }
                    }
                }
            }
            if (utilsRes.value && Array.isArray(utilsRes.value.contents))  setContents(utilsRes.value.contents);

        }catch (error) {
            showMessage(`Failed to load records. ${error.message}`, 'danger');
        } finally {
            setDataLoading(false);
        }
    }

    const fetchDatas = async (companyId) => {
        setDataLoading(true);

        try {
            const [recordsRes] = await Promise.allSettled([
                signatoryEngineApi.getData(companyId),
            ]);

            setEngineRecords(Array.isArray(recordsRes.value) ? recordsRes.value : []);

        }catch (error) {
            showMessage(`Failed to load records. ${error.message}`, 'danger');
        } finally {
            setDataLoading(false);
        }
    };

    const fetchRecordDetails = async (id, companyId = null) => {
        try { 
            setDataLoading(true);
            // Use provided companyId, or fallback to current filter
            const targetCompanyId = companyId || companyFilter;
            const response = await signatoryEngineApi.getData(targetCompanyId, id);
            setSelectedEngine(response);
        } catch (error) {
            showMessage(`Failed to fetch record details. ${error.message}`, 'danger');
        } finally {
            setDataLoading(false);
        }
    };

    useEffect(() => {
        fetchUtils();
    }, []);

    const fetchHistory = async (id = null)=>{
        return signatoryEngineApi.getHistory(id);
    }

    // ____Handle Events_______________________________________________________

    const handleSave = async (formData) => {
        if(!formData) return;
        setSubmitting(true);
        try {
            if(modalMode === "create"){ 
                await signatoryEngineApi.create(formData);
                showMessage("Signatory Engine saved successfully", "success");
            } else if(modalMode === "edit" && selectedEngine) {
                await signatoryEngineApi.update(selectedEngine.id, formData);
                showMessage("Signatory Engine Updated successfully", "success");
            }
            setShowModal(false);
        } catch (error) {
            showMessage(`Failed to save signatory engine. ${error.message}`, 'danger');
        } finally {
            await fetchDatas(companyFilter);
            setSubmitting(false);
        }
    };

    const handleCompanySelection = (id) => {
        setCompanyFilter(id);
        fetchDatas(id);

        // Update URL
        const params = new URLSearchParams(searchParams.toString());
        if (id) params.set('company', id);
        else params.delete('company');
        router.replace(`${pathname}?${params.toString()}`);
    }

    const handleDelete = async () => {
        if(!selectedEngine) return;
        setSubmitting(true);
        try {
            await signatoryEngineApi.delete(selectedEngine.id);
            showMessage("Signatory Engine deleted successfully", "success");
            setShowDeleteModal(false);
            setSelectedEngine(null);
        } catch (error) {
            showMessage(`Failed to delete signatory engine. ${error.message}`, 'danger');
        } finally {
            await fetchDatas(companyFilter);
            setSubmitting(false);
        }
    }

    // ____Handle Modal View_______________________________________________________

    const handleShowRecordHistoryModal = async (engine = null) => {
        if(!uiPermissions.canAuditView){
            showMessage('You do not have permission to view history', 'warning');
            return;
        }
        await fetchRecordDetails(engine.id, engine.company);
        setShowRecordHistoryModal(true);
    }

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditViewModel){
            showMessage('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    // ── Filtering ─────────────────────────────────────────────────────────────
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        let filteredRecord = engineRecords;
        if (q) filteredRecord = filteredRecord.filter((r) =>
            Object.values(r).some((v) =>
                String(v ?? "").toLowerCase().includes(q)
            )
        );
        if(contentFilter) filteredRecord = filteredRecord.filter(r => r.task_content_type === contentFilter);
        if(companyFilter) filteredRecord = filteredRecord.filter(r => r.company === companyFilter);
        return filteredRecord;
    }, [engineRecords, search, companyFilter, contentFilter]);

    const clearFilters = ()=>{
        setSearch('');
        setContentFilter(undefined);
    }

    // ── Action definitions ────────────────────────────────────────────────────
    const tableActions = useMemo(() => [
        {
            key:     "view",
            label:   "View",
            icon:    "solar:eye-broken",
            variant: "soft-info",
            visible: uiPermissions.canView,
            onClick: (record) => { fetchRecordDetails(record.id, record.company); setModalMode("view"); setShowModal(true); },
        },
        {
            key:     "edit",
            label:   "Edit",
            icon:    "solar:pen-2-broken",
            variant: "soft-primary",
            visible: uiPermissions.canUpdate,
            onClick: (record) => { fetchRecordDetails(record.id, record.company); setModalMode("edit"); setShowModal(true); },
        },
        {
            key:     "delete",
            label:   "Delete",
            icon:    "solar:trash-bin-minimalistic-2-broken",
            variant: "soft-danger",
            visible: uiPermissions.canDelete,
            onClick: (record) => { fetchRecordDetails(record.id, record.company); setShowDeleteModal(true); },
        },
        {
            key:     "audit",
            label:   "Audit History",
            icon:    "solar:history-broken",
            variant: "soft-secondary",
            visible: uiPermissions.canAuditView,
            onClick: (record) => handleShowRecordHistoryModal(record),
        },
    ].filter((a) => a.visible), [uiPermissions]);

    // ── Permission loading ────────────────────────────────────────────────────
    if (permissionsLoading) {
        return (
            <LoadingComponent
                pageTitle="Signatory Engine"
                pageSubName="Signatory Engine"
                message="Checking permissions…"
            />
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="erp-signatory-engine" requiredAction="view">
            <>
                <PageTitle subName="Signatory" title="Signatory Engine" />

                {/* Flash message */}
                {message.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert
                                variant={message.variant}
                                dismissible
                                onClose={dismissMessage}
                                className="d-flex align-items-center gap-2"
                            >
                                <IconifyIcon
                                    icon={message.variant === "danger"
                                        ? "solar:danger-circle-broken"
                                        : "solar:check-circle-broken"}
                                    className="fs-18 flex-shrink-0"
                                />
                                {message.text}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>

                            {/* ── Toolbar ───────────────────────────────────── */}
                            <CardHeader className="border-bottom">
                                <Row className="align-items-center g-2">

                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter || ""}
                                            required
                                            onChange={(e)=>handleCompanySelection(e.target.value)}
                                        >
                                            <option value="">{"Select Company *"}</option>
                                            {companies.map(comp => (
                                                <option key={comp.id} value={comp.id}>
                                                    {comp.company_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={contentFilter || ""}
                                            onChange={(e) => setContentFilter(e.target.value)}
                                            disabled={!companyFilter}
                                        >
                                            <option value="">All Content</option>
                                            {contents.map(type => (
                                                <option key={type.id} value={type.id}>
                                                    {type.model_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    {/* Search */}
                                    <Col md={2}>
                                        <InputGroup size="sm">
                                            <InputGroup.Text className="bg-light border-end-0">
                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                className="border-start-0 bg-light"
                                                placeholder="Search records…"
                                                value={search}
                                                onChange={(e) => { setSearch(e.target.value)}}
                                                aria-label="Search engine records"
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!search && !contentFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    </Col>


                                    {/* Buttons */}
                                    <Col xs="auto" className="ms-auto">
                                        <div className="d-flex gap-2">
                                            {uiPermissions.create && (
                                                <Button
                                                    variant="primary"
                                                    // size="sm"
                                                    onClick={() => { setModalMode("create"); setShowModal(true); }}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1 fs-16" />
                                                    Create Engine
                                                </Button>
                                            )}
                                            {uiPermissions.canAuditViewModel && (
                                                <Button
                                                    variant="secondary"
                                                    onClick={handleShowHistoryModal}
                                                >
                                                    <IconifyIcon icon="solar:history-broken" className="me-1 fs-16" />
                                                    Audit History
                                                </Button>
                                            )}
                                        </div>
                                    </Col>
                                </Row>
                            </CardHeader>

                            {/* ── Table ─────────────────────────────────────── */}
                            <CardBody className="p-0">
                                <TableView
                                    data={filtered}
                                    columns={ENGINE_COLUMNS}
                                    actions={tableActions}
                                    loading={dataLoading}
                                    emptyText={
                                        !companyFilter ?
                                            `Select Comapny to load Data` :
                                        search
                                            ? `No records match "${search}".`
                                            : `No engine records found. Click "Create Engine" to add one.`
                                    }
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Modal View for -> Create, Edit, View */}
                <SignatoryEngineModal 
                    show={showModal} 
                    mode={modalMode} 
                    record={selectedEngine} 
                    companies={companies} 
                    contents={contents} 
                    onHide={() => { setShowModal(false); setSelectedEngine(null); setModalMode("create"); }} 
                    onSave={handleSave} 
                    submitting={submitting}
                />

                {/* Delete Confirmation Modal */}
                <DeleteConfirmModal
                    show={showDeleteModal}
                    onHide={() => { setShowDeleteModal(false); setSelectedEngine(null); }}
                    onConfirm={handleDelete}
                    title="Delete Signatory Engine"
                    message="Are you sure you want to delete this signatory engine?"
                    itemName={selectedEngine ? (selectedEngine.name || selectedEngine.engine_name) : ''}
                    submitting={submitting}
                />

                {/* History View Modal*/}
                <HistoryViewModal
                    show={showHistoryModal}
                    fetchData = {() => fetchHistory()}
                    onHide={() => setShowHistoryModal(false)}
                />
    
                <RecordHistoryModal
                    key={selectedEngine?.id}
                    show={showRecordHistoryModal}
                    fetchData = {() => fetchHistory(selectedEngine?.id)}
                    onHide={() => {
                        setShowRecordHistoryModal(false);
                        setSelectedEngine(null);
                    }}
                    modelName="Signatory Engine Configuration"
                />
            </>
        </PageAccessGuard>
    );
};

export default SignatoryEngine;