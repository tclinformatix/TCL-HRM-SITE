import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { utilsApi } from '../utils/journalApi';

const JournalModal = ({
    show,
    mode,
    journal,
    onHide,
    onSave,
    submitting,
    error,
    preselectedCompany,
    companies = [],
    journalCategories = [],
    utilsLoading = false
}) => {
    const [formData, setFormData] = useState({
        company: '',
        name: '',
        code: '',
        type: 'General',
        default_currency: '',
        default_currency_name: '',
        sequence_prefix: '',
        required_fields: {},
        required_fields_values: {}
    });

    const [currencies, setCurrencies] = useState([]);
    const [loadingCurrencies, setLoadingCurrencies] = useState(false);
    const [requiredFields, setRequiredFields] = useState([]); //{ name: '', type: 'string', value: '' }
    const [requiredFieldError, setRequiedFieldError] = useState('');

    // Populate form when editing or viewing
    useEffect(() => {
        if (!show) return;

        if (journal && mode !== 'create') {
            const categoryTitleCase = journal.category
                ? journal.category.charAt(0) + journal.category.slice(1).toLowerCase()
                : 'General';

            setFormData({
                company: journal.company || '',
                name: journal.name || '',
                code: journal.code || '',
                type: categoryTitleCase,
                default_currency: journal.default_currency || '',
                default_currency_name: journal.default_currency_name || '',
                sequence_prefix: journal.sequence_prefix || '',
                required_fields: journal.required_fields || {},
                required_fields_values: journal.required_fields_values || {}
            });

            const loadedFields = Object.entries(journal.required_fields || {}).map(([name, type]) => ({
                name,
                type,
                value: String(journal.required_fields_values?.[name] ?? '')
            }));
            setRequiredFields(loadedFields);

            // Only fetch currencies in edit mode, not view mode
            if (mode === 'edit' && journal.company) {
                fetchCompanyCurrencies(journal.company, journal.default_currency);
            }
        } else if (mode === 'create') {
            setFormData({
                company: preselectedCompany || '',
                name: '',
                code: '',
                type: 'General',
                default_currency: '',
                default_currency_name: '',
                sequence_prefix: '',
                required_fields: {},
                required_fields_values: {}
            });

            setRequiredFields([]);

            if (preselectedCompany) {
                fetchCompanyCurrencies(preselectedCompany);
            }
        }
    }, [journal, mode, show, preselectedCompany]);

    const fetchCompanyCurrencies = async (companyId, defaultCurrencyId = null) => {
        if (!companyId) {
            setCurrencies([]);
            return;
        }

        setLoadingCurrencies(true);
        try {
            const data = await utilsApi.getCompanyCurrencies(companyId);
            // Backend returns 'company_currency' array
            const currencyList = data.company_currency || data.currencies || data || [];
            setCurrencies(currencyList);

            // Set default currency if provided (for edit mode)
            if (defaultCurrencyId && currencyList.length > 0) {
                const matchingCurrency = currencyList.find(curr => curr.id === defaultCurrencyId);
                if (matchingCurrency) {
                    setFormData(prev => ({
                        ...prev,
                        default_currency: matchingCurrency.id,
                        default_currency_name: matchingCurrency.name
                    }));
                }
            }
        } catch (error) {
            console.error('Error fetching company currencies:', error);
            setCurrencies([]);
        } finally {
            setLoadingCurrencies(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const convertedData = syncRequiredFieldToFormData();
        if(!convertedData) return;

        const submitData = {
            company: formData.company,
            name: formData.name,
            category: formData.type.toUpperCase(),
            default_currency: formData.default_currency,
            required_fields: convertedData.required_fields,
            required_fields_values: convertedData.required_fields_values
        };

        if(!convertedData.required_fields && convertedData.required_fields.length === 0){
            submitData.required_fields = null;
            submitData.required_fields_values = {};
        }

        if (mode === 'edit') {
            delete submitData.code;
            delete submitData.sequence_prefix;
        }

        onSave(submitData);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        if (name === 'default_currency') {
            // Find currency name when currency is selected
            const selected = currencies.find(c => c.id === parseInt(value));
            setFormData(prev => ({
                ...prev,
                default_currency: value,
                default_currency_name: selected ? selected.name : ''
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }

        // When company changes, fetch its currencies
        if (name === 'company' && mode === 'create') {
            setFormData(prev => ({
                ...prev,
                default_currency: '',
                default_currency_name: ''
            }));
            fetchCompanyCurrencies(value);
        }
    };

    //---------------------------Event Handlers for Required Fields --------------------------------------------------------------

    const addRequiredField = ()=>{
        setRequiredFields(prev => [...prev, {name: '', type: 'string', value: ''}]);
    }

    const removeRequiredField = (index) => {
        setRequiredFields(prev => prev.filter((_, i) => i != index));
    }

    const updateRequiredField = (index, key, val) => {
        setRequiredFields(prev => prev.map((p, i)=>{
            if(i !== index) return p;
            return (key === 'type')? { ...p, [key]: val, value: ''}: { ...p, [key]: val};
        }))
    }

    // Field Validation
    const validateRequiredFields = (fields) => {
        const names = fields.map(f => f.name.trim());
        let error = '';
        for (let i = 0; i < fields.length; i++) {
            const { name, type, value } = fields[i];
            if (!name.trim()) error = `Field #${i + 1} has an empty name.`;
            else if (names.indexOf(name.trim()) !== i) error = `Duplicate field name: "${name.trim()}"`;
            else if (value === '' || value === null || value === undefined) error = `"${name}" value cannot be empty.`;
            else if (type === 'int' && !/^-?\d+$/.test(String(value).trim())) error = `"${name}" must be a whole number.`;
            else if (type === 'float' && isNaN(parseFloat(String(value)))) error = `"${name}" must be a valid number.`;
        }
        
        if(error === '') return true;
        setRequiedFieldError(error);
        setTimeout(()=>setRequiedFieldError(''), 3000);

        return false;
    };

    //Convert Field to Form Data
    const syncRequiredFieldToFormData = ()=>{
        const isValid = validateRequiredFields(requiredFields);
        if(!isValid) return null

        const required_fields = {};
        const required_fields_values = {};

        requiredFields.forEach(({name, type, value}) => {
            if(name.trim()){
                required_fields[name.trim()] = type;
                required_fields_values[name.trim()] = type === 'string' ? value : Number(value);
            }
        });

        return {required_fields, required_fields_values}
    }

    const isReadOnly = mode === 'view';
    const isCurrencyDisabled = isReadOnly || !formData.company || loadingCurrencies;

    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon
                        icon={mode === 'create' ? 'solar:add-circle-broken' : mode === 'edit' ? 'solar:pen-2-broken' : 'solar:eye-broken'}
                        className="me-2"
                    />
                    {mode === 'create' && 'Create Journal'}
                    {mode === 'edit' && 'Edit Journal'}
                    {mode === 'view' && 'View Journal Details'}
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
                            Loading data...
                        </Alert>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Company <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="company"
                                    value={formData.company}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly || mode === 'edit'}
                                >
                                    <option value="">Select Company</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.company_name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    Company cannot be changed after creation
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        <Col md={mode === 'view' ? 6 : 12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Journal Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly}
                                    placeholder="e.g., General Journal, Sales Journal"
                                />
                            </Form.Group>
                        </Col>

                        {mode === 'view' && (
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Journal Code</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.code || 'Auto-generated'}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Auto-generated by system
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        )}

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Journal Type <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    name="type"
                                    value={formData.type}
                                    onChange={handleChange}
                                    required
                                    disabled={isReadOnly}
                                >
                                    {journalCategories.map(category => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Default Currency <span className="text-danger">*</span>
                                </Form.Label>
                                {mode === 'view' ? (
                                    <Form.Control
                                        type="text"
                                        value={formData.default_currency_name || 'N/A'}
                                        disabled
                                    />
                                ) : (
                                    <Form.Select
                                        name="default_currency"
                                        value={formData.default_currency}
                                        onChange={handleChange}
                                        required
                                        disabled={isCurrencyDisabled}
                                    >
                                        <option value="">
                                            {!formData.company
                                                ? 'Select company first'
                                                : loadingCurrencies
                                                    ? 'Loading currencies...'
                                                    : 'Select Currency'}
                                        </option>
                                        {currencies.map(currency => (
                                            <option key={currency.id} value={currency.id}>
                                                {currency.code} - {currency.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                )}
                                <Form.Text className="text-muted">
                                    {!formData.company && mode !== 'view' && 'Select a company to load currencies'}
                                    {formData.company && currencies.length === 0 && !loadingCurrencies && mode !== 'view' && 'No currencies found for this company'}
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        {mode === 'view' && formData.sequence_prefix && (
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Sequence Prefix</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.sequence_prefix}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Used for document number generation
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        )}

                        <Col>
                            <Form.Group className="mb-3">
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                    <Form.Label className={requiredFieldError!==''? "mb-0" : "mb-2"}>
                                        <div>
                                            Additional Fields
                                            <span className="text-muted ms-1" style={{ fontSize: '0.8rem' }}>
                                                (optional)
                                            </span>
                                        </div>
                                        {requiredFieldError!=='' && <span className='text-danger'>{requiredFieldError}</span>}
                                    </Form.Label>
                                    
                                    {!isReadOnly && (
                                        <Button
                                            variant="outline-primary"
                                            size="sm"
                                            onClick={addRequiredField}
                                            className="d-flex align-items-center gap-1"
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" />
                                            Add Field
                                        </Button>
                                    )}
                                </div>

                                {requiredFields.length === 0 && (
                                    <div className="text-muted text-center py-3 border rounded bg-light" style={{ fontSize: '0.85rem' }}>
                                        {isReadOnly ? 'No additional fields defined.' : 'No fields added. Click "Add Field" to define custom data fields.'}
                                    </div>
                                )}

                                {requiredFields.map((field, index) => (
                                    <div key={index} className="d-flex gap-1 align-items-start mb-2">
                                        {/* Field Name */}
                                        <Form.Control
                                            type="text"
                                            placeholder="Field name *"
                                            value={field.name}
                                            onChange={e => updateRequiredField(index, 'name', e.target.value)}
                                            disabled={isReadOnly}
                                            style={{ flex: 2 }}
                                        />

                                        {/* Field Type */}
                                        <Form.Select
                                            value={field.type}
                                            onChange={e => updateRequiredField(index, 'type', e.target.value)}
                                            disabled={isReadOnly}
                                            style={{ flex: 2 }}
                                        >
                                            <option value="string">Text</option>
                                            <option value="int">Integer Number</option>
                                            <option value="float">Decimal Number</option>
                                        </Form.Select>

                                        {/* Field Value */}
                                        <Form.Control
                                            type={field.type === 'string' ? 'text' : 'number'}
                                            step={field.type === 'float' ? 'any' : undefined}
                                            placeholder={
                                                field.type === 'int' ? 'e.g. 100'
                                                : field.type === 'float' ? 'e.g. 10.5'
                                                : 'e.g. Value'
                                            }
                                            value={field.value}
                                            onChange={e => updateRequiredField(index, 'value', e.target.value)}
                                            disabled={isReadOnly}
                                            style={{ flex: 2 }}
                                        />

                                        {/* Remove */}
                                        {!isReadOnly && (
                                            <Button
                                                variant="outline-danger"
                                                size="sm"
                                                onClick={() => removeRequiredField(index)}
                                                className="px-2"
                                                title="Remove field"
                                            >
                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                            </Button>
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
                                <strong>Note:</strong> Journal code and sequence prefix are auto-generated by the system.
                                {!formData.company && ' Please select a company to enable currency selection.'}
                            </small>
                        </Alert>
                    )}
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>
                        {mode === 'view' ? 'Close' : 'Cancel'}
                    </Button>
                    {mode !== 'view' && (
                        <Button variant="primary" type="submit" disabled={submitting || utilsLoading || loadingCurrencies}>
                            {submitting ? (
                                <>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                    Save Journal
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default JournalModal;