'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const ItemManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('item-management', ['view', 'create', 'update', 'generate', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canGenerate: hasPermission('generate'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'generate', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'generate', 'delete']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // States
    const [items, setItems] = useState([]);
    const [stores, setStores] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showQRModal, setShowQRModal] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [qrLoading, setQrLoading] = useState(false);

    // Form states
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        brand: '',
        model: '',
        serial_number: '',
        store: '',
        category: '',
        quantity_available: '',
        total_quantity: '',
        is_active: true
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [storeFilter, setStoreFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // QR Code state
    const [qrCodeData, setQrCodeData] = useState(null);

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (isActive) => {
        return isActive ? 'success' : 'danger';
    };

    const getAvailabilityBadge = (available, total) => {
        if (available === 0) return 'danger';
        if (available < total * 0.3) return 'warning';
        return 'success';
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return 'Invalid Date';
        }
    };

    // API Functions
    const fetchStores = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/store/get-all-stores/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const stores = Array.isArray(data) ? data : (data.stores || data.results || data.data || []);
                setStores(stores.filter(store => store.is_active)); // Only active stores
                return stores;
            }
            throw new Error('Failed to fetch stores');
        } catch (error) {
            console.error('Error fetching stores:', error);
            showAlert('Failed to load stores', 'danger');
            return [];
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchCategories = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/category/get-all-category/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const categories = Array.isArray(data) ? data : (data.categories || data.results || data.data || []);
                setCategories(categories);
                return categories;
            }
            throw new Error('Failed to fetch categories');
        } catch (error) {
            console.error('Error fetching categories:', error);
            showAlert('Failed to load categories', 'danger');
            return [];
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchItems = useCallback(async () => {
        try {
            if (!storeFilter) {
                setItems([]);
                return;
            }

            let url = `${API_BASE_URL}/api/service_inventory/item/get-by-store/?store_id=${storeFilter}`;

            // Add filters
            const params = new URLSearchParams();
            if (categoryFilter) params.append('category_id', categoryFilter);
            if (searchTerm) params.append('search', searchTerm);

            if (params.toString()) {
                url += '&' + params.toString();
            }

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const items = Array.isArray(data) ? data : (data.items || data.results || data.data || []);
                setItems(items);
            } else {
                throw new Error('Failed to fetch items');
            }
        } catch (error) {
            console.error('Error fetching items:', error);
            showAlert('Failed to fetch items', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, storeFilter, categoryFilter, searchTerm, showAlert]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchStores(), fetchCategories()]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchStores, fetchCategories, showAlert]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [fetchInitialData, permissionsLoading, uiPermissions.canView]);

    useEffect(() => {
        if (storeFilter) {
            fetchItems();
        }
    }, [fetchItems, storeFilter]);

    // Search effect with debounce
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (storeFilter && !loading) {
                fetchItems();
            }
        }, 500);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, categoryFilter, fetchItems, storeFilter, loading]);

    // Form Functions
    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            brand: '',
            model: '',
            serial_number: '',
            store: '',
            category: '',
            quantity_available: '',
            total_quantity: '',
            is_active: true
        });
        setFormErrors({});
        setSelectedItem(null);
    };

    const validateForm = () => {
        const errors = {};

        // Name validation
        if (!formData.name || formData.name.trim().length < 2) {
            errors.name = 'Item name is required and must be at least 2 characters long';
        }

        // Store validation
        if (!formData.store) {
            errors.store = 'Store is required';
        } else if (isNaN(parseInt(formData.store))) {
            errors.store = 'Invalid store selected';
        }

        // Category validation
        if (!formData.category) {
            errors.category = 'Category is required';
        } else if (isNaN(parseInt(formData.category))) {
            errors.category = 'Invalid category selected';
        }

        // Handle number validation properly
        const totalQty = formData.total_quantity === '' ? 0 : Number(formData.total_quantity);
        const availableQty = formData.quantity_available === '' ? 0 : Number(formData.quantity_available);

        // Quantity validation
        if (isNaN(totalQty) || totalQty < 0) {
            errors.total_quantity = 'Total quantity must be a valid non-negative number';
        }

        if (isNaN(availableQty) || availableQty < 0) {
            errors.quantity_available = 'Available quantity must be a valid non-negative number';
        }

        if (!isNaN(totalQty) && !isNaN(availableQty) && availableQty > totalQty) {
            errors.quantity_available = 'Available quantity cannot exceed total quantity';
        }

        console.log('Form validation errors:', errors); // Debug log
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        let processedValue = value;

        if (type === 'checkbox') {
            processedValue = checked;
        } else if (type === 'number') {
            // Handle number inputs properly - don't default to 0
            processedValue = value === '' ? '' : parseFloat(value);
        }

        setFormData({
            ...formData,
            [name]: processedValue
        });

        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    // CRUD Operations
    const handleCreate = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create items', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            // Prepare data with proper number conversion
            const submitData = {
                name: formData.name.trim(),
                description: formData.description.trim() || null,
                brand: formData.brand.trim() || null,
                model: formData.model.trim() || null,
                serial_number: formData.serial_number.trim() || null,
                store: formData.store,
                category: formData.category,
                total_quantity: formData.total_quantity === '' ? 0 : Number(formData.total_quantity),
                quantity_available: formData.quantity_available === '' ? 0 : Number(formData.quantity_available),
                is_active: formData.is_active
            };

            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item/create-item/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(submitData),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setShowCreateModal(false);
                    resetForm();
                    // Refresh items if store is selected
                    if (storeFilter) {
                        await fetchItems();
                    }
                    showAlert('Item created successfully!', 'success');
                } else {
                    showAlert(data.error || 'Failed to create item', 'danger');
                    if (data.errors) {
                        setFormErrors(data.errors);
                    }
                }
            } else {
                const errorData = await response.json();
                console.error('Create item validation errors:', errorData);
                if (errorData.errors) {
                    setFormErrors(errorData.errors);
                }
                showAlert(errorData.error || 'Failed to create item', 'danger');
            }
        } catch (error) {
            console.error('Create item error:', error);
            showAlert('Failed to create item', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEdit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update items', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            // Prepare data with proper number conversion
            const submitData = {
                name: formData.name.trim(),
                description: formData.description.trim() || null,
                brand: formData.brand.trim() || null,
                model: formData.model.trim() || null,
                serial_number: formData.serial_number.trim() || null,
                category: formData.category,
                quantity_available: formData.quantity_available === '' ? 0 : Number(formData.quantity_available),
                total_quantity: formData.total_quantity === '' ? 0 : Number(formData.total_quantity),
                is_active: formData.is_active
            };

            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item/${selectedItem.id}/update-item/?store_id=${selectedItem.store}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(submitData),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setShowEditModal(false);
                    resetForm();
                    // Refresh items if store is selected
                    if (storeFilter) {
                        await fetchItems();
                    }
                    showAlert('Item updated successfully!', 'success');
                } else {
                    showAlert(data.error || 'Failed to update item', 'danger');
                    if (data.errors) {
                        setFormErrors(data.errors);
                    }
                }
            } else {
                const errorData = await response.json();
                console.error('Update item validation errors:', errorData);
                if (errorData.errors) {
                    setFormErrors(errorData.errors);
                }
                showAlert(errorData.error || 'Failed to update item', 'danger');
            }
        } catch (error) {
            console.error('Update item error:', error);
            showAlert('Failed to update item', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete items', 'warning');
            return;
        }
        if (!selectedItem) return;

        setDeleteLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item/${selectedItem.id}/delete-item/?store_id=${selectedItem.store}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setShowDeleteModal(false);
                    await fetchItems();
                    showAlert('Item deactivated successfully!', 'success');
                } else {
                    showAlert(data.error || 'Failed to deactivate item', 'danger');
                }
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || 'Failed to deactivate item', 'danger');
            }
        } catch (error) {
            showAlert('Failed to deactivate item', 'danger');
        } finally {
            setDeleteLoading(false);
            setSelectedItem(null);
        }
    };

    const handleGenerateQR = async (item) => {
        if (!uiPermissions.canGenerate) {
            showAlert('You do not have permission to generate QR codes', 'warning');
            return;
        }
        setQrLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item/${item.id}/generate-qr/?store_id=${item.store}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setQrCodeData(data);
                    setSelectedItem(item);
                    setShowQRModal(true);
                } else {
                    showAlert(data.error || 'Failed to generate QR code', 'danger');
                }
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || 'Failed to generate QR code', 'danger');
            }
        } catch (error) {
            showAlert('Failed to generate QR code', 'danger');
        } finally {
            setQrLoading(false);
        }
    };

    const handleDownloadQR = async (item) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_inventory/item/${item.id}/download-qr/?store_id=${item.store}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `item_${item.id}_${item.name.replace(/[^a-zA-Z0-9]/g, '_')}_qr.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
                showAlert('QR Code downloaded successfully!', 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || 'Failed to download QR code', 'danger');
            }
        } catch (error) {
            showAlert('Failed to download QR code', 'danger');
        }
    };

    // Modal Handlers
    const handleCreateClick = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = (item) => {
        setSelectedItem(item);
        setFormData({
            name: item.name || '',
            description: item.description || '',
            brand: item.brand || '',
            model: item.model || '',
            serial_number: item.serial_number || '',
            store: item.store || '',
            category: item.category || '',
            quantity_available: item.quantity_available !== undefined ? item.quantity_available.toString() : '',
            total_quantity: item.total_quantity !== undefined ? item.total_quantity.toString() : '',
            is_active: item.is_active !== undefined ? item.is_active : true
        });
        setShowEditModal(true);
    };

    const handleViewClick = (item) => {
        setSelectedItem(item);
        setShowViewModal(true);
    };

    const handleDeleteClick = (item) => {
        setSelectedItem(item);
        setShowDeleteModal(true);
    };

    // Helper functions for display
    const getStoreName = (storeId) => {
        const store = stores.find(s => s.id === storeId);
        return store ? store.name : storeId;
    };

    const getCategoryName = (categoryId) => {
        const category = categories.find(c => c.id === categoryId);
        return category ? category.name : categoryId;
    };

    // Filtering
    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const matchesSearch = searchTerm === '' ||
                (item.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.brand || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.model || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.serial_number || '').toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCategory = categoryFilter === '' || item.category === parseInt(categoryFilter);
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && item.is_active) ||
                (statusFilter === 'inactive' && !item.is_active) ||
                (statusFilter === 'available' && item.quantity_available > 0) ||
                (statusFilter === 'out_of_stock' && item.quantity_available === 0);

            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [items, searchTerm, categoryFilter, statusFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentItems = filteredItems.slice(startIndex, endIndex);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Inventory Management" title="Item Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading) {
        return (
            <>
                <PageTitle subName="Inventory Management" title="Item Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading item data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="item-management" requiredAction="view">
            <>
                <PageTitle subName="Inventory Management" title="Item Management" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Item Management</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <div className="d-flex gap-2 align-items-center">
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={handleCreateClick}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Item
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <Form.Label className="form-label">Store <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={storeFilter}
                                            onChange={(e) => {
                                                setStoreFilter(e.target.value);
                                                setCategoryFilter('');
                                                setSearchTerm('');
                                            }}
                                        >
                                            <option value="">Select Store</option>
                                            {stores.map(store => (
                                                <option key={store.id} value={store.id}>{store.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="form-label">Search</Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search items..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                disabled={!storeFilter}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="form-label">Category</Form.Label>
                                        <Form.Select
                                            value={categoryFilter}
                                            onChange={(e) => setCategoryFilter(e.target.value)}
                                            disabled={!storeFilter}
                                        >
                                            <option value="">All Categories</option>
                                            {categories.map(category => (
                                                <option key={category.id} value={category.id}>{category.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="form-label">Status</Form.Label>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                            disabled={!storeFilter}
                                        >
                                            <option value="">All Status</option>
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                            <option value="available">Available</option>
                                            <option value="out_of_stock">Out of Stock</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="form-label">&nbsp;</Form.Label>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={() => {
                                                setSearchTerm('');
                                                setCategoryFilter('');
                                                setStatusFilter('');
                                            }}
                                            disabled={!storeFilter}
                                        >
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {!storeFilter ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:shop-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">Select a Store to View Items</h5>
                                        <p className="text-muted mb-3">Please select a store to view and manage existing items.</p>
                                        {uiPermissions.canCreate && (
                                            <p className="text-muted mb-0">You can also create new items directly by clicking the "Add Item" button above.</p>
                                        )}
                                    </div>
                                ) : currentItems.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:box-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Items Found</h5>
                                        <p className="text-muted mb-3">
                                            {searchTerm || categoryFilter || statusFilter ?
                                                'No items match your search criteria' :
                                                'Get started by creating your first item'
                                            }
                                        </p>
                                        {!searchTerm && !categoryFilter && !statusFilter && uiPermissions.canCreate && (
                                            <Button variant="primary" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Item
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Item Details</th>
                                                    <th>Category</th>
                                                    <th>Quantity</th>
                                                    <th>Status</th>
                                                    <th>Created</th>
                                                    <th style={{ width: '150px', textAlign: 'center' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentItems.map((item, idx) => (
                                                    <tr key={item.id || idx} className={!item.is_active ? 'bg-light bg-opacity-50' : ''}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className={`avatar-sm ${item.is_active ? 'bg-primary bg-opacity-10' : 'bg-secondary bg-opacity-10'} rounded-circle d-flex align-items-center justify-content-center`}>
                                                                    <IconifyIcon icon="solar:box-broken" className={`${item.is_active ? 'text-primary' : 'text-secondary'} fs-18`} />
                                                                </div>
                                                                <div>
                                                                    <span className={`${item.is_active ? 'text-dark' : 'text-muted'} fw-medium fs-15`}>
                                                                        {item.name}
                                                                        {!item.is_active && <span className="text-muted fs-12 ms-1">(Inactive)</span>}
                                                                    </span>
                                                                    <div className="small text-muted">
                                                                        {item.brand && <span>Brand: {item.brand}</span>}
                                                                        {item.model && <span> | Model: {item.model}</span>}
                                                                    </div>
                                                                    {item.serial_number && (
                                                                        <div className="small text-muted">
                                                                            SN: {item.serial_number}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {getCategoryName(item.category)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <Badge bg={getAvailabilityBadge(item.quantity_available, item.total_quantity)} className="fs-12 mb-1">
                                                                    Available: {item.quantity_available}
                                                                </Badge>
                                                                <span className="small text-muted">Total: {item.total_quantity}</span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(item.is_active)} className="fs-12">
                                                                {item.is_active ? 'Active' : 'Inactive'}
                                                            </Badge>
                                                        </td>
                                                        <td>{formatDate(item.created_at)}</td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View"
                                                                    onClick={() => handleViewClick(item)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit"
                                                                        onClick={() => handleEditClick(item)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                    </Button>
                                                                )}
                                                                {item.is_active && uiPermissions.canGenerate && (
                                                                    <Button
                                                                        variant="soft-info"
                                                                        size="sm"
                                                                        title="Generate QR"
                                                                        onClick={() => handleGenerateQR(item)}
                                                                        disabled={qrLoading}
                                                                    >
                                                                        <IconifyIcon icon="solar:qr-code-broken" className="fs-16" />
                                                                    </Button>
                                                                )}
                                                                {item.is_active && uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Deactivate"
                                                                        onClick={() => handleDeleteClick(item)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredItems.length)} of {filteredItems.length} items
                                        </div>
                                        <nav>
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </Button>
                                                </li>
                                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                    let pageNum = i + 1;
                                                    if (totalPages > 5) {
                                                        if (currentPage <= 3) pageNum = i + 1;
                                                        else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                        else pageNum = currentPage - 2 + i;
                                                    }
                                                    return (
                                                        <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                                                            <Button
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </Button>
                                                        </li>
                                                    );
                                                })}
                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </Button>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Create Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create New Item
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Item Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter item name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.name}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Store <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="store"
                                            value={formData.store}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.store}
                                        >
                                            <option value="">Select Store</option>
                                            {stores.map(store => (
                                                <option key={store.id} value={store.id}>
                                                    {store.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.store}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Category <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="category"
                                            value={formData.category}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.category}
                                        >
                                            <option value="">Select Category</option>
                                            {categories.map(category => (
                                                <option key={category.id} value={category.id}>
                                                    {category.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.category}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Brand</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="brand"
                                            value={formData.brand}
                                            onChange={handleInputChange}
                                            placeholder="Enter brand"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Model</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="model"
                                            value={formData.model}
                                            onChange={handleInputChange}
                                            placeholder="Enter model"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Serial Number</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="serial_number"
                                            value={formData.serial_number}
                                            onChange={handleInputChange}
                                            placeholder="Enter serial number"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Total Quantity <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="total_quantity"
                                            value={formData.total_quantity}
                                            onChange={handleInputChange}
                                            min="0"
                                            isInvalid={!!formErrors.total_quantity}
                                            placeholder="0"
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.total_quantity}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Available Quantity <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="quantity_available"
                                            value={formData.quantity_available}
                                            onChange={handleInputChange}
                                            min="0"
                                            max={formData.total_quantity || undefined}
                                            isInvalid={!!formErrors.quantity_available}
                                            placeholder="0"
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.quantity_available}</Form.Control.Feedback>
                                        <Form.Text className="text-muted">Cannot exceed total quantity</Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter item description (optional)"
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    name="is_active"
                                    checked={formData.is_active}
                                    onChange={handleInputChange}
                                    label="Active Item"
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                        <Button variant="primary" onClick={handleCreate} disabled={submitLoading}>
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Item
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Item
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Item Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="Enter item name"
                                            isInvalid={!!formErrors.name}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.name}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Store</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={getStoreName(formData.store)}
                                            disabled
                                            className="bg-light"
                                        />
                                        <Form.Text className="text-muted">Store cannot be changed</Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Category <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="category"
                                            value={formData.category}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.category}
                                        >
                                            <option value="">Select Category</option>
                                            {categories.map(category => (
                                                <option key={category.id} value={category.id}>
                                                    {category.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.category}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Brand</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="brand"
                                            value={formData.brand}
                                            onChange={handleInputChange}
                                            placeholder="Enter brand"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Model</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="model"
                                            value={formData.model}
                                            onChange={handleInputChange}
                                            placeholder="Enter model"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Serial Number</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="serial_number"
                                            value={formData.serial_number}
                                            onChange={handleInputChange}
                                            placeholder="Enter serial number"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Total Quantity <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="total_quantity"
                                            value={formData.total_quantity}
                                            onChange={handleInputChange}
                                            min="0"
                                            isInvalid={!!formErrors.total_quantity}
                                            placeholder="0"
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.total_quantity}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Available Quantity <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="quantity_available"
                                            value={formData.quantity_available}
                                            onChange={handleInputChange}
                                            min="0"
                                            max={formData.total_quantity || undefined}
                                            isInvalid={!!formErrors.quantity_available}
                                            placeholder="0"
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.quantity_available}</Form.Control.Feedback>
                                        <Form.Text className="text-muted">Cannot exceed total quantity</Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter item description (optional)"
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    name="is_active"
                                    checked={formData.is_active}
                                    onChange={handleInputChange}
                                    label="Active Item"
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
                        <Button variant="primary" onClick={handleEdit} disabled={submitLoading}>
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Item
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Item Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon icon="solar:box-broken" className="text-primary fs-48" />
                                    </div>
                                    <h4 className="mb-1">{selectedItem.name}</h4>
                                    <p className="text-muted mb-0">Item Information</p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Item ID</label>
                                            <p className="text-muted mb-0">{selectedItem.id}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <Badge bg={getStatusBadge(selectedItem.is_active)}>
                                                    {selectedItem.is_active ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Category</label>
                                            <p className="text-muted mb-0">{getCategoryName(selectedItem.category)}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Store</label>
                                            <p className="text-muted mb-0">{getStoreName(selectedItem.store)}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Brand</label>
                                            <p className="text-muted mb-0">{selectedItem.brand || 'N/A'}</p>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Model</label>
                                            <p className="text-muted mb-0">{selectedItem.model || 'N/A'}</p>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Serial Number</label>
                                            <p className="text-muted mb-0">{selectedItem.serial_number || 'N/A'}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Total Quantity</label>
                                            <p className="text-muted mb-0">{selectedItem.total_quantity}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Available Quantity</label>
                                            <p className="mb-0">
                                                <Badge bg={getAvailabilityBadge(selectedItem.quantity_available, selectedItem.total_quantity)}>
                                                    {selectedItem.quantity_available}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Description</label>
                                            <p className="text-muted mb-0">{selectedItem.description || 'No description provided'}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Created Date</label>
                                            <p className="text-muted mb-0">{formatDate(selectedItem.created_at)}</p>
                                        </div>
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
                        <div className="d-flex gap-2">
                            {uiPermissions.canUpdate && (
                                <Button
                                    variant="primary"
                                    onClick={() => {
                                        setShowViewModal(false);
                                        handleEditClick(selectedItem);
                                    }}
                                >
                                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                    Edit Item
                                </Button>
                            )}
                            {selectedItem?.is_active && uiPermissions.canGenerate && (
                                <Button
                                    variant="info"
                                    onClick={() => {
                                        setShowViewModal(false);
                                        handleGenerateQR(selectedItem);
                                    }}
                                >
                                    <IconifyIcon icon="solar:qr-code-broken" className="me-1" />
                                    Generate QR
                                </Button>
                            )}
                        </div>
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} size="md" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2 text-danger" />
                            Deactivate Item
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <div className="text-center">
                                <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="text-danger fs-48" />
                                </div>
                                <h5 className="mb-3">Are you sure you want to deactivate this item?</h5>
                                <div className="bg-light rounded p-3 mb-3">
                                    <div className="row">
                                        <div className="col-12 mb-2">
                                            <strong>Item:</strong> {selectedItem.name}
                                        </div>
                                        <div className="col-6 mb-2">
                                            <strong>Category:</strong> {getCategoryName(selectedItem.category)}
                                        </div>
                                        <div className="col-6 mb-2">
                                            <strong>Brand:</strong> {selectedItem.brand || 'N/A'}
                                        </div>
                                        <div className="col-12">
                                            <strong>Available Quantity:</strong> {selectedItem.quantity_available}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-muted mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    This will deactivate the item. Make sure there are no pending assignments or requests.
                                </p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button
                            variant="secondary"
                            onClick={() => setShowDeleteModal(false)}
                            disabled={deleteLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDelete}
                            disabled={deleteLoading}
                        >
                            {deleteLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deactivating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Deactivate Item
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* QR Code Modal */}
                <Modal show={showQRModal} onHide={() => setShowQRModal(false)} size="md" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:qr-code-broken" className="me-2" />
                            QR Code Generated
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {qrCodeData && (
                            <div className="text-center">
                                <div className="mb-3">
                                    <img
                                        src={`data:image/png;base64,${qrCodeData.qr_code}`}
                                        alt="QR Code"
                                        className="img-fluid border rounded"
                                        style={{ maxWidth: '300px' }}
                                    />
                                </div>
                                <div className="bg-light rounded p-3 mb-3">
                                    <div className="row">
                                        <div className="col-12 mb-2">
                                            <strong>Item:</strong> {qrCodeData.item.name}
                                        </div>
                                        <div className="col-12 mb-2">
                                            <strong>Store:</strong> {qrCodeData.item.store}
                                        </div>
                                        <div className="col-12">
                                            <strong>QR Data:</strong> {qrCodeData.qr_data}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-muted mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    Scan this QR code to quickly access item information
                                </p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowQRModal(false)}>Close</Button>
                        <Button
                            variant="success"
                            onClick={() => {
                                handleDownloadQR(selectedItem);
                                setShowQRModal(false);
                            }}
                        >
                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                            Download QR Code
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default ItemManagementPage;