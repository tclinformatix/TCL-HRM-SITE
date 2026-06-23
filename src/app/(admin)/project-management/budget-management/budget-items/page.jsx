'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert, Badge, Card, CardBody, CardHeader, Col, Collapse, Form, InputGroup, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import useUrlFilter    from '@/hooks/useUrlFilter';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import IconifyIcon          from '@/components/wrappers/IconifyIcon';
import PageTitle            from '@/components/PageTitle';
import PageAccessGuard      from '@/components/PageAccessGuard';
import LoadingComponent     from '@/components/LoadingComponent';
import PaginationBar        from '@/components/PaginationBar';
import RecordHistoryModal   from '@/components/modals/RecordHistoryModal';
import HistoryViewModal     from '@/components/modals/HistoryViewModal';
import ModelHistoryButton   from '@/components/ModelHistoryButton';
import DeleteConfirmModal   from '@/components/modals/DeleteConfirmModal';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { boqBudgetingApi, boqBudgetingLineApi } from '../utils/budgetApi';
import { formatNumber } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import BudgetItemsTable      from './[budgetHeaderId]/components/BudgetItemsTable';
import SignatoryCard from '@/components/signatory/SignatoryCard';
import BudgetItemAllModal    from './components/BudgetItemAllModal';

const formatQuantity = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const formatCost = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

