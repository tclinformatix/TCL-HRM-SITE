import { useState, useEffect } from 'react';
import { Modal, Form, Alert, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { utilsApi } from '../utils/voucherTypeApi';

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
    company: '',
    name: '',
    code: '',
    type: '',
    default_currency: '',
    default_currency_name: '',
    sequence_prefix: '',
    required_fields: {},
    required_fields_values: {},
};

const EMPTY_FIELD = { name: '', type: 'string', value: '' };

const FIELD_TYPES = [
    { value: 'string', label: 'Text' },
    { value: 'int',    label: 'Integer Number' },
    { value: 'float',  label: 'Decimal Number' },
];

// ─── Component ────────────────────────────────────────────────────────────────

const JournalModal = ({
    show,
    mode,
    journal,
    onHide,
    onSave,
    submitting,
    error,
    showAlert,              // added — routes currency fetch errors to parent toast
    preselectedCompany,
    companies = [],
    journalCategories = [],
    utilsLoading = false,
}) => {
    const [formData,           setFormData]           = useState(EMPTY_FORM);
    const [currencies,         setCurrencies]         = useState([]);
    const [categories,         setCategories]         = useState(journalCategories.length > 0 ? journalCategories : ['General', 'Sales', 'Purchase', 'Cash', 'Bank', 'Payroll']);
    const [loadingCurrencies,  setLoadingCurrencies]  = useState(false);
    const [requiredFields,     setRequiredFields]     = useState([]);
    const [requiredFieldError, setRequiredFieldError] = useState('');

    useEffect(() => {
        if (journalCategories && journalCategories.length > 0) {
            setCategories(journalCategories);
        }
    }, [journalCategories]);

    // ── Seed form on open ─────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (journal && mode !== 'create') {
            // Normalise category to Title Case (API returns UPPERCASE)
            const categoryTitleCase = journal.category
                ? journal.category.charAt(0) + journal.category.slice(1).toLowerCase()
                : '';

            setFormData({
                company:                journal.company                || '',
                name:                   journal.name                   || '',
                code:                   journal.code                   || '',
                type:                   categoryTitleCase,
                default_currency:       journal.default_currency       || '',
                default_currency_name:  journal.default_currency_name  || '',
                sequence_prefix:        journal.sequence_prefix        || '',
                required_fields:        journal.required_fields        || {},
                required_fields_values: journal.required_fields_values || {},
            });

            setRequiredFields(
                Object.entries(journal.required_fields || {}).map(([name, type]) => ({
                    name,
                    type,
                    value: String(journal.required_fields_values?.[name] ?? ''),
                }))
            );

            // Fetch currencies only in edit mode (view mode uses the stored name)
            if (mode === 'edit' && journal.company) {
                fetchCurrencies(journal.company, journal.default_currency);
            }
        } else if (mode === 'create') {
            setFormData({ ...EMPTY_FORM, company: preselectedCompany || '' });
            setRequiredFields([]);
            setCurrencies([]);
            if (preselectedCompany) fetchCurrencies(preselectedCompany);
        }
    }, [journal, mode, show, preselectedCompany]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Currency fetch ────────────────────────────────────────────────────────
    const fetchCurrencies = async (companyId, defaultCurrencyId = null) => {
        if (!companyId) { setCurrencies([]); return; }
        setLoadingCurrencies(true);
        try {
            const data = await utilsApi.getCompanyCurrencies(companyId);
            const list = data.company_currency || data.currencies || [];
            setCurrencies(list);

            if (data.journal_categories && Array.isArray(data.journal_categories) && data.journal_categories.length > 0) {
                setCategories(data.journal_categories);
            }

            // Auto-select currency in edit mode
            if (defaultCurrencyId && list.length > 0) {
                const match = list.find(c => String(c.id) === String(defaultCurrencyId));
                if (match) setFormData(prev => ({ ...prev, default_currency: match.id, default_currency_name: match.name }));
            }
        } catch (err) {
            showAlert?.(err.message || 'Failed to load currencies', 'danger');
            setCurrencies([]);
        } finally {
            setLoadingCurrencies(false);
        }
    };

    // ── Form handlers ─────────────────────────────────────────────────────────
    const handleChange = ( name, value) => {
        // const { name, value } = e.target;

        if (name === 'default_currency') {
            const selected = currencies.find(c => String(c.id) === String(value));
            setFormData(prev => ({
                ...prev,
                default_currency:      value,
                default_currency_name: selected?.name || '',
            }));
            return;
        }

        setFormData(prev => ({ ...prev, [name]: value }));

        // When company changes in create mode, reset currency and re-fetch
        if (name === 'company' && mode === 'create') {
            setFormData(prev => ({ ...prev, company: value, default_currency: '', default_currency_name: '' }));
            fetchCurrencies(value);
        }
    };

    // ── Required fields handlers ──────────────────────────────────────────────
    const addField    = () => setRequiredFields(p => [...p, { ...EMPTY_FIELD }]);
    const removeField = (i) => setRequiredFields(p => p.filter((_, idx) => idx !== i));
    const updateField = (i, key, val) =>
        setRequiredFields(p => p.map((f, idx) =>
            idx !== i ? f : key === 'type' ? { ...f, type: val, value: '' } : { ...f, [key]: val }
        ));

    const validateFields = (fields) => {
        const names = fields.map(f => f.name.trim());
        for (let i = 0; i < fields.length; i++) {
            const { name, type, value } = fields[i];
            let msg = '';
            if (!name.trim()) msg = `Field #${i + 1} has an empty name.`;
            else if (names.indexOf(name.trim()) !== i) msg = `Duplicate field name: "${name.trim()}"`;
            else if (value === '' || value === null || value === undefined) msg = `"${name}" value cannot be empty.`;
            else if (type === 'int'   && !/^-?\d+$/.test(String(value).trim())) msg = `"${name}" must be a whole number.`;
            else if (type === 'float' && isNaN(parseFloat(String(value))))       msg = `"${name}" must be a valid number.`;
            if (msg) {
                setRequiredFieldError(msg);
                setTimeout(() => setRequiredFieldError(''), 3000);
                return false;
            }
        }
        return true;
    };

    const buildRequiredFieldPayload = () => {
        if (!validateFields(requiredFields)) return null;
        const required_fields = {};
        const required_fields_values = {};
        requiredFields.forEach(({ name, type, value }) => {
            if (name.trim()) {
                required_fields[name.trim()]        = type;
                required_fields_values[name.trim()] = type === 'string' ? value : Number(value);
            }
        });
        return { required_fields, required_fields_values };
    };

    // ── Submit ────────────────────────────────────────────────────────────────
    const handleSubmit = (e) => {
        e.preventDefault();
        const fieldPayload = buildRequiredFieldPayload();
        if (!fieldPayload) return;

        const submitData = {
            company:                formData.company,
            name:                   formData.name,
            category:               (formData.type || '').toUpperCase(),
            default_currency:       formData.default_currency,
            required_fields:        fieldPayload.required_fields,
            required_fields_values: fieldPayload.required_fields_values,
        };

        // Fix: was `!convertedData.required_fields` which is always false for an object
        if (Object.keys(fieldPayload.required_fields).length === 0) {
            submitData.required_fields        = null;
            submitData.required_fields_values = {};
        }

        // Code + prefix are auto-generated; never send on edit
        if (mode === 'edit') {
            delete submitData.code;
            delete submitData.sequence_prefix;
        }

        onSave(submitData);
    };

    useEffect(()=>{
        if(error) window.scrollTo({ top: 0, behavior: 'smooth' });
    },[error])

    // ─── Derived ──────────────────────────────────────────────────────────────
    const isReadOnly         = mode === 'view';
    const isCurrencyDisabled = isReadOnly || !formData.company || loadingCurrencies;

    const TITLE_MAP = {
        create: { icon: 'solar:add-circle-broken',  label: 'Create Voucher Type' },
        edit:   { icon: 'solar:pen-2-broken',        label: 'Edit Voucher Type' },
        view:   { icon: 'solar:eye-broken',          label: 'View Voucher Details' },
    };
    const { icon: titleIcon, label: titleLabel } = TITLE_MAP[mode] ?? TITLE_MAP.view;

    // ─── Render ───────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={titleIcon} className="me-2" />
                    {titleLabel}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {error}
                        </Alert>
                    )}
                    {utilsLoading && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Loading data…
                        </Alert>
                    )}

                    <Row className="g-3">
                        {/* Company */}
                        <Col md={12}>
                            <div>
                                <CompanyFilter
                                    name="company"
                                    options={companies}
                                    value={formData.company}
                                    onChange={(e) => handleChange('company', e.target.value)}
                                    disabled={isReadOnly || mode === 'edit'}
                                    required
                                    isClearable={false}
                                    showIcon={false}
                                    className="w-100"
                                />
                                <Form.Text className="text-warning d-flex align-items-center gap-1 mt-1 fs-12">
                                    <IconifyIcon icon="solar:danger-triangle-broken" />
                                    Company cannot be changed after creation
                                </Form.Text>
                            </div>
                        </Col>

                        {/* Name */}
                        <Col md={mode === 'view' ? 6 : 12}>
                            <Form.Group>
                                <Form.Label>Voucher Type Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    name="name" value={formData.name} onChange={(e) => handleChange(e.target.name, e.target.value)}
                                    required disabled={isReadOnly}
                                    placeholder="e.g., General Voucher, Sales Voucher"
                                />
                            </Form.Group>
                        </Col>

                        {/* Code (view only) */}
                        {mode === 'view' && (
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Voucher Type Code</Form.Label>
                                    <Form.Control value={formData.code || 'Auto-generated'} disabled />
                                    <Form.Text className="text-muted">Auto-generated by system</Form.Text>
                                </Form.Group>
                            </Col>
                        )}

                        {/* Type */}
                        <Col md={6}>
                            <UniversalSearchableDropdown
                                label="Type"
                                name="type"
                                required
                                disabled={isReadOnly}
                                options={categories}
                                value={formData.type}
                                placeholder="Select Type"
                                onChange={(e) => handleChange('type', e.target.value)}
                                isClearable={false}
                                showIcon={false}
                            />
                        </Col>

                        {/* Currency */}
                        <Col md={6}>
                            {mode === 'view' ? (
                                <Form.Group>
                                    <Form.Label>Default Currency <span className="text-danger">*</span></Form.Label>
                                    <Form.Control value={formData.default_currency_name || 'N/A'} disabled />
                                </Form.Group>
                            ) : (
                                <div>
                                    <UniversalSearchableDropdown
                                        label="Default Currency"
                                        name="default_currency"
                                        required
                                        disabled={isCurrencyDisabled}
                                        loading={loadingCurrencies}
                                        options={currencies}
                                        value={formData.default_currency}
                                        valueKey="id"
                                        labelKey={(c) => `${c.code} – ${c.name}`}
                                        placeholder={
                                            !formData.company
                                                ? 'Select company first'
                                                : loadingCurrencies
                                                ? 'Loading currencies…'
                                                : 'Select Currency'
                                        }
                                        onChange={(e) => handleChange('default_currency', e.target.value)}
                                        isClearable={false}
                                        showIcon={false}
                                    />
                                    <Form.Text className="text-muted d-block mt-1">
                                        {!formData.company && 'Select a company to load currencies'}
                                        {formData.company && !loadingCurrencies && currencies.length === 0 && 'No currencies found for this company'}
                                    </Form.Text>
                                </div>
                            )}
                        </Col>

                        {/* Sequence prefix (view only, if set) */}
                        {mode === 'view' && formData.sequence_prefix && (
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label>Sequence Prefix</Form.Label>
                                    <Form.Control value={formData.sequence_prefix} disabled />
                                    <Form.Text className="text-muted">Used for document number generation</Form.Text>
                                </Form.Group>
                            </Col>
                        )}

                        {/* Additional / Required Fields */}
                        <Col md={12}>
                            <Form.Group>
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                    <Form.Label className={requiredFieldError ? 'mb-0' : 'mb-2'}>
                                        <div>
                                            Additional Fields
                                            <span className="text-muted ms-1" style={{ fontSize: '0.8rem' }}>(optional)</span>
                                        </div>
                                        {requiredFieldError && <span className="text-danger small">{requiredFieldError}</span>}
                                    </Form.Label>
                                    {!isReadOnly && (
                                        <AppButton variant="outline-primary" size="sm" onClick={addField}
                                            className="d-flex align-items-center gap-1">
                                            <IconifyIcon icon="solar:add-circle-broken" /> Add Field
                                        </AppButton>
                                    )}
                                </div>

                                {requiredFields.length === 0 ? (
                                    <div className="text-muted text-center py-3 border rounded bg-light" style={{ fontSize: '0.85rem' }}>
                                        {isReadOnly
                                            ? 'No additional fields defined.'
                                            : 'No fields added. Click "Add Field" to define custom data fields.'}
                                    </div>
                                ) : requiredFields.map((field, i) => (
                                    <div key={i} className="d-flex gap-2 align-items-center mb-2">
                                        <Form.Control
                                            placeholder="Field name *" value={field.name}
                                            onChange={e => updateField(i, 'name', e.target.value)}
                                            disabled={isReadOnly} style={{ flex: 2 }}
                                        />
                                        <div style={{ flex: 2 }}>
                                            <UniversalSearchableDropdown
                                                value={field.type}
                                                options={FIELD_TYPES}
                                                onChange={e => updateField(i, 'type', e.target.value)}
                                                disabled={isReadOnly}
                                                isClearable={false}
                                                showIcon={false}
                                            />
                                        </div>
                                        <Form.Control
                                            type={field.type === 'string' ? 'text' : 'number'}
                                            step={field.type === 'float' ? 'any' : undefined}
                                            placeholder={field.type === 'int' ? 'e.g. 100' : field.type === 'float' ? 'e.g. 10.5' : 'e.g. Value'}
                                            value={field.value} onChange={e => updateField(i, 'value', e.target.value)}
                                            disabled={isReadOnly} style={{ flex: 2 }}
                                            onWheel={(e) => e.target.blur()}
                                        />
                                        {!isReadOnly && (
                                            <AppButton variant="outline-danger" size="sm" onClick={() => removeField(i)}
                                                className="px-2" title="Remove field">
                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                            </AppButton>
                                        )}
                                    </div>
                                ))}

                                {requiredFields.length > 0 && !isReadOnly && (
                                    <Form.Text className="text-muted">
                                        Each field name must be unique. Values must match the selected type.
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>

                    {mode !== 'view' && (
                        <Alert variant="info" className="mb-0 mt-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            <small>
                                <strong>Note:</strong> Voucher code and sequence prefix are auto-generated by the system.
                                {!formData.company && ' Please select a company to enable currency selection.'}
                            </small>
                        </Alert>
                    )}
                </Modal.Body>

                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
                        {mode === 'view' ? 'Close' : 'Cancel'}
                    </AppButton>
                    {mode !== 'view' && (
                        <AppButton variant="primary" type="submit" disabled={submitting || utilsLoading || loadingCurrencies}>
                            {submitting
                                ? <><IconifyIcon icon="solar:refresh-broken" className="" /> Saving…</>
                                : <><IconifyIcon icon="solar:diskette-broken" className="" /> Save Voucher Type</>
                            }
                        </AppButton>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default JournalModal;