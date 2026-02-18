'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Card, CardBody, CardHeader, Col, Row, Alert, Spinner, Form, Button, InputGroup, Table, Badge, ButtonGroup, Accordion
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { accountApi } from './utils/accountApi';
import AccountModal from './modals/AccountModal';
import AccountTreeNode from './components/AccountTreeNode';
import DeleteConfirmModal from '../accounting-configuration/modals/DeleteConfirmModal';
import HistoryViewModal from '../../../../components/modals/HistoryViewModal';
import RecordHistoryModal from '../../../../components/modals/RecordHistoryModal';

const ChartOfAccountsPage = () => {
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('chart-of-accounts', ['view', 'create', 'update', 'delete', 'account-code-edit', 'audit_view']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canAuditView: hasPermission('audit_view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canEditAccountCode: hasPermission('account-code-edit'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // State Management
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [loadingUtils, setLoadingUtils] = useState(true);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [expandAll, setExpandAll] = useState(false);
    const [activeAccordionKeys, setActiveAccordionKeys] = useState([]);

    // Account State
    const [accounts, setAccounts] = useState([]);
    const [accountTree, setAccountTree] = useState([]);
    const [accountsByLevel, setAccountsByLevel] = useState({}); // For multiple COA

    // NEW: Separate state for mother and entity COA
    const [motherCoa, setMotherCoa] = useState([]);
    const [entityCoa, setEntityCoa] = useState({});
    const [totalAccountCount, setTotalAccountCount] = useState(0);

    const [utilityData, setUtilityData] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterAccountType, setFilterAccountType] = useState('');
    const [showInactive, setShowInactive] = useState(false);
    const [viewMode, setViewMode] = useState('tree'); // 'tree' or 'list'

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [parentAccount, setParentAccount] = useState(null);
    const [modalError, setModalError] = useState('');
    const [selectedEntityId, setSelectedEntityId] = useState(''); // NEW: For pre-filling entity ID

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [accountToDelete, setAccountToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);

    // Account Type Colors
    const accountTypeColors = {
        'ASSET': 'primary',
        'LIABILITY': 'danger',
        'EQUITY': 'success',
        'REVENUE': 'info',
        'EXPENSE': 'warning',
    };

    // Helper function to show alerts
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    // Fetch initial utilities (companies only)
    const fetchInitialUtilities = async () => {
        try {
            setLoadingUtils(true);
            const data = await accountApi.getUtils();
            setCompanies(data.companies || []);

            // Auto-select first company if available
            if (data.companies && data.companies.length > 0) {
                setSelectedCompany(data.companies[0].id.toString());
            }
        } catch (error) {
            showAlert(`Failed to load companies: ${error.message}`, 'danger');
        } finally {
            setLoadingUtils(false);
        }
    };

    // Fetch utilities with company params to get COA type and other info
    const fetchUtilitiesWithCompany = async (companyId) => {
        try {
            const data = await accountApi.getUtils(companyId);
            setUtilityData({
                ...data?.accouting_configuration_info,
                account_types: data?.account_types,
                coa_entity_types: data?.coa_entity_types
            });
        } catch (error) {
            console.error('Failed to load utility data:', error);
            showAlert(`Failed to load utility data: ${error.message}`, 'danger');
        }
    };

    // NEW: Updated fetchAccounts function
    const fetchAccounts = async () => {
        if (!selectedCompany) return;

        try {
            setLoading(true);
            const data = await accountApi.getAll(selectedCompany);

            // NEW: Extract mother_coa and entity_coa from response
            const motherCoaData = Array.isArray(data?.mother_coa) ? data.mother_coa : [];
            const entityCoaData = data?.entity_coa || {};

            setMotherCoa(motherCoaData);
            setEntityCoa(entityCoaData);

            // Calculate total account count
            const entityCoaCount = Object.values(entityCoaData).flat().length;
            const totalCount = motherCoaData.length + entityCoaCount;
            setTotalAccountCount(totalCount);

            // Check if COA type is MULTIPLE
            if (utilityData?.coa_type === 'MULTIPLE') {
                // For MULTIPLE COA, combine all accounts for display
                const allAccounts = [...motherCoaData, ...Object.values(entityCoaData).flat()];
                setAccounts(allAccounts);

                // Build tree for mother COA
                if (motherCoaData.length > 0) {
                    buildAccountTree(motherCoaData);
                } else {
                    setAccountTree([]);
                }

                // Store entity COA trees separately for accordion display
                setAccountsByLevel(entityCoaData);
            } else {
                // For SINGLE COA, only use mother_coa
                setAccounts(motherCoaData);
                setAccountsByLevel({});
                buildAccountTree(motherCoaData);
            }
        } catch (error) {
            showAlert(`Failed to load accounts: ${error.message}`, 'danger');
            setAccounts([]);
            setAccountTree([]);
            setMotherCoa([]);
            setEntityCoa({});
            setAccountsByLevel({});
            setTotalAccountCount(0);
        } finally {
            setLoading(false);
        }
    };

    //Fetch History
    const fetchHistory = async (accId = null) => {
        // return (accId) ? 
        //     await accountApi.getHistory(accId):
        //     await accountApi.getModelHistory();
        
        const data = {
            "model_name": "Account",
            "model_type": "account",
            "total_changes": 80,
            "total_instances_affected": 50,
            "history": {
                "2025": {
                    "December": {
                        "15": [
                            {
                                "id": "7372c737-1f85-4f19-a248-dd5fdaa261e5",
                                "object_id": "100",
                                "object_display": "Account - Code: L19200 - Name: ass45 - Mother COA - Path: Ass > ass45 for Tanvir Constructions Limited",
                                "time": "09:18:12",
                                "timestamp": "2025-12-15T09:18:12.924833+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L19200 - Name: ass45 - Mother COA - Path: Ass > ass45 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "c0654b7b-bbaf-484f-a030-7d1203d994a8",
                                "object_id": "99",
                                "object_display": "Account - Code: L19110 - Name: werwer - Mother COA - Path: Ass > Ass2 > werwer for Tanvir Constructions Limited",
                                "time": "09:18:01",
                                "timestamp": "2025-12-15T09:18:01.242068+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L19110 - Name: werwer - Mother COA - Path: Ass > Ass2 > werwer for Tanvir Constructions Limited"
                            },
                            {
                                "id": "0ca127f5-863f-435d-b00a-370409747408",
                                "object_id": "98",
                                "object_display": "Account - Code: L19100 - Name: Ass2 - Mother COA - Path: Ass > Ass2 for Tanvir Constructions Limited",
                                "time": "09:17:35",
                                "timestamp": "2025-12-15T09:17:35.132660+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L19100 - Name: Ass2 - Mother COA - Path: Ass > Ass2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "28787d84-313f-4c5e-b030-4f564bbc3002",
                                "object_id": "97",
                                "object_display": "Account - Code: L19000 - Name: Ass - Mother COA - Path: Ass for Tanvir Constructions Limited",
                                "time": "09:17:11",
                                "timestamp": "2025-12-15T09:17:11.576763+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L19000 - Name: Ass - Mother COA - Path: Ass for Tanvir Constructions Limited"
                            },
                            {
                                "id": "f66ab03c-ac6b-4589-9987-4b3607390902",
                                "object_id": "96",
                                "object_display": "Account - Code: L09000 - Name: Ass - Mother COA - Path: Ass for Tanvir Constructions Limited",
                                "time": "09:16:57",
                                "timestamp": "2025-12-15T09:16:57.570440+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L09000 - Name: Ass - Mother COA - Path: Ass for Tanvir Constructions Limited"
                            }
                        ],
                        "08": [
                            {
                                "id": "2d2650a0-eb03-4617-a367-e5db03e2eb00",
                                "object_id": "95",
                                "object_display": "Account - Code: L12000 - Name: Liability - Mother COA - Path: Liability for Tanvir Constructions Limited",
                                "time": "11:26:06",
                                "timestamp": "2025-12-08T11:26:06.800398+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L12000 - Name: Liability - Mother COA - Path: Liability for Tanvir Constructions Limited"
                            },
                            {
                                "id": "550cf61c-6ac7-4394-a801-bece9abdcb50",
                                "object_id": "94",
                                "object_display": "Account - Code: L03000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "11:25:01",
                                "timestamp": "2025-12-08T11:25:01.796874+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L03000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "69c51e46-8efb-49fd-b602-ef5350c44814",
                                "object_id": "93",
                                "object_display": "Account - Code: L02000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "11:24:42",
                                "timestamp": "2025-12-08T11:24:42.607763+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L02000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "8e23747a-df58-49bd-be95-1bd0c25f9171",
                                "object_id": "92",
                                "object_display": "Account - Code: L01000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "11:24:26",
                                "timestamp": "2025-12-08T11:24:26.152031+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L01000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "ba71cbb9-dab4-49fb-8a05-4ede743c2837",
                                "object_id": "91",
                                "object_display": "Account - Code: 2000 - Name: Liability - Mother COA - Path: Liability for Tanvir Constructions Limited",
                                "time": "11:13:48",
                                "timestamp": "2025-12-08T11:13:48.788027+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 2000 - Name: Liability - Mother COA - Path: Liability for Tanvir Constructions Limited"
                            },
                            {
                                "id": "ac2fae69-27b8-4aa1-934e-75fcdb22d231",
                                "object_id": "90",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "11:13:27",
                                "timestamp": "2025-12-08T11:13:27.517852+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            }
                        ],
                        "07": [
                            {
                                "id": "4086bda1-ef74-4ede-b58d-c69f99521465",
                                "object_id": "89",
                                "object_display": "Account - Code: 2100 - Name: Loan - Mother COA - Path: Bank Loan > Loan for Tanvir Constructions Limited",
                                "time": "09:18:03",
                                "timestamp": "2025-12-07T09:18:03.356727+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 2100 - Name: Loan - Mother COA - Path: Bank Loan > Loan for Tanvir Constructions Limited"
                            },
                            {
                                "id": "e81f6126-3b04-48c1-9f9e-eb06442f9cb2",
                                "object_id": "88",
                                "object_display": "Account - Code: 2000 - Name: Bank Loan - Mother COA - Path: Bank Loan for Tanvir Constructions Limited",
                                "time": "09:17:52",
                                "timestamp": "2025-12-07T09:17:52.823775+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 2000 - Name: Bank Loan - Mother COA - Path: Bank Loan for Tanvir Constructions Limited"
                            },
                            {
                                "id": "e4416ccd-a8e7-4f43-8a85-b7d34d9771b6",
                                "object_id": "87",
                                "object_display": "Account - Code: 1200 - Name: 09090 - Mother COA - Path: Asset > 09090 for Tanvir Constructions Limited",
                                "time": "09:17:29",
                                "timestamp": "2025-12-07T09:17:29.233107+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1200 - Name: 09090 - Mother COA - Path: Asset > 09090 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "38ccee98-0ec1-4041-aff9-d5174b234363",
                                "object_id": "86",
                                "object_display": "Account - Code: 1120 - Name: 909090 - Mother COA - Path: Asset > Cash > 909090 for Tanvir Constructions Limited",
                                "time": "09:17:09",
                                "timestamp": "2025-12-07T09:17:09.664552+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1120 - Name: 909090 - Mother COA - Path: Asset > Cash > 909090 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "d35477fa-934b-4f31-a2ff-52fc896f6979",
                                "object_id": "85",
                                "object_display": "Account - Code: 1117 - Name: 0000 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 > 877878 > 9090 > 9090- > 0000 for Tanvir Constructions Limited",
                                "time": "09:16:46",
                                "timestamp": "2025-12-07T09:16:46.426206+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1117 - Name: 0000 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 > 877878 > 9090 > 9090- > 0000 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "cf667893-ecdb-4ead-9d1f-faa9cbdcbbcf",
                                "object_id": "84",
                                "object_display": "Account - Code: 1116 - Name: 9090- - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 > 877878 > 9090 > 9090- for Tanvir Constructions Limited",
                                "time": "09:16:40",
                                "timestamp": "2025-12-07T09:16:40.993387+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1116 - Name: 9090- - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 > 877878 > 9090 > 9090- for Tanvir Constructions Limited"
                            },
                            {
                                "id": "a391de2d-81db-479f-a83b-cc9857230b52",
                                "object_id": "83",
                                "object_display": "Account - Code: 1115 - Name: 9090 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 > 877878 > 9090 for Tanvir Constructions Limited",
                                "time": "09:16:35",
                                "timestamp": "2025-12-07T09:16:35.211213+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1115 - Name: 9090 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 > 877878 > 9090 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "23ff2cd1-6632-472d-b320-b09da670f0fc",
                                "object_id": "82",
                                "object_display": "Account - Code: 1114 - Name: 877878 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 > 877878 for Tanvir Constructions Limited",
                                "time": "09:16:31",
                                "timestamp": "2025-12-07T09:16:31.276481+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1114 - Name: 877878 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 > 877878 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "6244bab8-262e-42e6-a621-ce8ef0ce248b",
                                "object_id": "81",
                                "object_display": "Account - Code: 1113 - Name: 565656 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 for Tanvir Constructions Limited",
                                "time": "09:16:26",
                                "timestamp": "2025-12-07T09:16:26.780068+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1113 - Name: 565656 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 > 565656 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "a3f5deb9-d613-4abe-8993-4d15ad3f03e8",
                                "object_id": "80",
                                "object_display": "Account - Code: 1112 - Name: 43445 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 for Tanvir Constructions Limited",
                                "time": "09:16:20",
                                "timestamp": "2025-12-07T09:16:20.689114+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1112 - Name: 43445 - Mother COA - Path: Asset > Cash > Building > 123123 > 43445 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "89303c62-6e99-414f-a615-d57a58f1e226",
                                "object_id": "79",
                                "object_display": "Account - Code: 1111 - Name: 123123 - Mother COA - Path: Asset > Cash > Building > 123123 for Tanvir Constructions Limited",
                                "time": "09:16:11",
                                "timestamp": "2025-12-07T09:16:11.868805+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1111 - Name: 123123 - Mother COA - Path: Asset > Cash > Building > 123123 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "ce457a51-8e40-4d55-9b88-93d5f1854974",
                                "object_id": "78",
                                "object_display": "Account - Code: 1110 - Name: Building - Mother COA - Path: Asset > Cash > Building for Tanvir Constructions Limited",
                                "time": "09:16:03",
                                "timestamp": "2025-12-07T09:16:03.474927+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1110 - Name: Building - Mother COA - Path: Asset > Cash > Building for Tanvir Constructions Limited"
                            },
                            {
                                "id": "8ebf326d-c92c-4f29-8848-0c84b8f51368",
                                "object_id": "77",
                                "object_display": "Account - Code: 1100 - Name: Cash - Mother COA - Path: Asset > Cash for Tanvir Constructions Limited",
                                "time": "09:15:52",
                                "timestamp": "2025-12-07T09:15:52.415661+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1100 - Name: Cash - Mother COA - Path: Asset > Cash for Tanvir Constructions Limited"
                            },
                            {
                                "id": "9f6ea983-ed8a-4e80-a5df-1dc6f70bd9f3",
                                "object_id": "76",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "09:14:46",
                                "timestamp": "2025-12-07T09:14:46.242668+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "e250f18b-2a45-42ec-a005-65f1b1af62db",
                                "object_id": "71",
                                "object_display": "Account - Code: L11000 - Name: asdasd - Mother COA - Path: asdasd for Tanvir Constructions Limited",
                                "time": "09:14:07",
                                "timestamp": "2025-12-07T09:14:07.625751+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "71",
                                        "display": "Set Id to 71"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L11000",
                                        "display": "Set Code to L11000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "asdasd",
                                        "display": "Set Name to asdasd"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:11:47.749733+06:00",
                                        "display": "Set Created At to 2025-12-04T17:11:47.749733+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:11:47.749744+06:00",
                                        "display": "Set Updated At to 2025-12-04T17:11:47.749744+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123213",
                                        "display": "Set Description to 123213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L11000 - Name: asdasd - Mother COA - Path: asdasd for Tanvir Constructions Limited"
                            },
                            {
                                "id": "0b4a5e6b-35a5-4da2-bc61-a45fe862a8d6",
                                "object_id": "72",
                                "object_display": "Account - Code: L12000 - Name: weqwe - Mother COA - Path: weqwe for Tanvir Constructions Limited",
                                "time": "09:14:05",
                                "timestamp": "2025-12-07T09:14:05.410172+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "72",
                                        "display": "Set Id to 72"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L12000",
                                        "display": "Set Code to L12000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "weqwe",
                                        "display": "Set Name to weqwe"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:12:27.983747+06:00",
                                        "display": "Set Created At to 2025-12-04T17:12:27.983747+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:12:27.983760+06:00",
                                        "display": "Set Updated At to 2025-12-04T17:12:27.983760+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "qwe",
                                        "display": "Set Description to qwe"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "LIABILITY",
                                        "display": "Set Account Type to LIABILITY"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L12000 - Name: weqwe - Mother COA - Path: weqwe for Tanvir Constructions Limited"
                            },
                            {
                                "id": "1e0aa07c-ac1b-4da6-842f-7b27da0e3461",
                                "object_id": "69",
                                "object_display": "Account - Code: L01000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited",
                                "time": "09:14:03",
                                "timestamp": "2025-12-07T09:14:03.088334+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "69",
                                        "display": "Set Id to 69"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L01000",
                                        "display": "Set Code to L01000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "ASS",
                                        "display": "Set Name to ASS"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:14:03.555644+06:00",
                                        "display": "Set Created At to 2025-12-04T16:14:03.555644+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:14:03.555655+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:14:03.555655+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123123",
                                        "display": "Set Description to 123123"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L01000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited"
                            },
                            {
                                "id": "8c7fd479-f5fc-4246-85d8-a45611b4712a",
                                "object_id": "75",
                                "object_display": "Account - Code: L01100 - Name: ghgfhfg - Mother COA - Path: ASS > ghgfhfg for Tanvir Constructions Limited",
                                "time": "09:14:00",
                                "timestamp": "2025-12-07T09:14:00.989282+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "75",
                                        "display": "Set Id to 75"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L01100",
                                        "display": "Set Code to L01100"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "ghgfhfg",
                                        "display": "Set Name to ghgfhfg"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "1",
                                        "display": "Set Level to 1"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "69",
                                        "display": "Set Parent to 69"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:13:55.168990+06:00",
                                        "display": "Set Created At to 2025-12-04T17:13:55.168990+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:13:55.169002+06:00",
                                        "display": "Set Updated At to 2025-12-04T17:13:55.169002+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "435435",
                                        "display": "Set Description to 435435"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Parent Details to N/A"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L01100 - Name: ghgfhfg - Mother COA - Path: ASS > ghgfhfg for Tanvir Constructions Limited"
                            },
                            {
                                "id": "c6c67593-3890-4826-96c9-49d84bf950d0",
                                "object_id": "74",
                                "object_display": "Account - Code: L02000 - Name: 3123 - Mother COA - Path: 3123 for Tanvir Constructions Limited",
                                "time": "09:13:56",
                                "timestamp": "2025-12-07T09:13:56.549497+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "74",
                                        "display": "Set Id to 74"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L02000",
                                        "display": "Set Code to L02000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "3123",
                                        "display": "Set Name to 3123"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:13:46.128546+06:00",
                                        "display": "Set Created At to 2025-12-04T17:13:46.128546+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:13:46.128557+06:00",
                                        "display": "Set Updated At to 2025-12-04T17:13:46.128557+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "werwer",
                                        "display": "Set Description to werwer"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "LIABILITY",
                                        "display": "Set Account Type to LIABILITY"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L02000 - Name: 3123 - Mother COA - Path: 3123 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "60d22331-341e-4e18-8ff4-38762e821bec",
                                "object_id": "73",
                                "object_display": "Account - Code: L13000 - Name: qweqwe - Mother COA - Path: qweqwe for Tanvir Constructions Limited",
                                "time": "09:13:54",
                                "timestamp": "2025-12-07T09:13:54.289395+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "73",
                                        "display": "Set Id to 73"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L13000",
                                        "display": "Set Code to L13000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "qweqwe",
                                        "display": "Set Name to qweqwe"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:12:41.853689+06:00",
                                        "display": "Set Created At to 2025-12-04T17:12:41.853689+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T17:12:41.853702+06:00",
                                        "display": "Set Updated At to 2025-12-04T17:12:41.853702+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "qweqwe",
                                        "display": "Set Description to qweqwe"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "EQUITY",
                                        "display": "Set Account Type to EQUITY"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L13000 - Name: qweqwe - Mother COA - Path: qweqwe for Tanvir Constructions Limited"
                            }
                        ],
                        "04": [
                            {
                                "id": "43b2e8cb-e95e-4b4f-801b-2d5b0caa5566",
                                "object_id": "75",
                                "object_display": "Account - Code: L01100 - Name: ghgfhfg - Mother COA - Path: ASS > ghgfhfg for Tanvir Constructions Limited",
                                "time": "11:13:55",
                                "timestamp": "2025-12-04T11:13:55.170437+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L01100 - Name: ghgfhfg - Mother COA - Path: ASS > ghgfhfg for Tanvir Constructions Limited"
                            },
                            {
                                "id": "7df2a7e7-2337-4a99-bfa2-83365037fd16",
                                "object_id": "74",
                                "object_display": "Account - Code: L02000 - Name: 3123 - Mother COA - Path: 3123 for Tanvir Constructions Limited",
                                "time": "11:13:46",
                                "timestamp": "2025-12-04T11:13:46.129791+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L02000 - Name: 3123 - Mother COA - Path: 3123 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "a9bf981f-fbf8-42c0-8c22-5fc36710811b",
                                "object_id": "70",
                                "object_display": "Account - Code: L02000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited",
                                "time": "11:13:37",
                                "timestamp": "2025-12-04T11:13:37.146048+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "70",
                                        "display": "Set Id to 70"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L02000",
                                        "display": "Set Code to L02000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Name to ASSET"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:42:37.497983+06:00",
                                        "display": "Set Created At to 2025-12-04T16:42:37.497983+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:42:37.497999+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:42:37.497999+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "213",
                                        "display": "Set Description to 213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L02000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited"
                            },
                            {
                                "id": "1647446c-af4e-49d9-ac38-b4a25455d7e8",
                                "object_id": "73",
                                "object_display": "Account - Code: L13000 - Name: qweqwe - Mother COA - Path: qweqwe for Tanvir Constructions Limited",
                                "time": "11:12:41",
                                "timestamp": "2025-12-04T11:12:41.855115+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L13000 - Name: qweqwe - Mother COA - Path: qweqwe for Tanvir Constructions Limited"
                            },
                            {
                                "id": "1cbf7957-1db0-404b-8fff-867c4973d1ef",
                                "object_id": "72",
                                "object_display": "Account - Code: L12000 - Name: weqwe - Mother COA - Path: weqwe for Tanvir Constructions Limited",
                                "time": "11:12:27",
                                "timestamp": "2025-12-04T11:12:27.985082+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L12000 - Name: weqwe - Mother COA - Path: weqwe for Tanvir Constructions Limited"
                            },
                            {
                                "id": "fc1a0b3a-90fd-41bd-8ec2-8b78e1a16c56",
                                "object_id": "71",
                                "object_display": "Account - Code: L11000 - Name: asdasd - Mother COA - Path: asdasd for Tanvir Constructions Limited",
                                "time": "11:11:47",
                                "timestamp": "2025-12-04T11:11:47.751940+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L11000 - Name: asdasd - Mother COA - Path: asdasd for Tanvir Constructions Limited"
                            },
                            {
                                "id": "bf64b3d6-e623-4202-9668-8f613bc5c9eb",
                                "object_id": "70",
                                "object_display": "Account - Code: L02000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited",
                                "time": "10:42:37",
                                "timestamp": "2025-12-04T10:42:37.500643+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L02000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited"
                            },
                            {
                                "id": "a4353c56-7219-468a-a4f6-a09b9140d6ae",
                                "object_id": "69",
                                "object_display": "Account - Code: L01000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited",
                                "time": "10:14:03",
                                "timestamp": "2025-12-04T10:14:03.556909+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L01000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited"
                            },
                            {
                                "id": "ec750e4c-b642-4aff-8829-91a474313d02",
                                "object_id": "68",
                                "object_display": "Account - Code: L0L01000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited",
                                "time": "10:13:56",
                                "timestamp": "2025-12-04T10:13:56.028694+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "68",
                                        "display": "Set Id to 68"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L0L01000",
                                        "display": "Set Code to L0L01000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Name to ASSET"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:13:40.802389+06:00",
                                        "display": "Set Created At to 2025-12-04T16:13:40.802389+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:13:40.802401+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:13:40.802401+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123",
                                        "display": "Set Description to 123"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L0L01000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited"
                            },
                            {
                                "id": "26eb6fa1-f27e-4c59-bb7b-6a59b24b1dec",
                                "object_id": "68",
                                "object_display": "Account - Code: L0L01000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited",
                                "time": "10:13:40",
                                "timestamp": "2025-12-04T10:13:40.804887+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L0L01000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited"
                            },
                            {
                                "id": "d29f5434-c3d3-40f3-9496-3a3a1bd5b473",
                                "object_id": "67",
                                "object_display": "Account - Code: L01000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited",
                                "time": "10:13:17",
                                "timestamp": "2025-12-04T10:13:17.029568+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "67",
                                        "display": "Set Id to 67"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L01000",
                                        "display": "Set Code to L01000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Name to ASSET"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:12:08.117693+06:00",
                                        "display": "Set Created At to 2025-12-04T16:12:08.117693+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:12:08.117705+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:12:08.117705+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123213",
                                        "display": "Set Description to 123213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L01000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited"
                            },
                            {
                                "id": "d0d7bdee-33b7-4cae-a06b-ea7145af918b",
                                "object_id": "67",
                                "object_display": "Account - Code: L01000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited",
                                "time": "10:12:08",
                                "timestamp": "2025-12-04T10:12:08.119055+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L01000 - Name: ASSET - Mother COA - Path: ASSET for Tanvir Constructions Limited"
                            },
                            {
                                "id": "fcbff346-1939-468f-9350-4808526e1e63",
                                "object_id": "66",
                                "object_display": "Account - Code: L01000 - Name: ASSet - Mother COA - Path: ASSet for Tanvir Constructions Limited",
                                "time": "10:12:00",
                                "timestamp": "2025-12-04T10:12:00.484184+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "66",
                                        "display": "Set Id to 66"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L01000",
                                        "display": "Set Code to L01000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "ASSet",
                                        "display": "Set Name to ASSet"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:11:39.499281+06:00",
                                        "display": "Set Created At to 2025-12-04T16:11:39.499281+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:11:39.499292+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:11:39.499292+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "213",
                                        "display": "Set Description to 213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L01000 - Name: ASSet - Mother COA - Path: ASSet for Tanvir Constructions Limited"
                            },
                            {
                                "id": "408998d3-0943-48ba-a467-52c7a1b4a7cc",
                                "object_id": "66",
                                "object_display": "Account - Code: L01000 - Name: ASSet - Mother COA - Path: ASSet for Tanvir Constructions Limited",
                                "time": "10:11:39",
                                "timestamp": "2025-12-04T10:11:39.500641+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L01000 - Name: ASSet - Mother COA - Path: ASSet for Tanvir Constructions Limited"
                            },
                            {
                                "id": "ddea1093-c8a9-43d4-bd56-98e6a4f970b1",
                                "object_id": "65",
                                "object_display": "Account - Code: L01000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited",
                                "time": "10:11:31",
                                "timestamp": "2025-12-04T10:11:31.568133+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "65",
                                        "display": "Set Id to 65"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L01000",
                                        "display": "Set Code to L01000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "ASS",
                                        "display": "Set Name to ASS"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:06:59.827429+06:00",
                                        "display": "Set Created At to 2025-12-04T16:06:59.827429+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:06:59.827441+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:06:59.827441+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123213",
                                        "display": "Set Description to 123213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L01000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited"
                            },
                            {
                                "id": "4123f608-491a-41f0-8468-5fcbb53d5c09",
                                "object_id": "65",
                                "object_display": "Account - Code: L01000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited",
                                "time": "10:06:59",
                                "timestamp": "2025-12-04T10:06:59.828805+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L01000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited"
                            },
                            {
                                "id": "69ab31f5-5b52-47f2-be92-aa06f232ede9",
                                "object_id": "64",
                                "object_display": "Account - Code: L01000 - Name: Ass - Mother COA - Path: Ass for Tanvir Constructions Limited",
                                "time": "10:06:52",
                                "timestamp": "2025-12-04T10:06:52.263184+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "64",
                                        "display": "Set Id to 64"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "L01000",
                                        "display": "Set Code to L01000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "Ass",
                                        "display": "Set Name to Ass"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:05:50.352455+06:00",
                                        "display": "Set Created At to 2025-12-04T16:05:50.352455+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:05:50.352472+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:05:50.352472+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123",
                                        "display": "Set Description to 123"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: L01000 - Name: Ass - Mother COA - Path: Ass for Tanvir Constructions Limited"
                            },
                            {
                                "id": "7ea574c5-1a83-4fa4-a519-a4abcf4486c2",
                                "object_id": "64",
                                "object_display": "Account - Code: L01000 - Name: Ass - Mother COA - Path: Ass for Tanvir Constructions Limited",
                                "time": "10:05:50",
                                "timestamp": "2025-12-04T10:05:50.353849+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: L01000 - Name: Ass - Mother COA - Path: Ass for Tanvir Constructions Limited"
                            },
                            {
                                "id": "026a6aee-eb78-40ff-aad3-987c702bbd31",
                                "object_id": "63",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "10:05:42",
                                "timestamp": "2025-12-04T10:05:42.667299+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "63",
                                        "display": "Set Id to 63"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "1000",
                                        "display": "Set Code to 1000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "Asset",
                                        "display": "Set Name to Asset"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:04:57.524079+06:00",
                                        "display": "Set Created At to 2025-12-04T16:04:57.524079+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:04:57.524090+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:04:57.524090+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "213",
                                        "display": "Set Description to 213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "4671b8dc-5f0b-4d1d-870b-edcdf7f540c6",
                                "object_id": "63",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "10:04:57",
                                "timestamp": "2025-12-04T10:04:57.526102+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "13ba163a-2333-4e6e-944f-b3a06903aeff",
                                "object_id": "62",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "10:04:49",
                                "timestamp": "2025-12-04T10:04:49.576805+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "62",
                                        "display": "Set Id to 62"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "1000",
                                        "display": "Set Code to 1000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "Asset",
                                        "display": "Set Name to Asset"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:04:18.500252+06:00",
                                        "display": "Set Created At to 2025-12-04T16:04:18.500252+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:04:18.500264+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:04:18.500264+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "213",
                                        "display": "Set Description to 213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "4272df3c-2034-4e26-9084-ac8c4115d8a9",
                                "object_id": "62",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "10:04:18",
                                "timestamp": "2025-12-04T10:04:18.502324+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "6bb9b182-5b66-403f-8a23-40f2b3980262",
                                "object_id": "61",
                                "object_display": "Account - Code: 1000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited",
                                "time": "10:04:08",
                                "timestamp": "2025-12-04T10:04:08.740962+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "61",
                                        "display": "Set Id to 61"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "1000",
                                        "display": "Set Code to 1000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "ASS",
                                        "display": "Set Name to ASS"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:00:54.530674+06:00",
                                        "display": "Set Created At to 2025-12-04T16:00:54.530674+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:00:54.530685+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:00:54.530685+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123",
                                        "display": "Set Description to 123"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 1000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited"
                            },
                            {
                                "id": "d611c76e-fde9-4b30-83e5-104f1fadeb11",
                                "object_id": "61",
                                "object_display": "Account - Code: 1000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited",
                                "time": "10:00:54",
                                "timestamp": "2025-12-04T10:00:54.532019+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1000 - Name: ASS - Mother COA - Path: ASS for Tanvir Constructions Limited"
                            },
                            {
                                "id": "3f358467-d8b2-4a55-8a1b-6073d256b4e1",
                                "object_id": "55",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "10:00:46",
                                "timestamp": "2025-12-04T10:00:46.958915+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "55",
                                        "display": "Set Id to 55"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "1000",
                                        "display": "Set Code to 1000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "Asset",
                                        "display": "Set Name to Asset"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:12:48.134360+06:00",
                                        "display": "Set Created At to 2025-12-04T15:12:48.134360+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:12:48.134374+06:00",
                                        "display": "Set Updated At to 2025-12-04T15:12:48.134374+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123213",
                                        "display": "Set Description to 123213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "9a2b1368-9b2e-4095-b1e1-fa874b0424b9",
                                "object_id": "56",
                                "object_display": "Account - Code: 2000 - Name: Cash123 - Mother COA - Path: Cash123 for Tanvir Constructions Limited",
                                "time": "10:00:44",
                                "timestamp": "2025-12-04T10:00:44.403150+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "56",
                                        "display": "Set Id to 56"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "2000",
                                        "display": "Set Code to 2000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "Cash123",
                                        "display": "Set Name to Cash123"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:21:34.144493+06:00",
                                        "display": "Set Created At to 2025-12-04T15:21:34.144493+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:21:34.144504+06:00",
                                        "display": "Set Updated At to 2025-12-04T15:21:34.144504+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "123213213213",
                                        "display": "Set Description to 123213213213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "LIABILITY",
                                        "display": "Set Account Type to LIABILITY"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 2000 - Name: Cash123 - Mother COA - Path: Cash123 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "5eccbf33-dcfa-4119-9b86-0c16973a87c3",
                                "object_id": "58",
                                "object_display": "Account - Code: 4000 - Name: qweqwe - Mother COA - Path: qweqwe for Tanvir Constructions Limited",
                                "time": "10:00:41",
                                "timestamp": "2025-12-04T10:00:41.891313+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "58",
                                        "display": "Set Id to 58"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "4000",
                                        "display": "Set Code to 4000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "qweqwe",
                                        "display": "Set Name to qweqwe"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:55:27.768287+06:00",
                                        "display": "Set Created At to 2025-12-04T15:55:27.768287+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:55:27.768301+06:00",
                                        "display": "Set Updated At to 2025-12-04T15:55:27.768301+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "213213213",
                                        "display": "Set Description to 213213213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "REVENUE",
                                        "display": "Set Account Type to REVENUE"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 4000 - Name: qweqwe - Mother COA - Path: qweqwe for Tanvir Constructions Limited"
                            },
                            {
                                "id": "6e64e6c8-d9ea-43f2-9634-47819e9a4682",
                                "object_id": "57",
                                "object_display": "Account - Code: 3000 - Name: OPPOPO - Mother COA - Path: OPPOPO for Tanvir Constructions Limited",
                                "time": "10:00:39",
                                "timestamp": "2025-12-04T10:00:39.905239+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "57",
                                        "display": "Set Id to 57"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "3000",
                                        "display": "Set Code to 3000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "OPPOPO",
                                        "display": "Set Name to OPPOPO"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:42:43.236657+06:00",
                                        "display": "Set Created At to 2025-12-04T15:42:43.236657+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:42:43.236669+06:00",
                                        "display": "Set Updated At to 2025-12-04T15:42:43.236669+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "213213",
                                        "display": "Set Description to 213213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "EQUITY",
                                        "display": "Set Account Type to EQUITY"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 3000 - Name: OPPOPO - Mother COA - Path: OPPOPO for Tanvir Constructions Limited"
                            },
                            {
                                "id": "02b71177-6d4d-4630-a096-3e0836733010",
                                "object_id": "60",
                                "object_display": "Account - Code: 5000 - Name: 8585 - Mother COA - Path: 8585 for Tanvir Constructions Limited",
                                "time": "10:00:37",
                                "timestamp": "2025-12-04T10:00:37.462116+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "60",
                                        "display": "Set Id to 60"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "5000",
                                        "display": "Set Code to 5000"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "8585",
                                        "display": "Set Name to 8585"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "0",
                                        "display": "Set Level to 0"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent to None"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:00:22.858899+06:00",
                                        "display": "Set Created At to 2025-12-04T16:00:22.858899+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T16:00:22.858910+06:00",
                                        "display": "Set Updated At to 2025-12-04T16:00:22.858910+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "",
                                        "display": "Set Description to "
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "EXPENSE",
                                        "display": "Set Account Type to EXPENSE"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "DEBIT",
                                        "display": "Set Normal Balance to DEBIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "None",
                                        "display": "Set Parent Details to None"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 5000 - Name: 8585 - Mother COA - Path: 8585 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "f5b5153e-b26c-4913-b4b2-56877bb503f3",
                                "object_id": "60",
                                "object_display": "Account - Code: 5000 - Name: 8585 - Mother COA - Path: 8585 for Tanvir Constructions Limited",
                                "time": "10:00:22",
                                "timestamp": "2025-12-04T10:00:22.861231+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 5000 - Name: 8585 - Mother COA - Path: 8585 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "0af63bfe-a121-4202-897e-75cc653bee7c",
                                "object_id": "59",
                                "object_display": "Account - Code: 1100 - Name: Asset2 - Mother COA - Path: Asset > Asset2 for Tanvir Constructions Limited",
                                "time": "09:56:35",
                                "timestamp": "2025-12-04T09:56:35.982999+00:00",
                                "action": "DELETE",
                                "action_display": "Delete",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "id",
                                        "field_name": "Id",
                                        "old_value": "N/A",
                                        "new_value": "59",
                                        "display": "Set Id to 59"
                                    },
                                    {
                                        "field": "code",
                                        "field_name": "Code",
                                        "old_value": "N/A",
                                        "new_value": "1100",
                                        "display": "Set Code to 1100"
                                    },
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "N/A",
                                        "new_value": "Asset2",
                                        "display": "Set Name to Asset2"
                                    },
                                    {
                                        "field": "level",
                                        "field_name": "Level",
                                        "old_value": "N/A",
                                        "new_value": "1",
                                        "display": "Set Level to 1"
                                    },
                                    {
                                        "field": "parent",
                                        "field_name": "Parent",
                                        "old_value": "N/A",
                                        "new_value": "55",
                                        "display": "Set Parent to 55"
                                    },
                                    {
                                        "field": "company",
                                        "field_name": "Company",
                                        "old_value": "N/A",
                                        "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
                                        "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
                                    },
                                    {
                                        "field": "children",
                                        "field_name": "Children",
                                        "old_value": "N/A",
                                        "new_value": "[]",
                                        "display": "Set Children to []"
                                    },
                                    {
                                        "field": "is_active",
                                        "field_name": "Is Active",
                                        "old_value": "N/A",
                                        "new_value": "True",
                                        "display": "Set Is Active to True"
                                    },
                                    {
                                        "field": "is_header",
                                        "field_name": "Is Header",
                                        "old_value": "N/A",
                                        "new_value": "False",
                                        "display": "Set Is Header to False"
                                    },
                                    {
                                        "field": "can_delete",
                                        "field_name": "Can Delete",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Can Delete to N/A"
                                    },
                                    {
                                        "field": "created_at",
                                        "field_name": "Created At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:56:26.448842+06:00",
                                        "display": "Set Created At to 2025-12-04T15:56:26.448842+06:00"
                                    },
                                    {
                                        "field": "updated_at",
                                        "field_name": "Updated At",
                                        "old_value": "N/A",
                                        "new_value": "2025-12-04T15:56:26.448853+06:00",
                                        "display": "Set Updated At to 2025-12-04T15:56:26.448853+06:00"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "N/A",
                                        "new_value": "213213",
                                        "display": "Set Description to 213213"
                                    },
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "N/A",
                                        "new_value": "ASSET",
                                        "display": "Set Account Type to ASSET"
                                    },
                                    {
                                        "field": "company_name",
                                        "field_name": "Company Name",
                                        "old_value": "N/A",
                                        "new_value": "Tanvir Constructions Limited",
                                        "display": "Set Company Name to Tanvir Constructions Limited"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "N/A",
                                        "new_value": "CREDIT",
                                        "display": "Set Normal Balance to CREDIT"
                                    },
                                    {
                                        "field": "parent_details",
                                        "field_name": "Parent Details",
                                        "old_value": "N/A",
                                        "new_value": "N/A",
                                        "display": "Set Parent Details to N/A"
                                    },
                                    {
                                        "field": "created_by_user_type",
                                        "field_name": "Created By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Created By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "updated_by_user_type",
                                        "field_name": "Updated By User Type",
                                        "old_value": "N/A",
                                        "new_value": "DJANGO_AUTH",
                                        "display": "Set Updated By User Type to DJANGO_AUTH"
                                    },
                                    {
                                        "field": "created_by_user_display_name",
                                        "field_name": "Created By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Created By User Display Name to TCL10114"
                                    },
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "N/A",
                                        "new_value": "TCL10114",
                                        "display": "Set Updated By User Display Name to TCL10114"
                                    }
                                ],
                                "changes_count": 21,
                                "operation": null,
                                "summary": "Deleted Account - Code: 1100 - Name: Asset2 - Mother COA - Path: Asset > Asset2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "0b2890d2-7059-40ba-bd2a-7c32509f9771",
                                "object_id": "59",
                                "object_display": "Account - Code: 1100 - Name: Asset2 - Mother COA - Path: Asset > Asset2 for Tanvir Constructions Limited",
                                "time": "09:56:26",
                                "timestamp": "2025-12-04T09:56:26.450185+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1100 - Name: Asset2 - Mother COA - Path: Asset > Asset2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "bd63f60d-b15b-48b3-88ae-2484462a9088",
                                "object_id": "58",
                                "object_display": "Account - Code: 4000 - Name: qweqwe - Mother COA - Path: qweqwe for Tanvir Constructions Limited",
                                "time": "09:55:27",
                                "timestamp": "2025-12-04T09:55:27.770638+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 4000 - Name: qweqwe - Mother COA - Path: qweqwe for Tanvir Constructions Limited"
                            },
                            {
                                "id": "64daeb59-a524-4bbc-9f7c-20fb9e7d9263",
                                "object_id": "57",
                                "object_display": "Account - Code: 3000 - Name: OPPOPO - Mother COA - Path: OPPOPO for Tanvir Constructions Limited",
                                "time": "09:42:43",
                                "timestamp": "2025-12-04T09:42:43.238064+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 3000 - Name: OPPOPO - Mother COA - Path: OPPOPO for Tanvir Constructions Limited"
                            },
                            {
                                "id": "2f24f6d4-c279-4349-b28a-f07c05290542",
                                "object_id": "56",
                                "object_display": "Account - Code: 2000 - Name: Cash123 - Mother COA - Path: Cash123 for Tanvir Constructions Limited",
                                "time": "09:21:34",
                                "timestamp": "2025-12-04T09:21:34.146774+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 2000 - Name: Cash123 - Mother COA - Path: Cash123 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "f76f2999-e2b4-4280-b86c-4a6444d42c4c",
                                "object_id": "55",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "09:12:48",
                                "timestamp": "2025-12-04T09:12:48.136878+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            },
                            {
                                "id": "29a1bef5-ed63-4d7f-a50f-ecb4dc95cbc0",
                                "object_id": "54",
                                "object_display": "Account - Code: 1100 - Name: Building - Mother COA - Path: Asset2 > Building for Tanvir Constructions Limited",
                                "time": "04:42:35",
                                "timestamp": "2025-12-04T04:42:35.045199+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1100 - Name: Building - Mother COA - Path: Asset2 > Building for Tanvir Constructions Limited"
                            },
                            {
                                "id": "ad3cd581-5064-4beb-850b-53038dc0b47f",
                                "object_id": "53",
                                "object_display": "Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited",
                                "time": "04:42:21",
                                "timestamp": "2025-12-04T04:42:21.996905+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "EXPENSE",
                                        "new_value": "ASSET",
                                        "display": "Changed Account Type from EXPENSE to ASSET"
                                    }
                                ],
                                "changes_count": 1,
                                "operation": null,
                                "summary": "Updated Account Type for Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "7e4cfe97-2524-4908-85ad-471145c2bbfc",
                                "object_id": "53",
                                "object_display": "Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited",
                                "time": "04:42:18",
                                "timestamp": "2025-12-04T04:42:18.267841+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "LIABILITY",
                                        "new_value": "EXPENSE",
                                        "display": "Changed Account Type from LIABILITY to EXPENSE"
                                    }
                                ],
                                "changes_count": 1,
                                "operation": null,
                                "summary": "Updated Account Type for Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "d7cc6705-412f-440f-b896-5803d3b619ef",
                                "object_id": "53",
                                "object_display": "Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited",
                                "time": "04:41:55",
                                "timestamp": "2025-12-04T04:41:55.229126+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "account_type",
                                        "field_name": "Account Type",
                                        "old_value": "ASSET",
                                        "new_value": "LIABILITY",
                                        "display": "Changed Account Type from ASSET to LIABILITY"
                                    }
                                ],
                                "changes_count": 1,
                                "operation": null,
                                "summary": "Updated Account Type for Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "a7be652c-b942-4292-ba89-3e7e8b0f6a4a",
                                "object_id": "53",
                                "object_display": "Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited",
                                "time": "04:41:48",
                                "timestamp": "2025-12-04T04:41:48.184737+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Updated Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "ecb3811d-f759-40ec-9053-6db888a272f1",
                                "object_id": "53",
                                "object_display": "Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited",
                                "time": "04:40:21",
                                "timestamp": "2025-12-04T04:40:21.902937+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "123123",
                                        "new_value": "12321321213",
                                        "display": "Changed Description from 123123 to 12321321213"
                                    }
                                ],
                                "changes_count": 1,
                                "operation": null,
                                "summary": "Updated Description for Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "10f510c6-68fd-41f4-8e19-ae448fa0cc5f",
                                "object_id": "53",
                                "object_display": "Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited",
                                "time": "04:40:10",
                                "timestamp": "2025-12-04T04:40:10.042817+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "name",
                                        "field_name": "Name",
                                        "old_value": "Asset",
                                        "new_value": "Asset2",
                                        "display": "Changed Name from Asset to Asset2"
                                    },
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "123213",
                                        "new_value": "123123",
                                        "display": "Changed Description from 123213 to 123123"
                                    },
                                    {
                                        "field": "normal_balance",
                                        "field_name": "Normal Balance",
                                        "old_value": "DEBIT",
                                        "new_value": "CREDIT",
                                        "display": "Changed Normal Balance from DEBIT to CREDIT"
                                    }
                                ],
                                "changes_count": 3,
                                "operation": null,
                                "summary": "Updated 3 fields for Account - Code: 1000 - Name: Asset2 - Mother COA - Path: Asset2 for Tanvir Constructions Limited"
                            },
                            {
                                "id": "bec06f79-7bfb-45db-a765-c7e4cebb6953",
                                "object_id": "53",
                                "object_display": "Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited",
                                "time": "04:39:45",
                                "timestamp": "2025-12-04T04:39:45.799150+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10114 (TCL10114)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - Code: 1000 - Name: Asset - Mother COA - Path: Asset for Tanvir Constructions Limited"
                            }
                        ]
                    },
                    "November": {
                        "01": [
                            {
                                "id": "bf980aa7-2030-4f32-827d-78539f34895f",
                                "object_id": "52",
                                "object_display": "Account - ID: 52 - Code: 5280 - Name: Other Expenses - Path: Expenses > Operating Expenses > Other Expenses - Normal Balance: CREDIT for Tanvir Constructions Limited",
                                "time": "07:03:51",
                                "timestamp": "2025-11-01T07:03:51.717234+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10095 (TCL10095)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - ID: 52 - Code: 5280 - Name: Other Expenses - Path: Expenses > Operating Expenses > Other Expenses - Normal Balance: CREDIT for Tanvir Constructions Limited"
                            }
                        ]
                    },
                    "October": {
                        "30": [
                            {
                                "id": "008e412c-0f0a-471d-bee0-6dbe60dd624e",
                                "object_id": "51",
                                "object_display": "Account - ID: 51 - Code: 5270 - Name: Overhead Expenses - Path: Expenses > Operating Expenses > Overhead Expenses for Tanvir Constructions Limited",
                                "time": "10:25:59",
                                "timestamp": "2025-10-30T10:25:59.673851+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10095 (TCL10095)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "updated_by_user_display_name",
                                        "field_name": "Updated By User Display Name",
                                        "old_value": "None",
                                        "new_value": "TCL10095 (TCL10095)",
                                        "display": "Changed Updated By User Display Name from None to TCL10095 (TCL10095)"
                                    }
                                ],
                                "changes_count": 1,
                                "operation": null,
                                "summary": "Updated Updated By User Display Name for Account - ID: 51 - Code: 5270 - Name: Overhead Expenses - Path: Expenses > Operating Expenses > Overhead Expenses for Tanvir Constructions Limited"
                            },
                            {
                                "id": "7da1fe08-3e6c-4899-b98f-f3fa26fa2231",
                                "object_id": "51",
                                "object_display": "Account - ID: 51 - Code: 5270 - Name: Overhead Expenses - Path: Expenses > Operating Expenses > Overhead Expenses for Tanvir Constructions Limited",
                                "time": "07:03:34",
                                "timestamp": "2025-10-30T07:03:34.234790+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10095 (TCL10095)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Updated Account - ID: 51 - Code: 5270 - Name: Overhead Expenses - Path: Expenses > Operating Expenses > Overhead Expenses for Tanvir Constructions Limited"
                            },
                            {
                                "id": "2f0c64f1-e8ae-48aa-a1a5-5fee15b2162d",
                                "object_id": "51",
                                "object_display": "Account - ID: 51 - Code: 5270 - Name: Overhead Expenses - Path: Expenses > Operating Expenses > Overhead Expenses for Tanvir Constructions Limited",
                                "time": "06:59:45",
                                "timestamp": "2025-10-30T06:59:45.897341+00:00",
                                "action": "UPDATE",
                                "action_display": "Update",
                                "performed_by": "TCL10095 (TCL10095)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [
                                    {
                                        "field": "description",
                                        "field_name": "Description",
                                        "old_value": "Covers all the expenses of company's overhead cost.",
                                        "new_value": "Updated description",
                                        "display": "Changed Description from Covers all the expenses of company's overhead cost. to Updated description"
                                    }
                                ],
                                "changes_count": 1,
                                "operation": null,
                                "summary": "Updated Description for Account - ID: 51 - Code: 5270 - Name: Overhead Expenses - Path: Expenses > Operating Expenses > Overhead Expenses for Tanvir Constructions Limited"
                            },
                            {
                                "id": "cbec430c-1def-4e38-b782-ebb8e67cf318",
                                "object_id": "51",
                                "object_display": "Account - ID: 51 - Code: 5270 - Name: Overhead Expenses - Path: Expenses > Operating Expenses > Overhead Expenses for Tanvir Constructions Limited",
                                "time": "06:33:04",
                                "timestamp": "2025-10-30T06:33:04.576617+00:00",
                                "action": "CREATE",
                                "action_display": "Create",
                                "performed_by": "TCL10095 (TCL10095)",
                                "user_type": "HRM User",
                                "ip_address": "127.0.0.1",
                                "changes_made": [],
                                "changes_count": 0,
                                "operation": null,
                                "summary": "Created Account - ID: 51 - Code: 5270 - Name: Overhead Expenses - Path: Expenses > Operating Expenses > Overhead Expenses for Tanvir Constructions Limited"
                            }
                        ]
                    }
                }
            }
        }
        return data;
    }

    // Build hierarchical tree structure for a given set of accounts
    const buildAccountTree = (accountsData) => {
        if (!Array.isArray(accountsData) || accountsData.length === 0) {
            setAccountTree([]);
            return;
        }

        // Create a map of all accounts by ID
        const accountMap = {};
        accountsData.forEach(account => {
            accountMap[account.id] = { ...account, children: [] };
        });

        // Build the tree structure
        const tree = [];
        accountsData.forEach(account => {
            if (account.parent && accountMap[account.parent]) {
                accountMap[account.parent].children.push(accountMap[account.id]);
            } else {
                tree.push(accountMap[account.id]);
            }
        });

        setAccountTree(tree);
    };

    // Build tree for a specific level's accounts
    const buildLevelTree = (levelAccounts) => {
        if (!Array.isArray(levelAccounts) || levelAccounts.length === 0) {
            return [];
        }

        const accountMap = {};
        levelAccounts.forEach(account => {
            accountMap[account.id] = { ...account, children: [] };
        });

        const tree = [];
        levelAccounts.forEach(account => {
            if (account.parent && accountMap[account.parent]) {
                accountMap[account.parent].children.push(accountMap[account.id]);
            } else {
                tree.push(accountMap[account.id]);
            }
        });

        return tree;
    };

    // Get filtered tree based on search and filters
    const getFilteredTree = () => {
        return accountTree.filter(account => filterAccount(account));
    };

    // Get filtered accounts for list view
    const getFilteredAccounts = () => {
        return accounts.filter(account => {
            // Search filter
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                const matchesSearch =
                    account.name?.toLowerCase().includes(search) ||
                    account.code?.toLowerCase().includes(search);
                if (!matchesSearch) return false;
            }

            // Account type filter
            if (filterAccountType && account.account_type?.toUpperCase() !== filterAccountType) {
                return false;
            }

            // Active/Inactive filter
            if (!showInactive && !account.is_active) {
                return false;
            }

            return true;
        });
    };

    // Filter individual account and its children
    const filterAccount = (account) => {
        // Search filter
        if (searchTerm) {
            const search = searchTerm.toLowerCase();
            const matchesSearch =
                account.name?.toLowerCase().includes(search) ||
                account.code?.toLowerCase().includes(search);

            // If account matches, include it
            if (matchesSearch) return true;

            // If any child matches, include the parent
            if (account.children && account.children.length > 0) {
                const hasMatchingChild = account.children.some(child => filterAccount(child));
                if (hasMatchingChild) return true;
            }

            return false;
        }

        // Account type filter
        if (filterAccountType && account.account_type?.toUpperCase() !== filterAccountType) {
            // But if it has children that match, include it
            if (account.children && account.children.length > 0) {
                const hasMatchingChild = account.children.some(child => filterAccount(child));
                if (hasMatchingChild) return true;
            }
            return false;
        }

        // Active/Inactive filter
        if (!showInactive && !account.is_active) {
            return false;
        }

        return true;
    };

    // Filter accounts for a specific level
    const filterLevelAccounts = (levelAccounts) => {
        return levelAccounts.filter(account => {
            // Search filter
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                const matchesSearch =
                    account.name?.toLowerCase().includes(search) ||
                    account.code?.toLowerCase().includes(search);
                if (!matchesSearch) return false;
            }

            // Account type filter
            if (filterAccountType && account.account_type?.toUpperCase() !== filterAccountType) {
                return false;
            }

            // Active/Inactive filter
            if (!showInactive && !account.is_active) {
                return false;
            }

            return true;
        });
    };

    // Modal Handlers
    const handleShowModal = (mode, account = null, parent = null, entityId = '') => {
        setModalMode(mode);
        setSelectedAccount(account);
        setParentAccount(parent);
        setSelectedEntityId(entityId);
        setModalError('');
        setShowModal(true);
    };

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setModalMode('create');
        setSelectedAccount(null);
        setParentAccount(null);
        setSelectedEntityId('');
        setModalError('');
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);
            setModalError('');

            if (modalMode === 'create') {
                await accountApi.create(formData);
                showAlert('Account created successfully', 'success');
            } else if (modalMode === 'edit') {
                await accountApi.update(selectedAccount.id, formData);
                showAlert('Account updated successfully', 'success');
            }

            // Fetch fresh data from API without page reload
            await fetchAccounts();
            handleCloseModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Handlers
    const handleShowDeleteModal = (account) => {
        setAccountToDelete(account);
        setDeleteError('');
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setAccountToDelete(null);
        setDeleteError('');
    };

    const handleConfirmDelete = async () => {
        if (!accountToDelete) return;

        try {
            setSubmitting(true);
            setDeleteError('');
            await accountApi.delete(accountToDelete.id);
            showAlert('Account deleted successfully', 'success');

            // Fetch fresh data from API without page reload
            await fetchAccounts();
            handleCloseDeleteModal();
        } catch (error) {
            setDeleteError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const isMultipleCOA = utilityData?.coa_type === 'MULTIPLE';
    const levels = isMultipleCOA ? Object.keys(accountsByLevel).sort() : [];

    // Effects
    useEffect(() => {
        fetchInitialUtilities();
    }, []);

    useEffect(() => {
        if (selectedCompany) {
            fetchUtilitiesWithCompany(selectedCompany);
        }
    }, [selectedCompany]);

    useEffect(() => {
        if (selectedCompany && utilityData) {
            fetchAccounts();
        }
    }, [selectedCompany, utilityData]);

    // Initialize accordion keys when levels change
    useEffect(() => {
        if (isMultipleCOA && levels.length > 0) {
            // Open first accordion by default
            setActiveAccordionKeys(['0']);
        }
    }, [levels.length, isMultipleCOA]);

    // Expand/Collapse All Handler
    const handleExpandCollapseAll = () => {
        const newExpandState = !expandAll;
        setExpandAll(newExpandState);

        // If expanding, open all accordion items
        if (newExpandState && isMultipleCOA) {
            const allKeys = levels.map((_, index) => index.toString());
            setActiveAccordionKeys(allKeys);
        } else if (!newExpandState && isMultipleCOA) {
            // When collapsing, keep accordions open but collapse tree nodes
            // Or optionally close accordions: setActiveAccordionKeys([]);
        }
    };

    // Loading state
    if (permissionsLoading || loadingUtils) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" role="status">
                    <span className="visually-hidden">Loading...</span>
                </Spinner>
            </div>
        );
    }


    return (
        <PageAccessGuard featureName="chart-of-accounts" requiredAction="view">
            <>
                <PageTitle
                    subName="Accounting"
                    title="Chart of Accounts"
                />

                {/* Alert */}
                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        {alert.message}
                    </Alert>
                )}

                {/* Company Selection */}
                <Row className="mb-3">
                    <Col xl={12}>
                        <Card>
                            <CardBody>
                                <Row className="align-items-center">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="mb-2">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="me-1" />
                                                Select Company
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => setSelectedCompany(e.target.value)}
                                                disabled={loadingUtils}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.company_name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    {selectedCompany && utilityData && (
                                        <Col md={8}>
                                            <div className="d-flex gap-2 align-items-center justify-content-end">
                                                <Badge bg="info" className="px-3 py-2">
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                    COA Type: {utilityData.coa_type || 'N/A'}
                                                </Badge>
                                                {utilityData.coa_entity_type && (
                                                    <Badge bg="secondary" className="px-3 py-2">
                                                        <IconifyIcon icon="solar:tag-broken" className="me-1" />
                                                        Entity: {utilityData.coa_entity_type}
                                                    </Badge>
                                                )}
                                            </div>
                                        </Col>
                                    )}
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Main Content */}
                {selectedCompany ? (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <Row className="align-items-center">
                                        <Col>
                                            <h4 className="mb-0">
                                                <IconifyIcon icon="solar:folder-open-broken" className="me-2" />
                                                Accounts
                                            </h4>
                                        </Col>
                                        <Col xs="auto" className="d-flex gap-2">
                                            {uiPermissions.canAuditView && (
                                                <Button
                                                    variant="secondary"
                                                    onClick={handleShowHistoryModal}
                                                    disabled={loading}
                                                >
                                                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                                    History
                                                </Button>
                                            )}
                                            {uiPermissions.canCreate && (
                                                <Button
                                                    variant="primary"
                                                    onClick={() => handleShowModal('create')}
                                                    disabled={loading}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Root Account
                                                </Button>
                                            )}
                                        </Col>
                                    </Row>
                                </CardHeader>

                                <CardBody>
                                    {/* Filters and Actions */}
                                    <Row className="mb-3">
                                        <Col md={4}>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    placeholder="Search accounts..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Select
                                                value={filterAccountType}
                                                onChange={(e) => setFilterAccountType(e.target.value)}
                                            >
                                                <option value="">All Account Types</option>
                                                {utilityData?.account_types?.map(type => (
                                                    <option key={type} value={type.toUpperCase()}>
                                                        {type}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Col>
                                        <Col md={5} className="text-end">
                                            <ButtonGroup>
                                                {!isMultipleCOA && (
                                                    <>
                                                        <Button
                                                            variant={viewMode === 'tree' ? 'primary' : 'outline-primary'}
                                                            onClick={() => setViewMode('tree')}
                                                        >
                                                            <IconifyIcon icon="solar:sidebar-code-broken" className="me-1" />
                                                            Tree View
                                                        </Button>
                                                        <Button
                                                            variant={viewMode === 'list' ? 'primary' : 'outline-primary'}
                                                            onClick={() => setViewMode('list')}
                                                        >
                                                            <IconifyIcon icon="solar:list-broken" className="me-1" />
                                                            List View
                                                        </Button>
                                                    </>
                                                )}
                                            </ButtonGroup>
                                            {(viewMode === 'tree' || isMultipleCOA) && (
                                                <Button
                                                    variant="outline-secondary"
                                                    onClick={handleExpandCollapseAll}
                                                    className="ms-2"
                                                    title={expandAll ? 'Collapse all accounts' : 'Expand all accounts'}
                                                >
                                                    <IconifyIcon
                                                        icon={expandAll ? "solar:minimize-square-2-broken" : "solar:maximize-square-2-broken"}
                                                        className="me-1"
                                                    />
                                                    {expandAll ? 'Collapse All' : 'Expand All'}
                                                </Button>
                                            )}
                                            <Form.Check
                                                type="switch"
                                                label="Show Inactive"
                                                checked={showInactive}
                                                onChange={(e) => setShowInactive(e.target.checked)}
                                                className="d-inline-block ms-3"
                                            />
                                        </Col>
                                    </Row>

                                    {/* Content */}
                                    {loading ? (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" role="status">
                                                <span className="visually-hidden">Loading...</span>
                                            </Spinner>
                                            <p className="mt-2 text-muted">Loading accounts...</p>
                                        </div>
                                    ) : isMultipleCOA ? (
                                        /* MULTIPLE COA - Show Mother COA + Entity COA in Accordions */
                                        (motherCoa.length > 0 || levels.length > 0) ? (
                                            <>
                                                {/* Mother COA Section - Always show if exists */}
                                                {motherCoa.length > 0 && (
                                                    <div className="mother-coa-section mt-4">
                                                        <div className="mother-coa-header">
                                                            <div className="d-flex align-items-center justify-content-between">
                                                                <div className="d-flex align-items-center">
                                                                    <div className="icon-wrapper">
                                                                        <IconifyIcon icon="solar:folder-bold-duotone" className="me-2 text-warning" style={{ fontSize: '1.5rem', color: '#ffc107' }} />
                                                                    </div>
                                                                    <div>
                                                                        <h5 className="mb-0">
                                                                            Mother Chart of Accounts
                                                                        </h5>
                                                                        <div className="subtitle">
                                                                            Base accounts inherited by all entities
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <span className="section-badge section-badge-mother">
                                                                        {filterLevelAccounts(motherCoa).length} {filterLevelAccounts(motherCoa).length === 1 ? 'Account' : 'Accounts'}
                                                                    </span>
                                                                    {uiPermissions.canCreate && (
                                                                        <Button
                                                                            variant="warning"
                                                                            size="sm"
                                                                            onClick={() => handleShowModal('create', null, null, 'MOTHER_COA')}
                                                                            title="Add Root Account to Mother COA"
                                                                        >
                                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                            Add Account
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="mother-coa-body">
                                                            {filterLevelAccounts(motherCoa).length > 0 ? (
                                                                <div className="table-responsive">
                                                                    <Table className="mb-0 account-tree-table">
                                                                        <thead>
                                                                            <tr>
                                                                                <th style={{ width: '35%' }}>Account Name</th>
                                                                                <th style={{ width: '12%' }}>Code</th>
                                                                                <th style={{ width: '12%' }}>Type</th>
                                                                                <th style={{ width: '10%' }}>Balance</th>
                                                                                <th style={{ width: '18%' }}>Description</th>
                                                                                <th style={{ width: '13%' }}>Actions</th>
                                                                            </tr>
                                                                        </thead>
                                                                        <tbody>
                                                                            {buildLevelTree(filterLevelAccounts(motherCoa)).map(account => (
                                                                                <AccountTreeNode
                                                                                    key={`${account.id}-${expandAll}`}
                                                                                    account={account}
                                                                                    level={0}
                                                                                    uiPermissions={uiPermissions}
                                                                                    onAddChild={(acc) => handleShowModal('create', null, acc)}
                                                                                    onEdit={(acc) => handleShowModal('edit', acc)}
                                                                                    onView={(acc) => handleShowModal('view', acc)}
                                                                                    onDelete={handleShowDeleteModal}
                                                                                    accountTypeColors={accountTypeColors}
                                                                                    expandAll={expandAll}
                                                                                />
                                                                            ))}
                                                                        </tbody>
                                                                    </Table>
                                                                </div>
                                                            ) : (
                                                                <div className="section-empty-state">
                                                                    <IconifyIcon icon="solar:folder-open-broken" />
                                                                    <p className="mb-0">No accounts in Mother COA match your filters</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                                <hr />

                                                {/* Entity COA Sections - Show in Accordions */}
                                                {levels.length > 0 && (
                                                    <div className="entity-coa-wrapper">
                                                        <div className="d-flex align-items-center mb-3">
                                                            <IconifyIcon icon="solar:buildings-2-bold-duotone" className="me-2 text-info" style={{ fontSize: '1.5rem' }} />
                                                            <h5 className="mb-0 text-info">Entity Chart of Accounts</h5>
                                                        </div>
                                                        <Accordion
                                                            activeKey={activeAccordionKeys}
                                                            onSelect={(keys) => setActiveAccordionKeys(Array.isArray(keys) ? keys : [keys])}
                                                            alwaysOpen
                                                        >
                                                            {levels.map((level, index) => {
                                                                const levelAccounts = accountsByLevel[level] || [];
                                                                const filteredLevelAccounts = filterLevelAccounts(levelAccounts);
                                                                const levelTree = buildLevelTree(filteredLevelAccounts);

                                                                // Extract the actual entity UUID from the first account in this level
                                                                const entityId = levelAccounts.length > 0 ? levelAccounts[0].coa_entity_id : level;

                                                                // Skip rendering this level if no accounts match filters
                                                                if (filteredLevelAccounts.length === 0) {
                                                                    return null;
                                                                }

                                                                return (
                                                                    <Accordion.Item eventKey={index.toString()} key={level}>
                                                                        <Accordion.Header>
                                                                            <div className="d-flex align-items-center w-100 me-3">
                                                                                <div className="icon-wrapper me-2">
                                                                                    <IconifyIcon icon="solar:document-bold-duotone" style={{ fontSize: '1.3rem', color: '#0dcaf0' }} />
                                                                                </div>
                                                                                <div className="flex-grow-1">
                                                                                    <div className="entity-title">{level}</div>
                                                                                    <div className="entity-subtitle">
                                                                                        Entity-specific chart of accounts
                                                                                    </div>
                                                                                </div>
                                                                                <div className="d-flex align-items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                                                                    <span className="section-badge section-badge-entity">
                                                                                        {filteredLevelAccounts.length} {filteredLevelAccounts.length === 1 ? 'Account' : 'Accounts'}
                                                                                    </span>
                                                                                    {uiPermissions.canCreate && (
                                                                                        <Button
                                                                                            variant="info"
                                                                                            size="sm"
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                handleShowModal('create', null, null, entityId);
                                                                                            }}
                                                                                            title={`Add Root Account to ${level}`}
                                                                                        >
                                                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                                            Add Account
                                                                                        </Button>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </Accordion.Header>
                                                                        <Accordion.Body>
                                                                            {filteredLevelAccounts.length > 0 ? (
                                                                                <div className="table-responsive">
                                                                                    <Table className="mb-0 account-tree-table">
                                                                                        <thead>
                                                                                            <tr>
                                                                                                <th style={{ width: '35%' }}>Account Name</th>
                                                                                                <th style={{ width: '12%' }}>Code</th>
                                                                                                <th style={{ width: '12%' }}>Type</th>
                                                                                                <th style={{ width: '10%' }}>Balance</th>
                                                                                                <th style={{ width: '18%' }}>Description</th>
                                                                                                <th style={{ width: '13%' }}>Actions</th>
                                                                                            </tr>
                                                                                        </thead>
                                                                                        <tbody>
                                                                                            {levelTree.map(account => (
                                                                                                <AccountTreeNode
                                                                                                    key={`${account.id}-${expandAll}`}
                                                                                                    account={account}
                                                                                                    level={0}
                                                                                                    uiPermissions={uiPermissions}
                                                                                                    onAddChild={(acc) => handleShowModal('create', null, acc)}
                                                                                                    onEdit={(acc) => handleShowModal('edit', acc)}
                                                                                                    onView={(acc) => handleShowModal('view', acc)}
                                                                                                    onDelete={handleShowDeleteModal}
                                                                                                    accountTypeColors={accountTypeColors}
                                                                                                    expandAll={expandAll}
                                                                                                />
                                                                                            ))}
                                                                                        </tbody>
                                                                                    </Table>
                                                                                </div>
                                                                            ) : (
                                                                                <div className="section-empty-state">
                                                                                    <IconifyIcon icon="solar:folder-open-broken" />
                                                                                    <p className="mb-0">No accounts match your filters</p>
                                                                                </div>
                                                                            )}
                                                                        </Accordion.Body>
                                                                    </Accordion.Item>
                                                                );
                                                            })}
                                                        </Accordion>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <div className="text-center py-5 text-muted">
                                                <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                                                <h5>No Accounts Found</h5>
                                                <p>Start by creating your first account</p>
                                            </div>
                                        )
                                    ) : viewMode === 'tree' ? (
                                        /* SINGLE COA - Tree View */
                                        getFilteredTree().length > 0 ? (
                                            <div className="table-responsive">
                                                <Table className="mb-0 account-tree-table">
                                                    <thead className="table-light">
                                                        <tr>
                                                            <th style={{ width: '35%' }}>Account Name</th>
                                                            <th style={{ width: '12%' }}>Code</th>
                                                            <th style={{ width: '12%' }}>Type</th>
                                                            <th style={{ width: '10%' }}>Balance</th>
                                                            <th style={{ width: '18%' }}>Description</th>
                                                            <th style={{ width: '13%' }}>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {getFilteredTree().map(account => (
                                                            <AccountTreeNode
                                                                key={account.id}
                                                                account={account}
                                                                level={0}
                                                                uiPermissions={uiPermissions}
                                                                onAddChild={(acc) => handleShowModal('create', null, acc)}
                                                                onEdit={(acc) => handleShowModal('edit', acc)}
                                                                onView={(acc) => handleShowModal('view', acc)}
                                                                onDelete={handleShowDeleteModal}
                                                                accountTypeColors={accountTypeColors}
                                                                expandAll={expandAll}
                                                            />
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-5 text-muted">
                                                <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                                                <h5>No Accounts Found</h5>
                                                <p>
                                                    {searchTerm || filterAccountType
                                                        ? 'No accounts match your search criteria'
                                                        : 'Start by creating your first account'}
                                                </p>
                                            </div>
                                        )
                                    ) : (
                                        /* SINGLE COA - List View */
                                        getFilteredAccounts().length > 0 ? (
                                            <div className="table-responsive">
                                                <Table hover className="mb-0">
                                                    <thead className="table-light">
                                                        <tr>
                                                            <th>Code</th>
                                                            <th>Account Name</th>
                                                            <th>Type</th>
                                                            <th>Balance</th>
                                                            <th>Parent</th>
                                                            <th>Status</th>
                                                            <th>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {getFilteredAccounts().map(account => (
                                                            <tr key={account.id}>
                                                                <td>
                                                                    <code className="text-primary">{account.code}</code>
                                                                </td>
                                                                <td>
                                                                    <div className="fw-semibold">{account.name}</div>
                                                                    {account.description && (
                                                                        <small className="text-muted">
                                                                            {account.description.substring(0, 50)}
                                                                            {account.description.length > 50 ? '...' : ''}
                                                                        </small>
                                                                    )}
                                                                </td>
                                                                <td>
                                                                    <Badge bg={accountTypeColors[account.account_type] || 'secondary'}>
                                                                        {account.account_type}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={account.normal_balance === 'DEBIT' ? 'info' : 'warning'}>
                                                                        {account.normal_balance === 'DEBIT' ? 'DR' : 'CR'}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    {account.parent_name ? (
                                                                        <small className="text-muted">{account.parent_name}</small>
                                                                    ) : (
                                                                        <span className="text-muted">-</span>
                                                                    )}
                                                                </td>
                                                                <td>
                                                                    {account.is_active ? (
                                                                        <Badge bg="success">Active</Badge>
                                                                    ) : (
                                                                        <Badge bg="danger">Inactive</Badge>
                                                                    )}
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        {uiPermissions.canCreate && (
                                                                            <Button
                                                                                variant="soft-success"
                                                                                onClick={() => handleShowModal('create', null, account)}
                                                                                title="Add Child"
                                                                            >
                                                                                <IconifyIcon icon="solar:add-folder-bold" />
                                                                            </Button>
                                                                        )}
                                                                        <Button
                                                                            variant="soft-info"
                                                                            onClick={() => handleShowModal('view', account)}
                                                                            title="View"
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" />
                                                                        </Button>
                                                                        {uiPermissions.canUpdate && (
                                                                            <Button
                                                                                variant="soft-primary"
                                                                                onClick={() => handleShowModal('edit', account)}
                                                                                disabled={submitting}
                                                                                title="Edit"
                                                                            >
                                                                                <IconifyIcon icon="solar:pen-2-broken" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canDelete && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                onClick={() => handleShowDeleteModal(account)}
                                                                                disabled={submitting}
                                                                                title="Delete"
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-5 text-muted">
                                                <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                                                <h5>No Accounts Found</h5>
                                                <p>
                                                    {searchTerm || filterAccountType
                                                        ? 'No accounts match your search criteria'
                                                        : 'Start by creating your first account'}
                                                </p>
                                            </div>
                                        )
                                    )}
                                </CardBody>

                                {/* Footer */}
                                <div className="p-3 border-top">
                                    <Row>
                                        <Col md={6}>
                                            <span className="text-muted">
                                                Total Accounts: {accounts.length}
                                                {!showInactive && ` (${accounts.filter(a => !a.is_active).length} inactive hidden)`}
                                            </span>
                                        </Col>
                                    </Row>
                                </div>
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Please Select a Company</h5>
                                    <p className="text-muted">
                                        Select a company from the dropdown above to view and manage chart of accounts.
                                    </p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Account Modal */}
                <AccountModal
                    show={showModal}
                    mode={modalMode}
                    account={selectedAccount}
                    parentAccount={parentAccount}
                    utilityData={utilityData}
                    companyId={selectedCompany}
                    onHide={handleCloseModal}
                    onSave={handleSave}
                    submitting={submitting}
                    error={modalError}
                    uiPermissions={uiPermissions}
                    hasMotherCoa={motherCoa.length > 0}
                    totalAccountCount={totalAccountCount}
                    prefilledEntityId={selectedEntityId}  // NEW
                />

                {/* Delete Confirmation Modal */}
                <DeleteConfirmModal
                    show={showDeleteModal}
                    onHide={handleCloseDeleteModal}
                    onConfirm={handleConfirmDelete}
                    title="Delete Account"
                    message="Are you sure you want to delete this account? This action cannot be undone."
                    itemName={accountToDelete ? `${accountToDelete.code} - ${accountToDelete.name}` : ''}
                    submitting={submitting}
                    error={deleteError}
                />

                {/* History View Modal*/}
                <HistoryViewModal
                    show={showHistoryModal}
                    fetchData = {fetchHistory}
                    onHide={() => setShowHistoryModal(false)}
                />
            </>
        </PageAccessGuard>
    );
};

export default ChartOfAccountsPage;