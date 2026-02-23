'use client'

import { usePagePermissions } from "@/hooks/usePermissions";
import { signatoryLayerApi } from "@/utils/erpSignatoryApi";
import { useEffect, useMemo, useState } from "react";
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import LoadingComponent from "@/components/LoadingComponent";
import TableView from "@/components/TableView";
import {
    Alert, Badge, Button, Card, CardBody, CardHeader,
    Col, Form, InputGroup, Pagination, Row,
} from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import UniversalSearchableDropdown from "@/components/UniversalSearchableDropdown";
import HistoryViewModal from "@/components/modals/HistoryViewModal";
import RecordHistoryModal from "@/components/modals/RecordHistoryModal";

const EMPTY_MESSAGE = { show: false, text: "", variant: "success" };

const LAYER_COLUMNS = [
    {
        key: "name",
        label: "Name"
    },
    {
        key: "layer_number",
        label: "Layer",
        render: val => <Badge bg="primary" className="fs-6">
            Layer {val}
        </Badge>
    },
    {
        key: "signatories_count",
        label: "Signatories",
        render: val => 
            <Badge bg="success" className="fs-6">
                {val}
            </Badge>
    },
]

const SignatoryLayersPage = ()=>{

    const {
        loading: permissionsLoading,
        hasPermission,
        isSuperUser,
    } = usePagePermissions(
        "erp-signatory-layers",
        ["view", "create", "update", "delete", "audit_view"],
    );

    const uiPermissions = useMemo(() => ({
        canView:      hasPermission("view"),
        canCreate:    hasPermission("create"),
        canUpdate:    hasPermission("update"),
        canDelete:    hasPermission("delete"),
        canAuditView: hasPermission("audit_view"),
        superUser: isSuperUser,
    }), [hasPermission, isSuperUser]);

    // Data State
    const [engines,         setEngines]         = useState([]);
    const [companies,       setCompanies]       = useState([]);
    const [selectedCompany, setSelectedCompany] = useState();
    const [selectedEngine,  setSelectedEngine]  = useState();
    const [layers,          setLayers]          = useState([]);
    const [selectedLayer,   setSelectedLayer]   = useState();

    // UI State
    const [message,     setMessage]     = useState(EMPTY_MESSAGE);
    const [loading,     setLoading]     = useState(false);
    const [submitting,  setSubmitting]  = useState(false);

    // Modal State
    const [showModal,               setShowModal]               = useState(false);
    const [modalMode,               setModalMode]               = useState("create"); // or "edit"
    const [showDeleteModal,         setShowDeleteModal]         = useState(false);
    const [showHistoryModal,        setShowHistoryModal]        = useState(false);
    const [showRecordHistoryModal,  setShowRecordHistoryModal]  = useState(false);


    // Helper Functions
    const showAlart = (message, variant)=>{
        setMessage({show: true, text: message, variant});
        setTimeout(() => setMessage(EMPTY_MESSAGE), 4000);
    }

    const engineOptions   = useMemo(()=>(engines.map(eng => ({value: eng.id, label: eng.name}))), [engines]);
    const companiesOption = useMemo(()=>(companies.map(comp => ({value: comp.id, label: comp.company_name}))), [companies]);
    
    // Call API Functions
    const fetchCompanies = async ()=>{
        try{
            setLoading(true);
            const respo = await signatoryLayerApi.getUtils();
            
            if(respo && Array.isArray(respo.companies)) setCompanies(respo.companies);
            else throw Error();

        } catch(error){
            showAlart(`Failed to load Comapnies. ${error.message}`, 'danger');
        } finally{
            setLoading(false);
        }
    }

    const fetchHistory = async (id = null) => (signatoryLayerApi.getHistory(id));

    const fetchEmployees = async (company_id)=>{
        try{
            setLoading(true);
            const respo = await signatoryLayerApi.getUtils(company_id);

            if(respo && Array.isArray(respo.employees)) setEngines(respo.engine);
            else throw Error();

        } catch(error){
            showAlart(`Failed to load Engines. ${error.message}`, 'danger');
        } finally{
            setLoading(false);
        }
    }
    
    const fetchEngine = async (company_id)=>{
        try{
            setLoading(true);
            const respo = await signatoryLayerApi.getUtils(company_id);

            if(respo && Array.isArray(respo.engine)) setEngines(respo.engine);
            else throw Error();

        } catch(error){
            showAlart(`Failed to load Engines. ${error.message}`, 'danger');
        } finally{
            setLoading(false);
        }
    }

    // ── Action definitions ────────────────────────────────────────────────────
    const tableActions = useMemo(() => [
        {
            key:     "view",
            label:   "View",
            icon:    "solar:eye-broken",
            variant: "soft-info",
            visible: uiPermissions.canView,
            onClick: (record) => {  },
        },
        {
            key:     "edit",
            label:   "Edit",
            icon:    "solar:pen-2-broken",
            variant: "soft-primary",
            visible: uiPermissions.canUpdate,
            onClick: (record) => {  },
        },
        {
            key:     "delete",
            label:   "Delete",
            icon:    "solar:trash-bin-minimalistic-2-broken",
            variant: "soft-danger",
            visible: uiPermissions.canDelete,
            onClick: (record) => { fetchRecordDetails(record.id); setShowDeleteModal(true); },
        },
        {
            key:     "audit",
            label:   "Audit History",
            icon:    "solar:history-broken",
            variant: "soft-secondary",
            visible: uiPermissions.canAuditView,
            onClick: (record) => {setSelectedLayer(record); setShowRecordHistoryModal(true);},
        },
    ].filter((a) => a.visible), [uiPermissions]);
    
    // Event Handlers
    const handleCompanySelection = async (company_id) =>{
        const selectedVal = companies.find(comp => String(comp.id) === String(company_id));
        if( !selectedVal ){
            setSelectedCompany(undefined);
            return;
        }

        setSelectedCompany(selectedVal);
        fetchEngine(company_id);
    }
    const handleEngineSelection = async (id) => {

        const selectedVal = engines.find(eng => String(eng.id) === String(id));

        if(!selectedVal) {
            setSelectedEngine(undefined); 
            setLayers([]);
            return;
        }
        setSelectedEngine(selectedVal);

        try{
            setLoading(true);
            const respo = await signatoryLayerApi.getLayers(id);
            if( respo && Array.isArray(respo) )setLayers(respo);
        } catch(error){
            showAlart(`Failed to load Utils. ${error.message}`, 'danger');
        } finally{
            setLoading(false);
        }
    }

    // Use Effects
    useEffect(()=>{console.log("UseEffect Called"); fetchCompanies()}, []);

    /**
     * View
     */

    if (permissionsLoading) {
        return (
            <LoadingComponent
                pageTitle="Signatory Layer"
                pageSubName="Signatory Layer"
                message="Checking permissions…"
            />
        );
    }

    return (
        <PageAccessGuard featureName="erp-signatory-layers" requiredAction="view">
            <>
                <PageTitle subName="Signatory" title="Signatory Layer" />

                {/* Flash message */}
                {message.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert
                                variant={message.variant}
                                dismissible
                                onClose={()=>setMessage(EMPTY_MESSAGE)}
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

                                    {/* Search */}
                                    {/* <Col md={2}>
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
                                    </Col> */}

                                    <Col md={3}>
                                        <UniversalSearchableDropdown
                                            options={companiesOption}
                                            value={selectedCompany || ""}
                                            onChange={e => handleCompanySelection(e.target.value)}
                                            placeholder="Select Company"
                                            showIcon={false}
                                        />
                                    </Col>

                                    <Col md={3}>
                                        <UniversalSearchableDropdown
                                            options={engineOptions}
                                            value={selectedEngine?.id || ""}
                                            onChange={e => handleEngineSelection(e.target.value)}
                                            placeholder={selectedCompany? "Select Engine" : "Select Company First"}
                                            disabled={ !selectedCompany }
                                            showIcon={false}
                                        />
                                    </Col>

                                    {/* <Col md={2}>
                                        <Form.Select
                                            value={contentFilter || ""}
                                            onChange={(e) => setContentFilter(e.target.value)}
                                        >
                                            <option value="">All Content</option>
                                            {contents.map(type => (
                                                <option key={type.id} value={type.id}>
                                                    {type.model_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col> */}
                                    {/* <Col md={3}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!search && !companyFilter && !contentFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    </Col> */}


                                    {/* Buttons */}
                                    <Col xs="auto" className="ms-auto">
                                        <div className="d-flex gap-2">
                                            {uiPermissions.canCreate && (
                                                <Button
                                                    variant="primary"
                                                    // size="sm"
                                                    onClick={() => {  }}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1 fs-16" />
                                                    Create Engine
                                                </Button>
                                            )}
                                            {uiPermissions.canAuditView && (
                                                <Button
                                                    variant="secondary"
                                                    onClick={() => setShowHistoryModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:history-broken" className="me-1 fs-16" />
                                                    Audit History
                                                </Button>
                                            )}
                                        </div>
                                    </Col>
                                </Row>
                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Signatory layers define the approval workflow for salary advance requests.
                                    Layer 1 approves first, followed by Layer 2, and so on.
                                </Alert>
                            </CardHeader>

                            {/* ── Table ─────────────────────────────────────── */}
                            <CardBody className="p-0">
                                <TableView
                                    data={layers}
                                    columns={LAYER_COLUMNS}
                                    actions={tableActions}
                                    loading={loading}
                                    emptyText={
                                        selectedEngine
                                            ? `No records match "${selectedEngine.name}".`
                                            : `No engine records found. Select an "Engine" to load record`
                                    }
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Modal View for -> Create, Edit, View */}
                {/* <SignatoryEngineModal 
                    show={showModal} 
                    mode={modalMode} 
                    record={selectedEngine} 
                    companies={companies} 
                    contents={contents} 
                    onHide={() => { setShowModal(false); setSelectedEngine(null); setModalMode("create"); }} 
                    onSave={handleSave} 
                    submitting={submitting}
                /> */}

                {/* Delete Confirmation Modal */}
                {/* <DeleteConfirmModal
                    show={showDeleteModal}
                    onHide={() => { setShowDeleteModal(false); setSelectedEngine(null); }}
                    onConfirm={handleDelete}
                    title="Delete Signatory Engine"
                    message="Are you sure you want to delete this signatory engine?"
                    itemName={selectedEngine ? (selectedEngine.name || selectedEngine.engine_name) : ''}
                    submitting={submitting}
                /> */}

                {/* History View Modal*/}
                <HistoryViewModal
                    show={showHistoryModal}
                    fetchData = {() => fetchHistory()}
                    onHide={() => setShowHistoryModal(false)}
                />
    
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    fetchData = {() => fetchHistory(selectedLayer.id)}
                    onHide={() => {
                        setShowRecordHistoryModal(false);
                        setSelectedLayer(null);
                    }}
                    modelName="Signatory Layers Configuration"
                />
            </>
        </PageAccessGuard>
    )
}

export default SignatoryLayersPage;