import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, Form, Alert, Row, Col, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { boqBudgetingLineApi } from '@/utils/projectManagementApi';
import { formatNumber } from '@/utils/numberFormatter';

const EMPTY_FORM = {
    boq_item:         '',
    boq_item_type:    '',
    planned_quantity: '',
    unit:             '',
    planned_rate:     '',
};

// ─────────────────────────────────────────────────────────────────────────────
const BudgetItemAllModal = ({
    show,
    mode,                   // 'create' | 'edit'
    item,                   // full item object (edit mode)
    canUpdateCheck,         // null | { can_update: bool, message: string }
    onHide,
    onSave,                 // (itemPayload, { budgetHeaderPk, versionPk }) => void
    submitting,
    error,
    itemTypes,              // { raw_material: "Raw Material", ... }
    itemCategories,         // item_category list from initial utils call
    units,                  // units list
    companyId,
    // Pre-population from page filter state
    initialProjectCode,
    initialBoqHeaderPk,
    initialBoqItemPk,
    initialBudgetHeaderPk,
    initialVersionPk,
}) => {
    // ── Item form fields ─────────────────────────────────────────────────────
    const [formData, setFormData] = useState(EMPTY_FORM);

    // ── Cascading item selectors ─────────────────────────────────────────────
    const [selectedCategory,    setSelectedCategory]    = useState('');
    const [selectedSubCategory, setSelectedSubCategory] = useState('');
    const [subCategories,       setSubCategories]       = useState([]);
    const [modalItems,          setModalItems]          = useState([]);
    const [subCatLoading,       setSubCatLoading]       = useState(false);
    const [itemsLoading,        setItemsLoading]        = useState(false);

    // ── Cascading context selectors (Project → BOQ Header → BOQ Item → Budget Header → Version)
    const [selectedProjectCode,   setSelectedProjectCode]   = useState('');
    const [selectedBoqHeaderPk,   setSelectedBoqHeaderPk]   = useState('');
    const [selectedBoqItemPk,     setSelectedBoqItemPk]     = useState('');
    const [selectedBudgetHeaderPk, setSelectedBudgetHeaderPk] = useState('');
    const [selectedVersionPk,     setSelectedVersionPk]     = useState('');

    const [projects,        setProjects]        = useState([]);
    const [boqHeaders,      setBoqHeaders]      = useState([]);
    const [boqItems,        setBoqItems]        = useState([]);
    const [budgetHeaders,   setBudgetHeaders]   = useState([]);
    const [versions,        setVersions]        = useState([]);

    const [projLoading,   setProjLoading]   = useState(false);
    const [boqHLoading,   setBoqHLoading]   = useState(false);
    const [boqILoading,   setBoqILoading]   = useState(false);
    const [budgHLoading,  setBudgHLoading]  = useState(false);
    const [verLoading,    setVerLoading]    = useState(false);

    // ── Derived: planned cost ────────────────────────────────────────────────
    const plannedCost = useMemo(() => {
        const qty  = parseFloat(formData.planned_quantity) || 0;
        const rate = parseFloat(formData.planned_rate)     || 0;
        return qty * rate;
    }, [formData.planned_quantity, formData.planned_rate]);
    const plannedCostText = formatNumber(plannedCost, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const isEdit    = mode === 'edit';
    const isBlocked = isEdit && canUpdateCheck && canUpdateCheck.can_update === false;

    // ── Load projects when modal opens (create) or on companyId change ───────
    useEffect(() => {
        if (!show || !companyId || isEdit) return;
        setProjLoading(true);
        boqBudgetingLineApi
            .getUtils({ companyId })
            .then(data => setProjects(data.projects || []))
            .catch(() => setProjects([]))
            .finally(() => setProjLoading(false));
    }, [show, companyId, isEdit]);

    // ── Load BOQ headers when project changes ────────────────────────────────
    useEffect(() => {
        if (!selectedProjectCode || !companyId || isEdit) { setBoqHeaders([]); return; }
        setBoqHLoading(true);
        boqBudgetingLineApi
            .getUtils({ companyId, projectCode: selectedProjectCode })
            .then(data => setBoqHeaders(data.boq_headers || []))
            .catch(() => setBoqHeaders([]))
            .finally(() => setBoqHLoading(false));
    }, [selectedProjectCode, companyId, isEdit]);

    // ── Load BOQ line items when BOQ header changes ──────────────────────────
    useEffect(() => {
        if (!selectedBoqHeaderPk || !companyId || isEdit) { setBoqItems([]); return; }
        setBoqILoading(true);
        boqBudgetingLineApi
            .getUtils({ companyId, projectCode: selectedProjectCode, boqHeaderPk: selectedBoqHeaderPk })
            .then(data => setBoqItems(data.boq_header_line_items || []))
            .catch(() => setBoqItems([]))
            .finally(() => setBoqILoading(false));
    }, [selectedBoqHeaderPk, companyId, isEdit]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Load budget headers when BOQ item changes ────────────────────────────
    useEffect(() => {
        if (!selectedBoqItemPk || !companyId || isEdit) { setBudgetHeaders([]); return; }
        setBudgHLoading(true);
        boqBudgetingLineApi
            .getUtils({
                companyId,
                projectCode:        selectedProjectCode,
                boqHeaderPk:        selectedBoqHeaderPk,
                boqHeaderLineItemPk: selectedBoqItemPk,
            })
            .then(data => setBudgetHeaders(data.boq_budgeting_headers || []))
            .catch(() => setBudgetHeaders([]))
            .finally(() => setBudgHLoading(false));
    }, [selectedBoqItemPk, companyId, isEdit]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Load versions when budget header changes ─────────────────────────────
    useEffect(() => {
        if (!selectedBudgetHeaderPk || !companyId || isEdit) { setVersions([]); setSelectedVersionPk(''); return; }
        setVerLoading(true);
        boqBudgetingLineApi
            .getUtils({
                companyId,
                projectCode:          selectedProjectCode,
                boqHeaderPk:          selectedBoqHeaderPk,
                boqHeaderLineItemPk:  selectedBoqItemPk,
                boqBudgetingHeaderPk: selectedBudgetHeaderPk,
            })
            .then(data => {
                const vers = data.boq_budgeting_versions || [];
                setVersions(vers);
                // Auto-select latest (highest version_no)
                if (vers.length > 0) {
                    const latest = vers.reduce((a, b) => b.version_no > a.version_no ? b : a, vers[0]);
                    setSelectedVersionPk(String(latest.boq_budget_version_pk));
                } else {
                    setSelectedVersionPk('');
                }
            })
            .catch(() => { setVersions([]); setSelectedVersionPk(''); })
            .finally(() => setVerLoading(false));
    }, [selectedBudgetHeaderPk, companyId, isEdit]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Load sub-categories when item category changes ───────────────────────
    useEffect(() => {
        if (!selectedCategory || !companyId) { setSubCategories([]); return; }
        setSubCatLoading(true);
        boqBudgetingLineApi
            .getUtils({ companyId, itemCategoryPk: selectedCategory })
            .then(data => setSubCategories(data.item_sub_category || []))
            .catch(() => setSubCategories([]))
            .finally(() => setSubCatLoading(false));
    }, [selectedCategory, companyId]);

    // ── Load items when sub-category changes ─────────────────────────────────
    useEffect(() => {
        if (!selectedSubCategory || !companyId) { setModalItems([]); return; }
        setItemsLoading(true);
        boqBudgetingLineApi
            .getUtils({ companyId, itemCategoryPk: selectedCategory, itemSubcategoryPk: selectedSubCategory })
            .then(data => setModalItems(data.items || []))
            .catch(() => setModalItems([]))
            .finally(() => setItemsLoading(false));
    }, [selectedSubCategory, companyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData(EMPTY_FORM);
            setSelectedCategory('');    setSelectedSubCategory('');
            setSubCategories([]);       setModalItems([]);

            // Pre-populate context from page filter state
            setSelectedProjectCode(initialProjectCode  || '');
            setSelectedBoqHeaderPk(initialBoqHeaderPk  || '');
            setSelectedBoqItemPk(initialBoqItemPk      || '');
            setSelectedBudgetHeaderPk(initialBudgetHeaderPk || '');
            setSelectedVersionPk(initialVersionPk      || '');

        } else if (mode === 'edit' && item) {
            setFormData({
                boq_item:         item.boq_item?.id         ?? '',
                boq_item_type:    item.boq_item_type        ?? '',
                planned_quantity: item.planned_quantity      ?? '',
                unit:             item.unit?.id              ?? '',
                planned_rate:     item.planned_rate          ?? '',
            });

            const categoryId    = item.boq_item?.category?.id;
            const subCategoryId = item.boq_item?.sub_category_detail?.id;

            if (categoryId) setSelectedCategory(categoryId);
            if (subCategoryId && categoryId) {
                setSelectedSubCategory(subCategoryId);
                (async () => {
                    try {
                        const data = await boqBudgetingLineApi.getUtils({
                            companyId,
                            itemCategoryPk:    categoryId,
                            itemSubcategoryPk: subCategoryId,
                        });
                        setSubCategories(data.item_sub_category || []);
                        setModalItems(data.items || []);
                    } catch { /* silent */ }
                })();
            } else if (categoryId) {
                (async () => {
                    try {
                        const data = await boqBudgetingLineApi.getUtils({ companyId, itemCategoryPk: categoryId });
                        setSubCategories(data.item_sub_category || []);
                    } catch { /* silent */ }
                })();
            }
        }
    }, [show, mode, item, companyId]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    // ── Context change handlers ───────────────────────────────────────────────
    const handleProjectChange = (code) => {
        setSelectedProjectCode(code);
        setSelectedBoqHeaderPk(''); setBoqHeaders([]);
        setSelectedBoqItemPk('');   setBoqItems([]);
        setSelectedBudgetHeaderPk(''); setBudgetHeaders([]);
        setSelectedVersionPk('');   setVersions([]);
    };

    const handleBoqHeaderChange = (pk) => {
        setSelectedBoqHeaderPk(pk);
        setSelectedBoqItemPk('');   setBoqItems([]);
        setSelectedBudgetHeaderPk(''); setBudgetHeaders([]);
        setSelectedVersionPk('');   setVersions([]);
    };

    const handleBoqItemChange = (pk) => {
        setSelectedBoqItemPk(pk);
        setSelectedBudgetHeaderPk(''); setBudgetHeaders([]);
        setSelectedVersionPk('');   setVersions([]);
    };

    const handleBudgetHeaderChange = (pk) => {
        setSelectedBudgetHeaderPk(pk);
        setSelectedVersionPk('');   setVersions([]);
    };

    const handleCategoryChange = (categoryId) => {
        setSelectedCategory(categoryId);
        setSelectedSubCategory(''); setSubCategories([]); setModalItems([]);
        setFormData(f => ({ ...f, boq_item: '' }));
    };

    const handleSubCategoryChange = (subCatId) => {
        setSelectedSubCategory(subCatId);
        setModalItems([]);
        setFormData(f => ({ ...f, boq_item: '' }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(
            {
                boq_item:         formData.boq_item,
                boq_item_type:    formData.boq_item_type,
                planned_quantity: Number(formData.planned_quantity),
                unit:             formData.unit,
                planned_rate:     Number(formData.planned_rate),
                planned_cost:     Number(plannedCost),
            },
            {
                budgetHeaderPk: selectedBudgetHeaderPk,
                versionPk:      selectedVersionPk,
            }
        );
    };

    const TITLE = {
        create: { icon: 'solar:add-circle-broken', label: 'Add Budget Item' },
        edit:   { icon: 'solar:pen-2-broken',       label: 'Edit Budget Item' },
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={icon} className="me-2" />{label}
                </Modal.Title>
            </Modal.Header>

            {isBlocked ? (
                <>
                    <Modal.Body>
                        <Alert variant="warning" className="mb-0">
                            <IconifyIcon icon="solar:lock-broken" className="me-2" />
                            {canUpdateCheck.message || 'This item cannot be edited at this time.'}
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={onHide}>Close</Button>
                    </Modal.Footer>
                </>
            ) : (
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        {error && (
                            <Alert variant="danger" className="mb-3">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                            </Alert>
                        )}

                        {/* ── Context selectors (create only) ─────────── */}
                        {!isEdit && (
                            <>
                                <p className="text-muted fw-semibold mb-2" style={{ fontSize: '0.8rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                                    Budget Context
                                </p>
                                <Row className="g-3 mb-3">
                                    {/* Project */}
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label>Project <span className="text-danger">*</span></Form.Label>
                                            <div className="position-relative">
                                                <Form.Select
                                                    value={selectedProjectCode}
                                                    onChange={e => handleProjectChange(e.target.value)}
                                                    required
                                                    disabled={projLoading}
                                                >
                                                    <option value="">{projLoading ? 'Loading…' : 'Select Project'}</option>
                                                    {projects.map(p => (
                                                        <option key={p.project_code} value={p.project_code}>
                                                            {p.project_name} ({p.project_code})
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                {projLoading && (
                                                    <Spinner animation="border" size="sm" className="position-absolute" style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }} />
                                                )}
                                            </div>
                                        </Form.Group>
                                    </Col>

                                    {/* BOQ Header */}
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label>BOQ Header <span className="text-danger">*</span></Form.Label>
                                            <div className="position-relative">
                                                <Form.Select
                                                    value={selectedBoqHeaderPk}
                                                    onChange={e => handleBoqHeaderChange(e.target.value)}
                                                    required
                                                    disabled={!selectedProjectCode || boqHLoading}
                                                >
                                                    <option value="">{boqHLoading ? 'Loading…' : 'Select BOQ Header'}</option>
                                                    {boqHeaders.map(h => (
                                                        <option key={h.boq_header_pk} value={h.boq_header_pk}>
                                                            {h.boq_header_code}{h.title ? ` — ${h.title}` : ''}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                {boqHLoading && (
                                                    <Spinner animation="border" size="sm" className="position-absolute" style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }} />
                                                )}
                                            </div>
                                        </Form.Group>
                                    </Col>

                                    {/* BOQ Item */}
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label>BOQ Item <span className="text-danger">*</span></Form.Label>
                                            <div className="position-relative">
                                                <Form.Select
                                                    value={selectedBoqItemPk}
                                                    onChange={e => handleBoqItemChange(e.target.value)}
                                                    required
                                                    disabled={!selectedBoqHeaderPk || boqILoading}
                                                >
                                                    <option value="">{boqILoading ? 'Loading…' : 'Select BOQ Item'}</option>
                                                    {boqItems.map(i => (
                                                        <option key={i.boq_header_line_item_pk} value={i.boq_header_line_item_pk}>
                                                            {i.boq_header_line_item_code}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                {boqILoading && (
                                                    <Spinner animation="border" size="sm" className="position-absolute" style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }} />
                                                )}
                                            </div>
                                        </Form.Group>
                                    </Col>

                                    {/* Budget Header */}
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label>Budget Header <span className="text-danger">*</span></Form.Label>
                                            <div className="position-relative">
                                                <Form.Select
                                                    value={selectedBudgetHeaderPk}
                                                    onChange={e => handleBudgetHeaderChange(e.target.value)}
                                                    required
                                                    disabled={!selectedBoqItemPk || budgHLoading}
                                                >
                                                    <option value="">{budgHLoading ? 'Loading…' : 'Select Budget Header'}</option>
                                                    {budgetHeaders.map(b => (
                                                        <option key={b.boq_budgeting_header_pk} value={b.boq_budgeting_header_pk}>
                                                            {b.title}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                {budgHLoading && (
                                                    <Spinner animation="border" size="sm" className="position-absolute" style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }} />
                                                )}
                                            </div>
                                        </Form.Group>
                                    </Col>

                                    {/* Version */}
                                    {versions.length > 0 && (
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label>Version</Form.Label>
                                                <div className="position-relative">
                                                    <Form.Select
                                                        value={selectedVersionPk}
                                                        onChange={e => setSelectedVersionPk(e.target.value)}
                                                        disabled={verLoading}
                                                    >
                                                        <option value="">{verLoading ? 'Loading…' : 'Latest version'}</option>
                                                        {versions.map(v => (
                                                            <option key={v.boq_budget_version_pk} value={v.boq_budget_version_pk}>
                                                                Version {v.version_no}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                    {verLoading && (
                                                        <Spinner animation="border" size="sm" className="position-absolute" style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }} />
                                                    )}
                                                </div>
                                            </Form.Group>
                                        </Col>
                                    )}
                                </Row>
                                <hr className="my-3" />
                                <p className="text-muted fw-semibold mb-2" style={{ fontSize: '0.8rem', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                                    Item Details
                                </p>
                            </>
                        )}

                        {/* ── Item fields ──────────────────────────────── */}
                        <Row className="g-3">

                            {/* Item Category */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Item Category <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={selectedCategory}
                                        onChange={e => handleCategoryChange(e.target.value)}
                                        required
                                    >
                                        <option value="">Select Category</option>
                                        {(itemCategories || []).map(c => (
                                            <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Item Sub-Category */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Item Sub-Category <span className="text-danger">*</span></Form.Label>
                                    <div className="position-relative">
                                        <Form.Select
                                            value={selectedSubCategory}
                                            onChange={e => handleSubCategoryChange(e.target.value)}
                                            disabled={!selectedCategory || subCatLoading}
                                            required
                                        >
                                            <option value="">{subCatLoading ? 'Loading…' : 'Select Sub-Category'}</option>
                                            {subCategories.map(s => (
                                                <option key={s.id} value={s.id}>{s.name}</option>
                                            ))}
                                        </Form.Select>
                                        {subCatLoading && (
                                            <Spinner animation="border" size="sm" className="position-absolute" style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }} />
                                        )}
                                    </div>
                                </Form.Group>
                            </Col>

                            {/* BOQ Item (budget item) */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Item <span className="text-danger">*</span></Form.Label>
                                    <div className="position-relative">
                                        <Form.Select
                                            value={formData.boq_item}
                                            onChange={e => set('boq_item', e.target.value)}
                                            disabled={!selectedSubCategory || itemsLoading}
                                            required
                                        >
                                            <option value="">{itemsLoading ? 'Loading…' : 'Select Item'}</option>
                                            {modalItems.map(i => (
                                                <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>
                                            ))}
                                        </Form.Select>
                                        {itemsLoading && (
                                            <Spinner animation="border" size="sm" className="position-absolute" style={{ right: 32, top: '50%', transform: 'translateY(-50%)' }} />
                                        )}
                                    </div>
                                </Form.Group>
                            </Col>

                            {/* BOQ Item Type */}
                            <Col md={6} lg={6}>
                                <Form.Group>
                                    <Form.Label>BOQ Item Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.boq_item_type}
                                        onChange={e => set('boq_item_type', e.target.value)}
                                        required
                                    >
                                        <option value="">Select BOQ Item Type</option>
                                        {Object.entries(itemTypes || {}).map(([key, lbl]) => (
                                            <option key={key} value={key}>{lbl}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Unit */}
                            <Col md={6} lg={6}>
                                <Form.Group>
                                    <Form.Label>Unit <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.unit}
                                        onChange={e => set('unit', e.target.value)}
                                        required
                                    >
                                        <option value="">Select Unit</option>
                                        {(units || []).map(u => (
                                            <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            {/* Planned Quantity */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Planned Quantity <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number" min="0" step="any"
                                        value={formData.planned_quantity}
                                        onChange={e => set('planned_quantity', e.target.value)}
                                        required
                                    />
                                </Form.Group>
                            </Col>

                            {/* Planned Rate */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Planned Rate <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number" min="0" step="any"
                                        value={formData.planned_rate}
                                        onChange={e => set('planned_rate', e.target.value)}
                                        required
                                    />
                                </Form.Group>
                            </Col>

                            {/* Planned Cost — read-only */}
                            <Col md={6} lg={4}>
                                <Form.Group>
                                    <Form.Label>Planned Cost</Form.Label>
                                    <Form.Control
                                        type="text" value={plannedCostText}
                                        readOnly tabIndex={-1} className="bg-light"
                                    />
                                </Form.Group>
                            </Col>

                        </Row>
                    </Modal.Body>

                    <Modal.Footer>
                        <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
                        <Button variant="primary" type="submit" disabled={submitting}>
                            {submitting
                                ? <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Saving…</>
                                : <><IconifyIcon icon="solar:diskette-broken" className="me-1" />{isEdit ? 'Save Changes' : 'Add Item'}</>
                            }
                        </Button>
                    </Modal.Footer>
                </Form>
            )}
        </Modal>
    );
};

export default BudgetItemAllModal;
