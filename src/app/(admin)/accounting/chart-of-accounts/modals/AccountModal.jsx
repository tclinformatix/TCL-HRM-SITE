import { useState, useEffect } from 'react';
import { Modal, Button, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { accountApi } from '../utils/accountApi';


const AccountModal = ({ show, mode, account, parentAccount, utilityData, companyId, onHide, onSave, submitting, error, uiPermissions }) => {
    // Form State
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        account_type: '',
        normal_balance: 'DEBIT',
        parent: '',
        description: '',
        is_active: true,
        company: '',
        coa_entity_type: '',
        coa_entity_id: '',
    });

    const [loadingCode, setLoadingCode] = useState(false);
    const [loadingEntityIds, setLoadingEntityIds] = useState(false);
    const [coaEntityIds, setCoaEntityIds] = useState([]);

    const [validationErrors, setValidationErrors] = useState({});
    const [modalError, setModalError] = useState('');

    // Check if COA type is multiple
    const isMultiCOA = utilityData?.coa_type === 'MULTIPLE';
    const coaEntityType = utilityData?.coa_entity_type; // e.g., "LOCATION"

    // Fetch COA Entity IDs when entity type changes
    useEffect(() => {
        const fetchCoaEntityIds = async () => {
            if (isMultiCOA && coaEntityType && companyId) {
                try {
                    setLoadingEntityIds(true);
                    const data = await accountApi.getCoaEntityIds(companyId, coaEntityType);
                    // Ensure we always set an array
                    const entityList = Array.isArray(data?.data) ? data.data : [];
                    setCoaEntityIds(entityList);
                } catch (error) {
                    console.error('Failed to fetch COA entity IDs:', error);
                    setCoaEntityIds([]);
                } finally {
                    setLoadingEntityIds(false);
                }
            } else {
                setCoaEntityIds([]);
            }
        };

        fetchCoaEntityIds();
    }, [coaEntityType, isMultiCOA, companyId]);

    // Reset form when modal opens/closes
    useEffect(() => {
        if (show) {
            if (mode === 'create') {
                // Fetch auto-generated code
                const fetchCode = async () => {
                    try {
                        setLoadingCode(true);
                        const parentId = parentAccount?.id || null;
                        setFormData({
                            code: '',
                            name: '',
                            account_type: parentAccount?.account_type || '', // Inherit from parent
                            normal_balance: 'DEBIT',
                            parent: parentAccount?.id || '',
                            description: '',
                            is_active: true,
                            company: companyId || '',
                            // Inherit from parent if creating child account
                            coa_entity_type: parentAccount?.coa_entity_type || coaEntityType || '',
                            coa_entity_id: parentAccount?.coa_entity_id || '',
                        });
                    } catch (error) {
                        console.error('Failed to fetch generated code:', error);
                        setFormData({
                            code: '',
                            name: '',
                            account_type: parentAccount?.account_type || '', // Inherit from parent
                            normal_balance: 'DEBIT',
                            parent: parentAccount?.id || '',
                            description: '',
                            is_active: true,
                            company: companyId || '',
                            coa_entity_type: parentAccount?.coa_entity_type || '',
                            coa_entity_id: parentAccount?.coa_entity_id || '',
                        });
                    } finally {
                        setLoadingCode(false);
                    }
                };
                fetchCode();
            } else if (account) {
                setFormData({
                    code: account.code || '',
                    name: account.name || '',
                    account_type: account.account_type || '',
                    normal_balance: account.normal_balance || 'DEBIT',
                    parent: account.parent || '',
                    description: account.description || '',
                    is_active: account.is_active !== undefined ? account.is_active : true,
                    company: account.company || companyId || '',
                    coa_entity_type: account.coa_entity_type || '',
                    coa_entity_id: account.coa_entity_id || '',
                });
            }
            setValidationErrors({});
            setModalError('');
        }
    }, [show, mode, account, parentAccount, companyId, coaEntityType]);

    // Validation
    const validateForm = () => {
        const errors = {};

        // Only validate code if not in create mode
        if (mode !== 'create') {
            if (!formData.code.trim()) {
                errors.code = 'Account code is required';
            } else if (formData.code.length > 20) {
                errors.code = 'Code must be 20 characters or less';
            }
        }

        if (!formData.name.trim()) {
            errors.name = 'Account name is required';
        } else if (formData.name.length > 255) {
            errors.name = 'Name must be 255 characters or less';
        }

        if (!formData.account_type) {
            errors.account_type = 'Account type is required';
        }

        if (!formData.normal_balance) {
            errors.normal_balance = 'Balance type is required';
        }

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        // Validate COA Entity fields if COA type is multiple
        if (isMultiCOA) {
            if (!formData.coa_entity_id) {
                errors.coa_entity_id = 'COA entity ID is required';
            }
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleChange = (field, value) => {
        setFormData(prev => {
            const newData = { ...prev, [field]: value };

            // Reset coa_entity_id when coa_entity_type changes
            if (field === 'coa_entity_type') {
                newData.coa_entity_id = '';
            }

            return newData;
        });

        // Clear error for this field
        if (validationErrors[field]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setModalError('');

        if (!validateForm()) {
            return;
        }

        // Prepare data - remove parent if empty string
        const submitData = {
            ...formData,
            parent: formData.parent || null,
        };

        // Remove COA fields if not multi-COA
        if (!isMultiCOA) {
            delete submitData.coa_entity_type;
            delete submitData.coa_entity_id;
        }

        onSave(submitData);
    };

    const isReadOnly = mode === 'view';
    const modalTitle = mode === 'create'
        ? (parentAccount ? `Add Child Account under "${parentAccount.name}"` : 'Add Account')
        : mode === 'edit' ? 'Edit Account' : 'Account Details';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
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
                    {error && (
                        <Alert variant="danger" dismissible closeButton>
                            {error}
                        </Alert>
                    )}

                    {loadingCode && (
                        <Alert variant="info">
                            <Spinner animation="border" size="sm" className="me-2" />
                            Generating account code...
                        </Alert>
                    )}

                    {parentAccount && mode === 'create' && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Creating child account under: <strong>{parentAccount.code} - {parentAccount.name}</strong>
                        </Alert>
                    )}

                    <Row>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Account Code {mode !== 'create' && <span className="text-danger">*</span>}
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder={mode === 'create' ? 'Auto-generated' : 'Account code'}
                                    value={formData.code}
                                    onChange={(e) => handleChange('code', e.target.value)}
                                    isInvalid={!!validationErrors.code}
                                    disabled={mode === 'create' || mode === 'view' || (mode === 'edit' && !uiPermissions?.canEditAccountCode)}
                                    maxLength={20}
                                    required={mode !== 'create'}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.code}
                                </Form.Control.Feedback>
                                <Form.Text className="text-muted">
                                    {mode === 'create'
                                        ? 'Account code will be auto-generated'
                                        : mode === 'edit' && uiPermissions?.canEditAccountCode
                                            ? 'You can edit the account code'
                                            : 'Account code cannot be changed'
                                    }
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        <Col md={8}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Account Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., Cash in Hand, Accounts Payable"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    isInvalid={!!validationErrors.name}
                                    disabled={isReadOnly}
                                    maxLength={255}
                                    required
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.name}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Account Type <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.account_type}
                                    onChange={(e) => handleChange('account_type', e.target.value)}
                                    isInvalid={!!validationErrors.account_type}
                                    disabled={isReadOnly || (mode === 'create' && parentAccount) || (mode === 'edit' && account?.parent)}
                                    required
                                >
                                    <option value="">Select Type</option>
                                    {utilityData?.account_types?.map(type => (
                                        <option key={type} value={type.toUpperCase()}>
                                            {type}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.account_type}
                                </Form.Control.Feedback>
                                {((mode === 'create' && parentAccount) || (mode === 'edit' && account?.parent)) && (
                                    <Form.Text className="text-muted">
                                        Inherited from parent account (cannot be changed)
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Balance Type <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Select
                                    value={formData.normal_balance}
                                    onChange={(e) => handleChange('normal_balance', e.target.value)}
                                    isInvalid={!!validationErrors.normal_balance}
                                    disabled={isReadOnly}
                                    required
                                >
                                    <option value="DEBIT">Debit</option>
                                    <option value="CREDIT">Credit</option>
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.normal_balance}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* COA Entity Fields - Only show for Multi-COA */}
                    {isMultiCOA && (
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        COA Entity Type
                                    </Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={coaEntityType || 'N/A'}
                                        disabled
                                        readOnly
                                    />
                                    <Form.Text className="text-muted">
                                        Entity type: {coaEntityType}
                                    </Form.Text>
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        {coaEntityType} <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Select
                                        value={formData.coa_entity_id}
                                        onChange={(e) => handleChange('coa_entity_id', e.target.value)}
                                        isInvalid={!!validationErrors.coa_entity_id}
                                        disabled={isReadOnly || loadingEntityIds || (mode === 'create' && parentAccount) || (mode === 'edit')}
                                        required
                                    >
                                        <option value="">
                                            {loadingEntityIds
                                                ? 'Loading...'
                                                : `Select ${coaEntityType}`}
                                        </option>
                                        {Array.isArray(coaEntityIds) && coaEntityIds.map(entity => (
                                            <option key={entity.id} value={entity.id}>
                                                {entity.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {validationErrors.coa_entity_id}
                                    </Form.Control.Feedback>
                                    {((mode === 'create' && parentAccount) || (mode === 'edit' && account?.parent)) && (
                                        <Form.Text className="text-muted">
                                            Inherited from parent account (cannot be changed)
                                        </Form.Text>
                                    )}
                                    {loadingEntityIds && (
                                        <Form.Text className="text-muted">
                                            <Spinner animation="border" size="sm" className="me-1" />
                                            Loading...
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>
                    )}

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Optional description for this account"
                                    value={formData.description}
                                    onChange={(e) => handleChange('description', e.target.value)}
                                    disabled={isReadOnly}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    label="Active Account"
                                    checked={formData.is_active}
                                    onChange={(e) => handleChange('is_active', e.target.checked)}
                                    disabled={isReadOnly}
                                />
                                <Form.Text className="text-muted">
                                    Inactive accounts cannot be used in transactions
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Info Box */}
                    <Alert variant="info" className="mb-0">
                        <div className="d-flex align-items-start">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                            <div>
                                <strong>Guidelines:</strong>
                                <ul className="mb-0 mt-1">
                                    <li>Account codes should be unique within the company</li>
                                    <li>Use a hierarchical numbering system (e.g., 1000, 1100, 1110)</li>
                                    <li>Asset and Expense accounts typically have DEBIT balance</li>
                                    <li>Liability, Equity, and Revenue accounts typically have CREDIT balance</li>
                                    <li>Child accounts inherit properties from parent accounts</li>
                                    {isMultiCOA && (
                                        <li>COA Entity Type and ID are required for multi-COA setup</li>
                                    )}
                                </ul>
                            </div>
                        </div>
                    </Alert>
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
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {mode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {mode === 'create' ? 'Create Account' : 'Update Account'}
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default AccountModal;