// ─────────────────────────────────────────────────────────────────────────────
const BudgetItemsAllPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl    = useUrlFilter();

    // ── URL-driven filter params ───────────────────────────────────────────────
    const urlCompany        = searchParams.get('company')         || '';
    const urlProject        = searchParams.get('project')         || '';
    const urlBoqHeader      = searchParams.get('boq_header')      || '';
    const urlBoqItem        = searchParams.get('boq_item')        || '';
    const urlBudgetHeader   = searchParams.get('budget_header')   || '';
    const urlVersion        = searchParams.get('version')         || '';
    const urlSearch         = searchParams.get('search')          || '';
    const page     = useMemo(() => toPositiveInt(searchParams.get('page'),      1),                [searchParams]);
    const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE),[searchParams]);

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permLoading, hasPermission, isSuperUser } =
        usePagePermissions('budget-items', [
            'view', 'create', 'update', 'delete',
            'audit-view', 'audit-view-model',
            'approve', 'reject', 'override',
            'submit', 'resubmit',
        ]);

    const uiPermissions = useMemo(() => ({
        canCreate:         hasPermission('create'),
        canUpdate:         hasPermission('update'),
        canDelete:         hasPermission('delete'),
        canAuditView:      hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        canApprove:        hasPermission('approve'),
        canReject:         hasPermission('reject'),
        canOverride:       hasPermission('override'),
        canSubmit:         hasPermission('submit'),
        canResubmit:       hasPermission('resubmit'),
    }), [hasPermission, isSuperUser]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Alert ─────────────────────────────────────────────────────────────────
    const showAlert = useCallback((message, type) => {
        showToast(message, type);
    }, []);

    // ── Filter state (local mirror for dependent dropdowns) ───────────────────
    const [selectedCompanyId,      setSelectedCompanyId]      = useState(urlCompany);
    const [selectedProjectCode,    setSelectedProjectCode]    = useState(urlProject);
    const [selectedBoqHeaderPk,    setSelectedBoqHeaderPk]   = useState(urlBoqHeader);
    const [selectedBoqItemPk,      setSelectedBoqItemPk]     = useState(urlBoqItem);
    const [selectedBudgetHeaderId, setSelectedBudgetHeaderId]= useState(urlBudgetHeader);
    const [selectedVersionId,      setSelectedVersionId]     = useState(urlVersion);
    const [searchText,             setSearchText]            = useState(urlSearch);

    // ── Utils / filter lists ──────────────────────────────────────────────────
    const [companies,        setCompanies]        = useState([]);
    const [projects,         setProjects]         = useState([]);
    const [filterBoqHeaders, setFilterBoqHeaders] = useState([]);
    const [filterBoqItems,   setFilterBoqItems]   = useState([]);
    const [filterBudgetHeaders, setFilterBudgetHeaders] = useState([]);
    const [filterVersions,   setFilterVersions]   = useState([]);
    const [utilsLoading,     setUtilsLoading]     = useState(false);

    // ── Item utils (for modal) ────────────────────────────────────────────────
    const [itemTypes,      setItemTypes]      = useState({});
    const [itemCategories, setItemCategories] = useState([]);
    const [units,          setUnits]          = useState([]);

    // ── Budget header data (for signatory) ────────────────────────────────────
    const [budgetHeaderData,    setBudgetHeaderData]    = useState(null);
    const [budgetHeaderLoading, setBudgetHeaderLoading] = useState(false);

    // ── Table data ────────────────────────────────────────────────────────────
    const [sections,      setSections]      = useState({});
    const [grandTotal,    setGrandTotal]    = useState(null);
    const [pageTotal,     setPageTotal]     = useState(null);
    const [labelMap,      setLabelMap]      = useState({});
    const [pagination,    setPagination]    = useState(EMPTY_PAGINATION);
    const [tableLoading,  setTableLoading]  = useState(false);

    // ── Collapsible sections ──────────────────────────────────────────────────
    const [collapsedSections, setCollapsedSections] = useState(new Set());
    const toggleSection = (key) => {
        setCollapsedSections(prev => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key); else next.add(key);
            return next;
        });
    };

    // ── Search refs ───────────────────────────────────────────────────────────
    const searchTimerRef      = useRef(null);
    const activeBackendSearch = useRef('');
    const allItemsRef         = useRef([]);

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected,       setSelected]       = useState(null);
    const [modalMode,      setModalMode]      = useState('create');
    const [modalError,     setModalError]     = useState('');
    const [submitting,     setSubmitting]     = useState(false);
    const [deleteError,    setDeleteError]    = useState('');
    const [deleting,       setDeleting]       = useState(false);
    const [itemLoading,    setItemLoading]    = useState(false);
    const [canUpdateCheck, setCanUpdateCheck] = useState(null);

    const itemModal     = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    // ── Tab title ─────────────────────────────────────────────────────────────
    const companyName = useMemo(
        () => companies.find(c => c.id === selectedCompanyId)?.company_name ?? '',
        [companies, selectedCompanyId]
    );
    useEffect(() => {
        document.title = companyName ? `Budget Items - ${companyName} - NEXORA` : 'Budget Items - NEXORA';
        return () => { document.title = 'NEXORA'; };
    }, [companyName]);

    // ── Step 1: Load companies on mount ───────────────────────────────────────
    useEffect(() => {
        (async () => {
            setUtilsLoading(true);
            try {
                const data = await boqBudgetingLineApi.getUtils({});
                const list = data.companies || [];
                setCompanies(list);
                
                // Auto-select logic
                const companyIdFromUrl = searchParams.get('company');
                let targetCompanyId = companyIdFromUrl;

                if (!targetCompanyId && list.length > 0) {
                    targetCompanyId = list[0].id.toString();
                }

                if (targetCompanyId) {
                    const exists = list.some(c => String(c.id) === String(targetCompanyId));
                    if (exists) {
                        setSelectedCompanyId(targetCompanyId);

                        // Sync URL
                        if (!companyIdFromUrl) {
                            patchUrl('company', targetCompanyId);
                        }
                    }
                }
            } catch (err) {
                showAlert(err.message || 'Failed to load companies.', 'danger');
            } finally {
                setUtilsLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Step 2: Load projects + item utils when company changes ───────────────
    useEffect(() => {
        if (!selectedCompanyId) return;
        let cancelled = false;
        (async () => {
            setUtilsLoading(true);
            try {
                const data = await boqBudgetingLineApi.getUtils({ companyId: selectedCompanyId });
                if (cancelled) return;
                setProjects(data.projects || []);
                setItemTypes(data.boq_item_types || {});
                setItemCategories(data.item_category || []);
                setUnits(data.units || []);
                setLabelMap(data.boq_item_types || {});
            } catch (err) {
                if (!cancelled) showAlert(err.message || 'Failed to load filter options.', 'danger');
            } finally {
                if (!cancelled) setUtilsLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Step 3: Load BOQ headers when project changes ─────────────────────────
    useEffect(() => {
        if (!selectedProjectCode || !selectedCompanyId) { setFilterBoqHeaders([]); return; }
        let cancelled = false;
        (async () => {
            try {
                const data = await boqBudgetingLineApi.getUtils({
                    companyId:   selectedCompanyId,
                    projectCode: selectedProjectCode,
                });
                if (!cancelled) setFilterBoqHeaders(data.boq_headers || []);
            } catch { /* silent */ }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId, selectedProjectCode]);

    // ── Step 4: Load BOQ items when BOQ header changes ────────────────────────
    useEffect(() => {
        if (!selectedBoqHeaderPk || !selectedCompanyId) { setFilterBoqItems([]); return; }
        let cancelled = false;
        (async () => {
            try {
                const data = await boqBudgetingLineApi.getUtils({
                    companyId:   selectedCompanyId,
                    projectCode: selectedProjectCode,
                    boqHeaderPk: selectedBoqHeaderPk,
                });
                if (!cancelled) setFilterBoqItems(data.boq_header_line_items || []);
            } catch { /* silent */ }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId, selectedProjectCode, selectedBoqHeaderPk]);

    // ── Step 5: Load budget headers when BOQ item changes ────────────────────
    useEffect(() => {
        if (!selectedBoqItemPk || !selectedCompanyId) { setFilterBudgetHeaders([]); return; }
        let cancelled = false;
        (async () => {
            try {
                const data = await boqBudgetingLineApi.getUtils({
                    companyId:           selectedCompanyId,
                    projectCode:         selectedProjectCode,
                    boqHeaderPk:         selectedBoqHeaderPk,
                    boqHeaderLineItemPk: selectedBoqItemPk,
                });
                if (!cancelled) setFilterBudgetHeaders(data.boq_budgeting_headers || []);
            } catch { /* silent */ }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId, selectedProjectCode, selectedBoqHeaderPk, selectedBoqItemPk]);

    // ── Step 6: Load versions + budget header data when budget header changes ─
    useEffect(() => {
        if (!selectedBudgetHeaderId || !selectedCompanyId) {
            setFilterVersions([]); setSelectedVersionId('');
            setBudgetHeaderData(null);
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const [utilsData, headerData] = await Promise.all([
                    boqBudgetingLineApi.getUtils({
                        companyId:            selectedCompanyId,
                        projectCode:          selectedProjectCode,
                        boqHeaderPk:          selectedBoqHeaderPk,
                        boqHeaderLineItemPk:  selectedBoqItemPk,
                        boqBudgetingHeaderPk: selectedBudgetHeaderId,
                    }),
                    boqBudgetingApi.getById(selectedBudgetHeaderId),
                ]);
                if (cancelled) return;
                const vers = utilsData.boq_budgeting_versions || [];
                setFilterVersions(vers);
                // Auto-select latest version
                if (vers.length > 0) {
                    const latest = vers.reduce((a, b) => b.version_no > a.version_no ? b : a, vers[0]);
                    setSelectedVersionId(String(latest.boq_budget_version_pk));
                } else {
                    setSelectedVersionId('');
                }
                setBudgetHeaderData(headerData);
            } catch { /* silent */ }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId, selectedProjectCode, selectedBoqHeaderPk, selectedBoqItemPk, selectedBudgetHeaderId]);

    // ── Fetch budget header data (for signatory refresh) ─────────────────────
    const fetchBudgetHeaderData = useCallback(async () => {
        if (!selectedBudgetHeaderId) return;
        setBudgetHeaderLoading(true);
        try {
            const data = await boqBudgetingApi.getById(selectedBudgetHeaderId);
            setBudgetHeaderData(data);
        } catch { /* silent */ } finally {
            setBudgetHeaderLoading(false);
        }
    }, [selectedBudgetHeaderId]);

    // ── Fetch items ───────────────────────────────────────────────────────────
    const fetchItems = useCallback(async (pg = 1, search = '', size = DEFAULT_PAGE_SIZE) => {
        if (!selectedCompanyId) return;
        setTableLoading(true);
        try {
            const data = await boqBudgetingLineApi.getAllCompany({
                companyId:            selectedCompanyId,
                projectCode:          selectedProjectCode     || undefined,
                boqHeaderPk:          selectedBoqHeaderPk     || undefined,
                boqHeaderLineItemPk:  selectedBoqItemPk       || undefined,
                boqBudgetingHeaderId: selectedBudgetHeaderId  || undefined,
                versionId:            selectedVersionId       || undefined,
                page:     pg,
                pageSize: size,
                search:   search || undefined,
            });

            const results     = data.results || {};
            const sectionData = {};
            for (const itemTypeObj of (results.item_types || [])) {
                const typeKey = Object.keys(itemTypeObj).find(k => k !== 'total_cost' && k !== 'total_quantity');
                if (!typeKey) continue;
                const categories = itemTypeObj[typeKey].map(catObj => {
                    const [catName, catData] = Object.entries(catObj)[0];
                    return { name: catName, data: catData.data || [], total_cost: catData.total_cost, total_quantity: catData.total_quantity };
                });
                sectionData[typeKey] = { categories, total_cost: itemTypeObj.total_cost, total_quantity: itemTypeObj.total_quantity };
            }

            setSections(sectionData);
            setGrandTotal(results.grand_total ? {
                ...results.grand_total,
                grand_total_before_vat_addition: results.grand_total_before_vat_addition || 0,
                grand_total_after_vat_addition: results.grand_total_after_vat_addition || 0,
            } : null);
            setPageTotal(results.page_total   || null);
            allItemsRef.current = Object.values(sectionData).flatMap(t => t.categories.flatMap(c => c.data));

            setPagination({
                currentPage:  data.current_page ?? 1,
                totalPage:    data.total_pages  ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count        ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch budget items.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [selectedCompanyId, selectedProjectCode, selectedBoqHeaderPk, selectedBoqItemPk, selectedBudgetHeaderId, selectedVersionId, showAlert]);

    // Re-fetch when filters or page/pageSize change
    useEffect(() => {
        activeBackendSearch.current = urlSearch;
        fetchItems(page, urlSearch, pageSize);
    }, [fetchItems, page, pageSize]); // eslint-disable-line react-hooks/exhaustive-deps

    // Sync search input with URL
    useEffect(() => { setSearchText(urlSearch); }, [urlSearch]);

    // Debounce search → URL
    useEffect(() => {
        const t = setTimeout(() => {
            if (searchText !== urlSearch) {
                patchUrl({ search: searchText, page: '1' });
            }
        }, 450);
        return () => clearTimeout(t);
    }, [searchText, patchUrl, urlSearch]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Client-side filtered sections ─────────────────────────────────────────
    const filteredSections = useMemo(() => {
        if (!searchText) return sections;
        const q = searchText.toLowerCase();
        const result = {};
        Object.entries(sections).forEach(([typeKey, typeData]) => {
            const filteredCats = typeData.categories.map(cat => ({
                ...cat,
                data: cat.data.filter(row => {
                    if ((row.boq_item?.name ?? '').toLowerCase().includes(q)) return true;
                    if ((row.boq_item?.sub_category_name ?? '').toLowerCase().includes(q)) return true;
                    return false;
                }),
            })).filter(cat => cat.data.length > 0);
            if (filteredCats.length > 0) result[typeKey] = { ...typeData, categories: filteredCats };
        });
        return Object.keys(result).length > 0 ? result : sections;
    }, [sections, searchText]);

    // ── Filter change handlers (all URL-synced) ───────────────────────────────
    const handleCompanyChange = (id) => {
        setSelectedCompanyId(id);
        setSelectedProjectCode('');     setProjects([]);
        setSelectedBoqHeaderPk('');     setFilterBoqHeaders([]);
        setSelectedBoqItemPk('');       setFilterBoqItems([]);
        setSelectedBudgetHeaderId('');  setFilterBudgetHeaders([]);
        setSelectedVersionId('');       setFilterVersions([]);
        setBudgetHeaderData(null);
        patchUrl({ company: id }, ['project', 'boq_header', 'boq_item', 'budget_header', 'version', 'search', 'page']);
    };

    const handleProjectChange = (code) => {
        setSelectedProjectCode(code);
        setSelectedBoqHeaderPk('');     setFilterBoqHeaders([]);
        setSelectedBoqItemPk('');       setFilterBoqItems([]);
        setSelectedBudgetHeaderId('');  setFilterBudgetHeaders([]);
        setSelectedVersionId('');       setFilterVersions([]);
        setBudgetHeaderData(null);
        patchUrl({ project: code }, ['boq_header', 'boq_item', 'budget_header', 'version', 'page']);
    };

    const handleBoqHeaderChange = (pk) => {
        setSelectedBoqHeaderPk(pk);
        setSelectedBoqItemPk('');       setFilterBoqItems([]);
        setSelectedBudgetHeaderId('');  setFilterBudgetHeaders([]);
        setSelectedVersionId('');       setFilterVersions([]);
        setBudgetHeaderData(null);
        patchUrl({ boq_header: pk }, ['boq_item', 'budget_header', 'version', 'page']);
    };

    const handleBoqItemChange = (pk) => {
        setSelectedBoqItemPk(pk);
        setSelectedBudgetHeaderId('');  setFilterBudgetHeaders([]);
        setSelectedVersionId('');       setFilterVersions([]);
        setBudgetHeaderData(null);
        patchUrl({ boq_item: pk }, ['budget_header', 'version', 'page']);
    };

    const handleBudgetHeaderChange = (id) => {
        setSelectedBudgetHeaderId(id);
        setSelectedVersionId('');       setFilterVersions([]);
        setBudgetHeaderData(null);
        patchUrl({ budget_header: id }, ['version', 'page']);
    };

    const handleVersionChange = (v) => {
        setSelectedVersionId(v);
        patchUrl({ version: v, page: '1' });
    };

    const clearFilters = () => {
        setSelectedProjectCode('');     setProjects([]);
        setSelectedBoqHeaderPk('');     setFilterBoqHeaders([]);
        setSelectedBoqItemPk('');       setFilterBoqItems([]);
        setSelectedBudgetHeaderId('');  setFilterBudgetHeaders([]);
        setSelectedVersionId('');       setFilterVersions([]);
        setSearchText('');
        setBudgetHeaderData(null);
        patchUrl({}, ['project', 'boq_header', 'boq_item', 'budget_header', 'version', 'search', 'page']);
    };

    // ── Open modals ───────────────────────────────────────────────────────────
    const openCreateModal = () => {
        setSelected(null); setModalMode('create'); setModalError(''); setCanUpdateCheck(null);
        itemModal.show();
    };

    const openEditModal = async (row) => {
        setItemLoading(true);
        try {
            const check = await boqBudgetingLineApi.canUpdate(row.id);
            setCanUpdateCheck(check);
            if (check?.can_update !== false) {
                const full = await boqBudgetingLineApi.getById(row.id);
                setSelected(full);
            } else {
                setSelected(row);
            }
            setModalMode('edit'); setModalError('');
            itemModal.show();
        } catch (err) {
            showAlert(err.message || 'Failed to load item details.', 'danger');
        } finally {
            setItemLoading(false);
        }
    };

    const openDeleteModal = (row) => {
        setSelected(row); setDeleteError(''); deleteModal.show();
    };

    const openRecordHistory = (row) => {
        setSelected(row); recordHistory.show();
    };

    const closeItemModal  = () => { itemModal.hide();  setSelected(null); setModalError(''); setCanUpdateCheck(null); };
    const closeDeleteModal = () => { deleteModal.hide(); setSelected(null); setDeleteError(''); };

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback(async (payload, context = {}) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                const { budgetHeaderPk, versionPk } = context;
                if (!budgetHeaderPk) {
                    setModalError('Please select a Budget Header before saving.');
                    return;
                }
                await boqBudgetingLineApi.create({
                    boq_budgeting_header: String(budgetHeaderPk),
                    consumption:          0,
                    ...(versionPk ? { version_id: String(versionPk) } : {}),
                    ...payload,
                });
                showAlert('Budget item created successfully.', 'success');
            } else {
                const versionPayload = budgetHeaderData?.boq_budget_latest_version_pk
                    ? { version_id: String(budgetHeaderData.boq_budget_latest_version_pk) }
                    : {};
                await boqBudgetingLineApi.update(selected.id, { ...versionPayload, ...payload });
                showAlert('Budget item updated successfully.', 'success');
            }
            closeItemModal();
            fetchItems(page, activeBackendSearch.current, pageSize);
        } catch (err) {
            setModalError(err.message || 'Failed to save budget item.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, budgetHeaderData, page, pageSize, fetchItems, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await boqBudgetingLineApi.delete(selected.id);
            showAlert('Budget item deleted successfully.', 'success');
            closeDeleteModal();
            fetchItems(page, activeBackendSearch.current, pageSize);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete budget item.');
        } finally {
            setDeleting(false);
        }
    }, [selected, page, pageSize, fetchItems, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Table actions ─────────────────────────────────────────────────────────
    const tableActions = useMemo(() => [
        { key: 'edit',    label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: uiPermissions.canUpdate,    onClick: r => openEditModal(r),    disabled: itemLoading },
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: uiPermissions.canDelete,    onClick: r => openDeleteModal(r) },
        { key: 'history', label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: uiPermissions.canAuditView, onClick: r => openRecordHistory(r) },
    ], [uiPermissions, itemLoading]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Dropdown options ──────────────────────────────────────────────────────
    const companyOptions      = useMemo(() => companies.map(c => ({ value: c.id, label: c.company_name })), [companies]);
    const projectOptions      = useMemo(() => projects.map(p => ({ value: p.project_code, label: `${p.project_name} (${p.project_code})` })), [projects]);
    const boqHeaderOptions    = useMemo(() => filterBoqHeaders.map(h => ({ value: String(h.boq_header_pk), label: h.boq_header_code + (h.title ? ` — ${h.title}` : '') })), [filterBoqHeaders]);
    const boqItemOptions      = useMemo(() => filterBoqItems.map(i => ({ value: String(i.boq_header_line_item_pk), label: i.boq_header_line_item_code })), [filterBoqItems]);
    const budgetHeaderOptions = useMemo(() => filterBudgetHeaders.map(b => ({ value: String(b.boq_budgeting_header_pk), label: b.title })), [filterBudgetHeaders]);
    const versionOptions      = useMemo(() => filterVersions.map(v => ({ value: String(v.boq_budget_version_pk), label: `Version ${v.version_no}` })), [filterVersions]);

    const activeFilterCount = [selectedProjectCode, selectedBoqHeaderPk, selectedBoqItemPk, selectedBudgetHeaderId, selectedVersionId].filter(Boolean).length + (urlSearch ? 1 : 0);

    // ─────────────────────────────────────────────────────────────────────────
    if (permLoading) {
        return <LoadingComponent subName="Budget Management" title="Budget Items" message="Checking Permissions…" />;
    }

    return (
        <PageAccessGuard featureName="budget-items" requiredAction="view">
            <>
                <PageTitle subName="Budget Management" title="Budget Items" />

                <Row>
                    <Col xl={12}>

                        {/* ── Company selector + actions ───────────────── */}
                        <Card className="mb-3">
                            <CardBody className="py-2">
                                <Row className="align-items-end g-2">
                                    <Col xs={12} sm={6} md={4}>
                                        <UniversalSearchableDropdown
                                            label="Company" required
                                            options={companyOptions} value={selectedCompanyId}
                                            onChange={e => handleCompanyChange(e.target.value)}
                                            placeholder="Select company…" showIcon={false}
                                        />
                                    </Col>
                                    <Col className="d-flex justify-content-end gap-2 pb-1">
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={openCreateModal} disabled={itemLoading || !selectedCompanyId}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="" /> Add Budget Item
                                            </AppButton>
                                        )}
                                        <ModelHistoryButton
                                            show={uiPermissions.canAuditViewModel}
                                            onClick={historyModal.show}
                                        />
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>

                        {/* ── Filters ──────────────────────────────────── */}
                        <Card className="mb-3 border">
                            <CardHeader className="py-2 border-bottom">
                                <div className="d-flex justify-content-between align-items-center">
                                    <span className="fw-medium d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Filters
                                        {activeFilterCount > 0 && <Badge bg="primary" pill>{activeFilterCount}</Badge>}
                                    </span>
                                    {activeFilterCount > 0 && (
                                        <AppButton variant="outline-secondary" size="sm" onClick={clearFilters}>
                                            <IconifyIcon icon="solar:close-circle-broken" className="" /> Clear
                                        </AppButton>
                                    )}
                                </div>
                            </CardHeader>
                            <CardBody className="py-2">
                                <Row className="g-2 align-items-end">

                                    <Col xs={12} sm={6} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="Project" options={projectOptions} value={selectedProjectCode}
                                            onChange={e => handleProjectChange(e.target.value)}
                                            placeholder={utilsLoading ? 'Loading…' : 'All projects'}
                                            showIcon={false} disabled={!selectedCompanyId || utilsLoading}
                                        />
                                    </Col>

                                    <Col xs={12} sm={6} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="BOQ Header" options={boqHeaderOptions} value={selectedBoqHeaderPk}
                                            onChange={e => handleBoqHeaderChange(e.target.value)}
                                            placeholder="All BOQ headers"
                                            showIcon={false} disabled={!selectedProjectCode}
                                        />
                                    </Col>

                                    <Col xs={12} sm={6} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="BOQ Item" options={boqItemOptions} value={selectedBoqItemPk}
                                            onChange={e => handleBoqItemChange(e.target.value)}
                                            placeholder="All BOQ items"
                                            showIcon={false} disabled={!selectedBoqHeaderPk}
                                        />
                                    </Col>

                                    <Col xs={12} sm={6} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="Budget Header" options={budgetHeaderOptions} value={selectedBudgetHeaderId}
                                            onChange={e => handleBudgetHeaderChange(e.target.value)}
                                            placeholder="All budget headers"
                                            showIcon={false} disabled={!selectedBoqItemPk}
                                        />
                                    </Col>
                                </Row>

                                <Row className="g-2 align-items-end">
                                    <Col xs={12} sm={6} lg={4} xl={3}>
                                        <UniversalSearchableDropdown
                                            label="Version" options={versionOptions} value={selectedVersionId}
                                            onChange={e => handleVersionChange(e.target.value)}
                                            placeholder="All versions"
                                            showIcon={false} disabled={!selectedBudgetHeaderId || filterVersions.length === 0}
                                        />
                                    </Col>
                                </Row>

                            </CardBody>
                        </Card>

                        {/* ── Grand Total Summary ───────────────────────── */}
                        {!tableLoading && grandTotal && (
                            <Card className="mb-3 border-0 shadow-sm animate__animated animate__fadeIn">
                                <CardBody className="py-2">
                                    <div className="d-flex align-items-center flex-wrap gap-3">
                                        <span className="d-flex align-items-center gap-2 fw-semibold text-dark">
                                            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
                                            Budget Items
                                            <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                                {pagination.totalRecords}
                                            </Badge>
                                        </span>
                                        <div className="vr mx-1" />
                                        <span className="text-uppercase text-muted fw-semibold" style={{ fontSize: '0.72rem', letterSpacing: '0.07em' }}>
                                            Grand Total
                                        </span>
                                        <span className="text-muted" style={{ fontSize: '0.92rem' }}>
                                            Quantity:{' '}
                                            <strong className="text-dark">{formatQuantity(grandTotal.total_quantity)}</strong>
                                        </span>
                                        <span className="text-muted" style={{ fontSize: '0.92rem' }}>
                                            Before VAT:{' '}
                                            <strong className="text-primary">{formatCost(grandTotal.grand_total_before_vat_addition)}</strong>
                                        </span>
                                        <span className="text-muted" style={{ fontSize: '0.92rem' }}>
                                            After VAT:{' '}
                                            <strong className="text-primary">{formatCost(grandTotal.grand_total_after_vat_addition)}</strong>
                                        </span>
                                    </div>
                                </CardBody>
                            </Card>
                        )}

                        {/* ── Items Table ───────────────────────────────── */}
                        <Card className="mb-3 border-0 shadow-sm animate__animated animate__fadeIn">
                            <CardHeader className="py-2 border-bottom bg-transparent">
                                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                                    <small className="text-muted">
                                        {selectedCompanyId && !tableLoading && (
                                            <>
                                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                                                <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
                                                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                                                {pagination.totalRecords !== 1 ? 's' : ''}
                                            </>
                                        )}
                                    </small>
                                    <div style={{ maxWidth: 320, width: '100%' }}>
                                        <InputGroup>
                                            <InputGroup.Text className="bg-light border-end-0">
                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                className="border-start-0 bg-light"
                                                placeholder="Search items…"
                                                value={searchText}
                                                onChange={e => setSearchText(e.target.value)}
                                                disabled={!selectedCompanyId}
                                            />
                                            {searchText && (
                                                <AppButton variant="outline-secondary" onClick={() => setSearchText('')}>
                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                </AppButton>
                                            )}
                                        </InputGroup>
                                    </div>
                                </div>
                            </CardHeader>

                            <CardBody className="p-0">

                                {/* Loading */}
                                {(tableLoading || itemLoading) && (
                                    <div className="text-center py-4">
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        <small className="text-muted">Loading…</small>
                                    </div>
                                )}

                                {/* Empty */}
                                {!tableLoading && !itemLoading && Object.keys(filteredSections).length === 0 && (
                                    <div className="text-center py-5 text-muted">
                                        <IconifyIcon icon="solar:clipboard-remove-broken" className="fs-2 mb-2 d-block mx-auto" />
                                        {selectedCompanyId ? 'No budget items found.' : 'Select a company to view budget items.'}
                                    </div>
                                )}

                                {/* Grouped sections */}
                                {!tableLoading && Object.entries(filteredSections).map(([typeKey, typeData]) => {
                                    const itemCount  = typeData.categories.reduce((a, c) => a + c.data.length, 0);
                                    const isCollapsed = collapsedSections.has(typeKey);
                                    return (
                                        <div key={typeKey} className="border-top">
                                            <div
                                                className="px-3 py-2 bg-light d-flex align-items-center gap-2"
                                                onClick={() => toggleSection(typeKey)}
                                                style={{ cursor: 'pointer', userSelect: 'none' }}
                                            >
                                                <IconifyIcon
                                                    icon={isCollapsed ? 'solar:alt-arrow-right-bold' : 'solar:alt-arrow-down-bold'}
                                                    className="text-muted" style={{ fontSize: '0.85rem' }}
                                                />
                                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-muted" />
                                                <span className="fw-semibold text-dark" style={{ fontSize: 13 }}>
                                                    {labelMap[typeKey] || typeKey}
                                                </span>
                                                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal" style={{ fontSize: 12 }}>
                                                    {itemCount} item{itemCount !== 1 ? 's' : ''}
                                                </Badge>
                                            </div>
                                            <Collapse in={!isCollapsed}>
                                                <div>
                                                    <BudgetItemsTable
                                                        categories={typeData.categories}
                                                        typeTotalCost={typeData.total_cost}
                                                        typeTotalQuantity={typeData.total_quantity}
                                                        actions={tableActions}
                                                    />
                                                </div>
                                            </Collapse>
                                        </div>
                                    );
                                })}

                                {/* Page Total */}
                                {!tableLoading && pageTotal && (
                                    <div className="border-top px-3 py-3 d-flex justify-content-end align-items-center gap-4 bg-light" style={{ fontSize: '0.8rem', letterSpacing: '0.06em' }}>
                                        <small className="text-uppercase text-muted fw-semibold">
                                            Page {pagination.currentPage} Total
                                        </small>
                                        <span className="text-muted">Quantity: <strong className="text-dark">{formatQuantity(pageTotal.total_quantity)}</strong></span>
                                        <span className="text-muted">Cost: <strong className="text-primary">{formatCost(pageTotal.total_cost)}</strong></span>
                                    </div>
                                )}

                                {/* Pagination */}
                                {selectedCompanyId && (
                                    <div className="px-3 pb-3 pt-2">
                                        <PaginationBar
                                            info={pagination}
                                            onPage={pg => patchUrl({ page: String(pg) })}
                                            pageSize={pageSize}
                                            onPageSizeChange={size => patchUrl({ page_size: String(size), page: '1' })}
                                            disabled={tableLoading}
                                        />
                                    </div>
                                )}
                            </CardBody>
                        </Card>

                        {/* ── Signatory section (only when a budget header is selected) ── */}
                        {selectedBudgetHeaderId && !budgetHeaderLoading && budgetHeaderData?.signatory_details
                            && Object.keys(budgetHeaderData.signatory_details).length > 0 && (
                            <Row className="mt-3">
                                <Col xl={12}>
                                    <SignatoryCard
                                        signatory_details={budgetHeaderData.signatory_details}
                                        signatory_history={budgetHeaderData.signatory_history || {}}
                                        objectId={budgetHeaderData.boq_budget_latest_version_pk}
                                        modelName="boqbudgetversion"
                                        status={budgetHeaderData.status_display}
                                        uiPermissions={uiPermissions}
                                        onActionSuccess={() => {
                                            fetchBudgetHeaderData();
                                            fetchItems(page, activeBackendSearch.current, pageSize);
                                        }}
                                    />
                                </Col>
                            </Row>
                        )}

                    </Col>
                </Row>

                {/* ── Modals ────────────────────────────────────────────────── */}
                <BudgetItemAllModal
                    show={itemModal.open}
                    mode={modalMode}
                    item={selected}
                    canUpdateCheck={canUpdateCheck}
                    onHide={closeItemModal}
                    onSave={handleSave}
                    submitting={submitting}
                    error={modalError}
                    itemTypes={itemTypes}
                    itemCategories={itemCategories}
                    units={units}
                    companyId={selectedCompanyId}
                    initialProjectCode={selectedProjectCode}
                    initialBoqHeaderPk={selectedBoqHeaderPk}
                    initialBoqItemPk={selectedBoqItemPk}
                    initialBudgetHeaderPk={selectedBudgetHeaderId}
                    initialVersionPk={selectedVersionId}
                />

                <DeleteConfirmModal
                    show={deleteModal.open}
                    onHide={closeDeleteModal}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Budget Item"
                    message="Are you sure you want to delete this budget item?"
                    itemName={selected?.boq_item?.name}
                    submitting={deleting}
                    error={deleteError}
                />

                <HistoryViewModal
                    show={historyModal.open}
                    fetchData={boqBudgetingLineApi.getHistory}
                    onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => boqBudgetingLineApi.getHistory(selected?.id)}
                    onHide={() => { recordHistory.hide(); setSelected(null); }}
                    modelName="Budget Item"
                />
            </>
        </PageAccessGuard>
    );
};

export default BudgetItemsAllPage;
