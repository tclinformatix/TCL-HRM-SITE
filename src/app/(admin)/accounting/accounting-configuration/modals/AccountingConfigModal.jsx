import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert, Accordion } from 'react-bootstrap';
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { currencyApi, accountingUtilityApi } from '../utils/accountingConfigApi';

const AccountingConfigModal = ({
    show,
    mode,
    config,
    onHide,
    onSave,
    submitting,
    companyId
}) => {
    // Form State
    const [formData, setFormData] = useState({
        coa_type: 'SINGLE',
        coa_entity_type: '',
        sync_depth: 0,
        code_format: 'HIERARCHICAL',
        spacing_strategy: 'INTELLIGENT',
        max_hierarchy_depth: 5,
        allow_transactions_on_header: false,
        enforce_parent_type_match: true,
        fiscal_year_start_month: 1,
        fiscal_year_start_day: 1,
        currency: '',
        enable_multi_currency: false,
        industry_template: '',
    });

    const [validationErrors, setValidationErrors] = useState({});
    const [modalError, setModalError] = useState('');
    const [currencies, setCurrencies] = useState([]);
    const [entityTypes, setEntityTypes] = useState([]);

    // Fetch currencies
    useEffect(() => {
        const fetchData = async () => {
            try {
                const [currenciesData, utilsData] = await Promise.all([
                    currencyApi.getAll(companyId, 100, 1),
                    accountingUtilityApi.getUtils(companyId)
                ]);
                setCurrencies(currenciesData?.results || []);
                setEntityTypes(utilsData.entity_types || []); // Add this
            } catch (error) {
                console.error('Failed to fetch data:', error);
            }
        };
        if (show) {
            fetchData();
        }
    }, [show, companyId]);

    // Reset form when modal opens/closes
    useEffect(() => {
        if (show) {
            if (mode === 'create') {
                setFormData({
                    coa_type: 'SINGLE',
                    coa_entity_type: '',
                    sync_depth: 0,
                    code_format: 'HIERARCHICAL',
                    spacing_strategy: 'INTELLIGENT',
                    max_hierarchy_depth: 5,
                    allow_transactions_on_header: false,
                    enforce_parent_type_match: true,
                    fiscal_year_start_month: 1,
                    fiscal_year_start_day: 1,
                    currency: '',
                    enable_multi_currency: false,
                    industry_template: '',
                });
            } else if (config) {
                setFormData({
                    coa_type: config.coa_type || 'SINGLE',
                    coa_entity_type: config.coa_entity_type || '',
                    sync_depth: config.sync_depth || 0,
                    code_format: config.code_format || 'HIERARCHICAL',
                    spacing_strategy: config.spacing_strategy || 'INTELLIGENT',
                    max_hierarchy_depth: config.max_hierarchy_depth || 5,
                    allow_transactions_on_header: config.allow_transactions_on_header || false,
                    enforce_parent_type_match: config.enforce_parent_type_match !== undefined ? config.enforce_parent_type_match : true,
                    fiscal_year_start_month: config.fiscal_year_start_month || 1,
                    fiscal_year_start_day: config.fiscal_year_start_day || 1,
                    currency: config.currency || '',
                    enable_multi_currency: config.enable_multi_currency || false,
                    industry_template: config.industry_template || '',
                });
            }
            setValidationErrors({});
            setModalError('');
        }
    }, [show, mode, config]);

    // Validation
    const validateForm = () => {
        const errors = {};

        // COA validation
        if (formData.coa_type === 'MULTIPLE') {
            if (!formData.coa_entity_type) {
                errors.coa_entity_type = 'Entity type is required for Multiple COA';
            }
        }

        // Sync depth validation
        if (formData.sync_depth < 0 || formData.sync_depth > 10) {
            errors.sync_depth = 'Sync depth must be between 0 and 10';
        }

        // Hierarchy depth validation
        if (formData.max_hierarchy_depth < 2 || formData.max_hierarchy_depth > 10) {
            errors.max_hierarchy_depth = 'Max hierarchy depth must be between 2 and 10';
        }

        // Fiscal year validation
        if (formData.fiscal_year_start_month < 1 || formData.fiscal_year_start_month > 12) {
            errors.fiscal_year_start_month = 'Month must be between 1 and 12';
        }

        if (formData.fiscal_year_start_day < 1 || formData.fiscal_year_start_day > 31) {
            errors.fiscal_year_start_day = 'Day must be between 1 and 31';
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleChange = (field, value) => {
        let newFormData = {
 ...formData,
[field]: value 
};

        // If COA type is SINGLE, clear entity type and set sync_depth to 0
        if (field === 'coa_type' && value === 'SINGLE') {
            newFormData.coa_entity_type = '';
            newFormData.sync_depth = 0;
        }

        setFormData(newFormData);

        // Clear error for this field
        if (validationErrors[field]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setModalError('');

        if (!validateForm()) {
            return;
        }

        try {
            await onSave(formData);
        } catch (error) {
            setModalError(error.message || 'An error occurred while saving the configuration');
        }
    };

    const isReadOnly = mode === 'view';
    const modalTitle = mode === 'create' ? 'Create Accounting Configuration' : mode === 'edit' ? 'Edit Configuration' : 'Configuration Details';

    const entityTypeOptions = (entityTypes || []).map(([value, label]) => ({
        value,
        label,
    }));

    const currencyOptions = (currencies || []).map(currency => ({
        value: currency.id,
        label: `${currency.code} - ${currency.name}`,
    }));

    const codeFormatOptions = [
        {
 value: 'HIERARCHICAL',
label: 'Hierarchical (1000, 1100, 1110)' 
},
        {
 value: 'SEQUENTIAL',
label: 'Sequential (1000, 1001, 1002)' 
},
    ];

    const spacingStrategyOptions = [
        {
 value: 'SMALL',
label: 'Small Spacing (10)' 
},
        {
 value: 'MEDIUM',
label: 'Medium Spacing (100)' 
},
        {
 value: 'LARGE',
label: 'Large Spacing (1000)' 
},
        {
 value: 'INTELLIGENT',
label: 'Intelligent (Auto-adjust)' 
},
    ];

    const startMonthOptions = [
        {
 value: 1,
label: 'January' 
},
        {
 value: 2,
label: 'February' 
},
        {
 value: 3,
label: 'March' 
},
        {
 value: 4,
label: 'April' 
},
        {
 value: 5,
label: 'May' 
},
        {
 value: 6,
label: 'June' 
},
        {
 value: 7,
label: 'July' 
},
        {
 value: 8,
label: 'August' 
},
        {
 value: 9,
label: 'September' 
},
        {
 value: 10,
label: 'October' 
},
        {
 value: 11,
label: 'November' 
},
        {
 value: 12,
label: 'December' 
},
    ];

    return (
        <Modal show={show} onHide={onHide} size="xl" centered scrollable>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon
                        icon={mode === 'create' ? 'solar:add-circle-broken' : mode === 'edit' ? 'solar:pen-2-broken' : 'solar:eye-broken'}
                        className="me-2"
                    />
                    {modalTitle}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {modalError && (
                        <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                            {modalError}
                        </Alert>
                    )}

                    <Accordion defaultActiveKey="0">
                        {/* COA Setup Section */}
                        <Accordion.Item eventKey="0">
                            <Accordion.Header>
                                <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                Chart of Accounts Setup
                            </Accordion.Header>
                            <Accordion.Body>
                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>COA Type <span className="text-danger">*</span></Form.Label>
                                            <div>
                                                <Form.Check
                                                    inline
                                                    type="radio"
                                                    label="Single COA"
                                                    name="coa_type"
                                                    value="SINGLE"
                                                    checked={formData.coa_type === 'SINGLE'}
                                                    onChange={(e) => handleChange('coa_type', e.target.value)}
                                                    disabled={isReadOnly}
                                                />
                                                <Form.Check
                                                    inline
                                                    type="radio"
                                                    label="Multiple COA"
                                                    name="coa_type"
                                                    value="MULTIPLE"
                                                    checked={formData.coa_type === 'MULTIPLE'}
                                                    onChange={(e) => handleChange('coa_type', e.target.value)}
                                                    disabled={isReadOnly}
                                                />
                                            </div>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {formData.coa_type === 'MULTIPLE' && (
                                    <>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <UniversalSearchableDropdown
                                                        label="Entity Type"
                                                        required
                                                        options={entityTypeOptions}
                                                        value={formData.coa_entity_type}
                                                        onChange={(e) => handleChange('coa_entity_type', e.target.value)}
                                                        placeholder="Select Entity Type"
                                                        showIcon={false}
                                                        isInvalid={!!validationErrors.coa_entity_type}
                                                        disabled={isReadOnly}
                                                    />
                                                    {validationErrors.coa_entity_type && (
                                                        <div className="text-danger small mt-1">
                                                            {validationErrors.coa_entity_type}
                                                        </div>
                                                    )}
                                                </Form.Group>
                                            </Col>

                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Sync Depth</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        min="0"
                                                        max="10"
                                                        value={formData.sync_depth}
                                                        onChange={(e) => handleChange('sync_depth', parseInt(e.target.value))}
                                                        isInvalid={!!validationErrors.sync_depth}
                                                        disabled={isReadOnly}
                                                    />
                                                    <Form.Control.Feedback type="invalid">
                                                        {validationErrors.sync_depth}
                                                    </Form.Control.Feedback>
                                                    <Form.Text className="text-muted">
                                                        Hierarchy depth to sync with mother COA (0 = no sync)
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </>
                                )}
                            </Accordion.Body>
                        </Accordion.Item>

                        {/* Code Generation Section */}
                        <Accordion.Item eventKey="1">
                            <Accordion.Header>
                                <IconifyIcon icon="solar:code-broken" className="me-2" />
                                Code Generation Settings
                            </Accordion.Header>
                            <Accordion.Body>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <UniversalSearchableDropdown
                                                label="Code Format"
                                                options={codeFormatOptions}
                                                value={formData.code_format}
                                                onChange={(e) => handleChange('code_format', e.target.value)}
                                                placeholder="Select Code Format"
                                                showIcon={false}
                                                disabled={isReadOnly}
                                            />
                                        </Form.Group>
                                    </Col>

                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <UniversalSearchableDropdown
                                                label="Spacing Strategy"
                                                options={spacingStrategyOptions}
                                                value={formData.spacing_strategy}
                                                onChange={(e) => handleChange('spacing_strategy', e.target.value)}
                                                placeholder="Select Spacing Strategy"
                                                showIcon={false}
                                                disabled={isReadOnly}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Max Hierarchy Depth</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="2"
                                                max="10"
                                                value={formData.max_hierarchy_depth}
                                                onChange={(e) => handleChange('max_hierarchy_depth', parseInt(e.target.value))}
                                                isInvalid={!!validationErrors.max_hierarchy_depth}
                                                disabled={isReadOnly}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.max_hierarchy_depth}
                                            </Form.Control.Feedback>
                                            <Form.Text className="text-muted">
                                                Maximum allowed hierarchy depth (2-10)
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Accordion.Body>
                        </Accordion.Item>

                        {/* Account Settings Section */}
                        <Accordion.Item eventKey="2">
                            <Accordion.Header>
                                <IconifyIcon icon="solar:bill-list-broken" className="me-2" />
                                Account Settings
                            </Accordion.Header>
                            <Accordion.Body>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        label="Allow Transactions on Header Accounts"
                                        checked={formData.allow_transactions_on_header}
                                        onChange={(e) => handleChange('allow_transactions_on_header', e.target.checked)}
                                        disabled={isReadOnly}
                                    />
                                    <Form.Text className="text-muted">
                                        Allow direct transactions on header (parent) accounts
                                    </Form.Text>
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        label="Enforce Parent Type Match"
                                        checked={formData.enforce_parent_type_match}
                                        onChange={(e) => handleChange('enforce_parent_type_match', e.target.checked)}
                                        disabled={isReadOnly}
                                    />
                                    <Form.Text className="text-muted">
                                        Child accounts must have same type as parent
                                    </Form.Text>
                                </Form.Group>
                            </Accordion.Body>
                        </Accordion.Item>

                        {/* Fiscal Year Settings Section */}
                        <Accordion.Item eventKey="3">
                            <Accordion.Header>
                                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                Fiscal Year Settings
                            </Accordion.Header>
                            <Accordion.Body>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <UniversalSearchableDropdown
                                                label="Fiscal Year Start Month"
                                                options={startMonthOptions}
                                                value={formData.fiscal_year_start_month}
                                                onChange={(e) => handleChange('fiscal_year_start_month', parseInt(e.target.value))}
                                                placeholder="Select Month"
                                                showIcon={false}
                                                isInvalid={!!validationErrors.fiscal_year_start_month}
                                                disabled={isReadOnly}
                                            />
                                            {validationErrors.fiscal_year_start_month && (
                                                <div className="text-danger small mt-1">
                                                    {validationErrors.fiscal_year_start_month}
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>

                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Fiscal Year Start Day</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="1"
                                                max="31"
                                                value={formData.fiscal_year_start_day}
                                                onChange={(e) => handleChange('fiscal_year_start_day', parseInt(e.target.value))}
                                                isInvalid={!!validationErrors.fiscal_year_start_day}
                                                disabled={isReadOnly}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.fiscal_year_start_day}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Accordion.Body>
                        </Accordion.Item>

                        {/* Currency Settings Section */}
                        <Accordion.Item eventKey="4">
                            <Accordion.Header>
                                <IconifyIcon icon="solar:dollar-broken" className="me-2" />
                                Currency Settings
                            </Accordion.Header>
                            <Accordion.Body>
                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <UniversalSearchableDropdown
                                                label="Base Currency"
                                                options={currencyOptions}
                                                value={formData.currency}
                                                onChange={(e) => handleChange('currency', e.target.value)}
                                                placeholder="Select Currency"
                                                showIcon={false}
                                                disabled={isReadOnly}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        label="Enable Multi-Currency Support"
                                        checked={formData.enable_multi_currency}
                                        onChange={(e) => handleChange('enable_multi_currency', e.target.checked)}
                                        disabled={isReadOnly}
                                    />
                                    <Form.Text className="text-muted">
                                        Allow transactions in multiple currencies
                                    </Form.Text>
                                </Form.Group>
                            </Accordion.Body>
                        </Accordion.Item>

                        {/* Industry Template Section */}
                        <Accordion.Item eventKey="5">
                            <Accordion.Header>
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                                Industry Template
                            </Accordion.Header>
                            <Accordion.Body>
                                <Form.Group className="mb-3">
                                    <Form.Label>Industry Template (Optional)</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="e.g., Construction, Retail, Manufacturing"
                                        value={formData.industry_template}
                                        onChange={(e) => handleChange('industry_template', e.target.value)}
                                        disabled={isReadOnly}
                                        maxLength={50}
                                    />
                                    <Form.Text className="text-muted">
                                        Industry template used for initial COA setup
                                    </Form.Text>
                                </Form.Group>
                            </Accordion.Body>
                        </Accordion.Item>
                    </Accordion>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>
                        {isReadOnly ? 'Close' : 'Cancel'}
                    </Button>
                    {!isReadOnly && (
                        <Button
                            variant="primary"
                            type="submit"
                            disabled={submitting || Object.keys(validationErrors).length > 0}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="" />
                                    {mode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="" />
                                    {mode === 'create' ? 'Create Configuration' : 'Update Configuration'}
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default AccountingConfigModal;