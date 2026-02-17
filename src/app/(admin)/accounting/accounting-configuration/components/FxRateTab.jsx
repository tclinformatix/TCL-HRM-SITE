import { useState, useEffect } from 'react';
import {
    Button, Table, Spinner, InputGroup, Form, Col, Row, Badge, Alert
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { fxRateApi, currencyApi } from '../utils/accountingConfigApi';
import FxRateModal from '../modals/FxRateModal';
import DeleteConfirmModal from '../modals/DeleteConfirmModal';
import HistoryViewModal from '../modals/HistoryViewModal';
import formatDate from '@/utils/formatDate';
import RecordHistoryModal from '../modals/RecordHistoryModal';

const FxRateTab = ({ uiPermissions, showAlert, companyId }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [fxRates, setFxRates] = useState([]);
    const [filteredFxRates, setFilteredFxRates] = useState([]);
    const [currencies, setCurrencies] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCurrency, setFilterCurrency] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedFxRate, setSelectedFxRate] = useState(null);

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [fxRateToDelete, setFxRateToDelete] = useState(null);

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);

    // Fetch currencies for dropdown
    const fetchCurrencies = async () => {
        if (!companyId) return;

        try {
            const data = await currencyApi.getAll(companyId);
            setCurrencies(data);
        } catch (error) {
            console.error('Failed to fetch currencies:', error);
        }
    };

    // Fetch FX rates
    const fetchFxRates = async () => {
        if (!companyId) return;

        try {
            setLoading(true);
            const data = await fxRateApi.getAll(companyId);
            setFxRates(data);
        } catch (error) {
            showAlert(`Failed to load FX rates: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async (historyId = null) => {
        return (historyId) ? 
            await fxRateApi.getHistory(historyId) :
            await fxRateApi.getHistory();

        // const data =  
        // {
        //         "model_name": "Accounting Configuration",
        //         "model_type": "companyaccountingconfig",
        //         "total_changes": 37,
        //         "total_instances_affected": 1,
        //         "history": {
        //             "2025": {
        //                 "December": {
        //                     "08": [
        //                         {
        //                             "id": "496c0607-0671-43e7-b90d-138e63408c4a",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "11:23:51",
        //                             "timestamp": "2025-12-08T11:23:51.709430+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "0",
        //                                     "new_value": "2",
        //                                     "display": "Changed Sync Depth from 0 to 2"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type_display",
        //                                     "field_name": "Coa Entity Type Display",
        //                                     "old_value": "",
        //                                     "new_value": "Location/Branch",
        //                                     "display": "Changed Coa Entity Type Display from  to Location/Branch"
        //                                 }
        //                             ],
        //                             "changes_count": 4,
        //                             "operation": null,
        //                             "summary": "Updated 4 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "9a17e7f0-316d-4108-93db-c391e2f33bc2",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "11:13:14",
        //                             "timestamp": "2025-12-08T11:13:14.856456+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "5",
        //                                     "new_value": "0",
        //                                     "display": "Changed Sync Depth from 5 to 0"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type_display",
        //                                     "field_name": "Coa Entity Type Display",
        //                                     "old_value": "Location/Branch",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type Display from Location/Branch to "
        //                                 }
        //                             ],
        //                             "changes_count": 4,
        //                             "operation": null,
        //                             "summary": "Updated 4 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         }
        //                     ],
        //                     "07": [
        //                         {
        //                             "id": "b15fbc59-ee83-4cac-b690-243370233e53",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "11:21:22",
        //                             "timestamp": "2025-12-07T11:21:22.891829+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Updated Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "e9f8d842-8473-40d4-b38e-c6239366107a",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "09:18:18",
        //                             "timestamp": "2025-12-07T09:18:18.001696+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "0",
        //                                     "new_value": "5",
        //                                     "display": "Changed Sync Depth from 0 to 5"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type_display",
        //                                     "field_name": "Coa Entity Type Display",
        //                                     "old_value": "",
        //                                     "new_value": "Location/Branch",
        //                                     "display": "Changed Coa Entity Type Display from  to Location/Branch"
        //                                 }
        //                             ],
        //                             "changes_count": 4,
        //                             "operation": null,
        //                             "summary": "Updated 4 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "d886fe7e-759a-4da1-bdb7-f396333e5167",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "09:14:28",
        //                             "timestamp": "2025-12-07T09:14:28.373575+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "2",
        //                                     "new_value": "0",
        //                                     "display": "Changed Sync Depth from 2 to 0"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 },
        //                                 {
        //                                     "field": "max_hierarchy_depth",
        //                                     "field_name": "Max Hierarchy Depth",
        //                                     "old_value": "2",
        //                                     "new_value": "10",
        //                                     "display": "Changed Max Hierarchy Depth from 2 to 10"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type_display",
        //                                     "field_name": "Coa Entity Type Display",
        //                                     "old_value": "Location/Branch",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type Display from Location/Branch to "
        //                                 }
        //                             ],
        //                             "changes_count": 5,
        //                             "operation": null,
        //                             "summary": "Updated 5 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         }
        //                     ],
        //                     "04": [
        //                         {
        //                             "id": "cb23b67f-a34c-4d9d-a8df-fd02a14dc5f6",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "08:53:28",
        //                             "timestamp": "2025-12-04T08:53:28.297845+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "0",
        //                                     "new_value": "2",
        //                                     "display": "Changed Sync Depth from 0 to 2"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type_display",
        //                                     "field_name": "Coa Entity Type Display",
        //                                     "old_value": "",
        //                                     "new_value": "Location/Branch",
        //                                     "display": "Changed Coa Entity Type Display from  to Location/Branch"
        //                                 }
        //                             ],
        //                             "changes_count": 4,
        //                             "operation": null,
        //                             "summary": "Updated 4 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "5e5eae4e-da6e-4590-bcd9-24fb5e055377",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "08:53:19",
        //                             "timestamp": "2025-12-04T08:53:19.467384+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "2",
        //                                     "new_value": "0",
        //                                     "display": "Changed Sync Depth from 2 to 0"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type_display",
        //                                     "field_name": "Coa Entity Type Display",
        //                                     "old_value": "Location/Branch",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type Display from Location/Branch to "
        //                                 }
        //                             ],
        //                             "changes_count": 4,
        //                             "operation": null,
        //                             "summary": "Updated 4 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "a9a5694f-2463-4ff9-8cf1-b0fe8823a9c5",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "08:53:15",
        //                             "timestamp": "2025-12-04T08:53:15.852266+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "0",
        //                                     "new_value": "2",
        //                                     "display": "Changed Sync Depth from 0 to 2"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type_display",
        //                                     "field_name": "Coa Entity Type Display",
        //                                     "old_value": "",
        //                                     "new_value": "Location/Branch",
        //                                     "display": "Changed Coa Entity Type Display from  to Location/Branch"
        //                                 }
        //                             ],
        //                             "changes_count": 4,
        //                             "operation": null,
        //                             "summary": "Updated 4 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "d5c1e315-c5c1-421a-b5cd-04fd6c6b25ff",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "08:33:27",
        //                             "timestamp": "2025-12-04T08:33:27.124632+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "93188b76-cb59-484e-bd69-43533e27cf13",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "07:56:49",
        //                             "timestamp": "2025-12-04T07:56:49.267205+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "7dc8dfb2-e0d0-4c7a-8d1e-0859a063d912",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "07:56:45",
        //                             "timestamp": "2025-12-04T07:56:45.321193+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "edac97b2-83e1-4dec-bcb5-f25ae29bf11d",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "07:55:42",
        //                             "timestamp": "2025-12-04T07:55:42.685262+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "50326ace-5261-4169-805f-ee043ebf62e4",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "07:55:23",
        //                             "timestamp": "2025-12-04T07:55:23.829450+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "f3a30d92-01d2-4106-827f-104bbe3e1122",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "07:55:06",
        //                             "timestamp": "2025-12-04T07:55:06.184565+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "389af5db-7fa5-416c-817b-be0f997c008b",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "07:54:08",
        //                             "timestamp": "2025-12-04T07:54:08.820214+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "a8b3af91-9d3a-4a06-b293-c8301f1dc277",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "07:53:46",
        //                             "timestamp": "2025-12-04T07:53:46.210141+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "1918f043-3554-4096-8894-af68abaebb8f",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "07:53:37",
        //                             "timestamp": "2025-12-04T07:53:37.457763+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Updated Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "9cd4d3b6-7b21-4a7c-a076-4cd47e5874d5",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "07:52:17",
        //                             "timestamp": "2025-12-04T07:52:17.272797+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "54e5e463-75bd-4fa1-a1f1-93ba867bffd1",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "07:52:02",
        //                             "timestamp": "2025-12-04T07:52:02.727395+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "20030ac4-0317-4ef5-9eeb-ad56e7879bd7",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "07:51:37",
        //                             "timestamp": "2025-12-04T07:51:37.809565+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "LOCATION",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from LOCATION to "
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "6dfceaad-baa7-453a-be26-d0bb632367a7",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "07:51:29",
        //                             "timestamp": "2025-12-04T07:51:29.198037+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "LOCATION",
        //                                     "display": "Changed Coa Entity Type from  to LOCATION"
        //                                 }
        //                             ],
        //                             "changes_count": 2,
        //                             "operation": null,
        //                             "summary": "Updated 2 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "34c57fe5-8312-4bac-9c9b-cba51c88200e",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "07:51:10",
        //                             "timestamp": "2025-12-04T07:51:10.547035+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "2",
        //                                     "new_value": "0",
        //                                     "display": "Changed Sync Depth from 2 to 0"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "SISTER_CONCERN",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from SISTER_CONCERN to "
        //                                 }
        //                             ],
        //                             "changes_count": 3,
        //                             "operation": null,
        //                             "summary": "Updated 3 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         }
        //                     ],
        //                     "03": [
        //                         {
        //                             "id": "46da04d5-0e8d-494d-9612-ae651fb4961b",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "06:02:03",
        //                             "timestamp": "2025-12-03T06:02:03.665378+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "admin (None)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "SINGLE",
        //                                     "new_value": "MULTIPLE",
        //                                     "display": "Changed Coa Type from SINGLE to MULTIPLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "0",
        //                                     "new_value": "2",
        //                                     "display": "Changed Sync Depth from 0 to 2"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "",
        //                                     "new_value": "SISTER_CONCERN",
        //                                     "display": "Changed Coa Entity Type from  to SISTER_CONCERN"
        //                                 }
        //                             ],
        //                             "changes_count": 3,
        //                             "operation": null,
        //                             "summary": "Updated 3 fields for Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         }
        //                     ]
        //                 },
        //                 "November": {
        //                     "26": [
        //                         {
        //                             "id": "616f915f-a5e3-4d9a-8c12-c8f2f3e56f7e",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - MULTIPLE",
        //                             "time": "09:03:24",
        //                             "timestamp": "2025-11-26T09:03:24.357854+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10095 (TCL10095)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Updated Company Accounting Config for Tanvir Constructions Limited - MULTIPLE"
        //                         },
        //                         {
        //                             "id": "1eabc56e-ebd6-429f-941c-4a0f8b47139a",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "09:02:12",
        //                             "timestamp": "2025-11-26T09:02:12.110804+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10095 (TCL10095)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "fiscal_year_start_month",
        //                                     "field_name": "Fiscal Year Start Month",
        //                                     "old_value": "1",
        //                                     "new_value": "7",
        //                                     "display": "Changed Fiscal Year Start Month from 1 to 7"
        //                                 }
        //                             ],
        //                             "changes_count": 1,
        //                             "operation": null,
        //                             "summary": "Updated Fiscal Year Start Month for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         }
        //                     ],
        //                     "27": [
        //                         {
        //                             "id": "4a0f8822-f132-48f1-b3b2-5112b75f78ec",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "06:43:15",
        //                             "timestamp": "2025-11-27T06:43:15.793837+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "admin (None)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "coa_type",
        //                                     "field_name": "Coa Type",
        //                                     "old_value": "MULTIPLE",
        //                                     "new_value": "SINGLE",
        //                                     "display": "Changed Coa Type from MULTIPLE to SINGLE"
        //                                 },
        //                                 {
        //                                     "field": "sync_depth",
        //                                     "field_name": "Sync Depth",
        //                                     "old_value": "2",
        //                                     "new_value": "0",
        //                                     "display": "Changed Sync Depth from 2 to 0"
        //                                 },
        //                                 {
        //                                     "field": "coa_entity_type",
        //                                     "field_name": "Coa Entity Type",
        //                                     "old_value": "PROJECT",
        //                                     "new_value": "",
        //                                     "display": "Changed Coa Entity Type from PROJECT to "
        //                                 }
        //                             ],
        //                             "changes_count": 3,
        //                             "operation": null,
        //                             "summary": "Updated 3 fields for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         }
        //                     ],
        //                     "30": [
        //                         {
        //                             "id": "e8e54021-1f12-4acd-97cf-57eea9f96373",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "08:38:53",
        //                             "timestamp": "2025-11-30T08:38:53.303750+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "max_hierarchy_depth",
        //                                     "field_name": "Max Hierarchy Depth",
        //                                     "old_value": "5",
        //                                     "new_value": "2",
        //                                     "display": "Changed Max Hierarchy Depth from 5 to 2"
        //                                 }
        //                             ],
        //                             "changes_count": 1,
        //                             "operation": null,
        //                             "summary": "Updated Max Hierarchy Depth for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "87249d66-8459-41be-ae00-f917be49348c",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "08:38:30",
        //                             "timestamp": "2025-11-30T08:38:30.889159+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Updated Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "bb64acf0-584d-4960-b1a8-4df3e5b6d1ef",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "08:38:25",
        //                             "timestamp": "2025-11-30T08:38:25.991920+00:00",
        //                             "action": "CREATE",
        //                             "action_display": "Create",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Created Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         }
        //                     ]
        //                 },
        //                 "October": {
        //                     "29": [
        //                         {
        //                             "id": "37dbf9ee-e7f7-4193-8a42-c82dc350ad43",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited",
        //                             "time": "05:26:56",
        //                             "timestamp": "2025-10-29T05:26:56.313176+00:00",
        //                             "action": "DELETE",
        //                             "action_display": "Delete",
        //                             "performed_by": "TCL10095 (TCL10095)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "company",
        //                                     "field_name": "Company",
        //                                     "old_value": "N/A",
        //                                     "new_value": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                                     "display": "Set Company to 9dbef4fc-f248-4a40-bfe6-a1454436b893"
        //                                 },
        //                                 {
        //                                     "field": "currency",
        //                                     "field_name": "Currency",
        //                                     "old_value": "N/A",
        //                                     "new_value": "1",
        //                                     "display": "Set Currency to 1"
        //                                 },
        //                                 {
        //                                     "field": "created_at",
        //                                     "field_name": "Created At",
        //                                     "old_value": "N/A",
        //                                     "new_value": "2025-10-29T10:54:24.084686+06:00",
        //                                     "display": "Set Created At to 2025-10-29T10:54:24.084686+06:00"
        //                                 },
        //                                 {
        //                                     "field": "updated_at",
        //                                     "field_name": "Updated At",
        //                                     "old_value": "N/A",
        //                                     "new_value": "2025-10-29T11:13:55.196396+06:00",
        //                                     "display": "Set Updated At to 2025-10-29T11:13:55.196396+06:00"
        //                                 },
        //                                 {
        //                                     "field": "code_format",
        //                                     "field_name": "Code Format",
        //                                     "old_value": "N/A",
        //                                     "new_value": "HIERARCHICAL",
        //                                     "display": "Set Code Format to HIERARCHICAL"
        //                                 },
        //                                 {
        //                                     "field": "company_name",
        //                                     "field_name": "Company Name",
        //                                     "old_value": "N/A",
        //                                     "new_value": "Tanvir Constructions Limited",
        //                                     "display": "Set Company Name to Tanvir Constructions Limited"
        //                                 },
        //                                 {
        //                                     "field": "currency_code",
        //                                     "field_name": "Currency Code",
        //                                     "old_value": "N/A",
        //                                     "new_value": "BDT",
        //                                     "display": "Set Currency Code to BDT"
        //                                 },
        //                                 {
        //                                     "field": "spacing_strategy",
        //                                     "field_name": "Spacing Strategy",
        //                                     "old_value": "N/A",
        //                                     "new_value": "INTELLIGENT",
        //                                     "display": "Set Spacing Strategy to INTELLIGENT"
        //                                 },
        //                                 {
        //                                     "field": "industry_template",
        //                                     "field_name": "Industry Template",
        //                                     "old_value": "N/A",
        //                                     "new_value": "",
        //                                     "display": "Set Industry Template to "
        //                                 },
        //                                 {
        //                                     "field": "max_hierarchy_depth",
        //                                     "field_name": "Max Hierarchy Depth",
        //                                     "old_value": "N/A",
        //                                     "new_value": "6",
        //                                     "display": "Set Max Hierarchy Depth to 6"
        //                                 },
        //                                 {
        //                                     "field": "enable_multi_currency",
        //                                     "field_name": "Enable Multi Currency",
        //                                     "old_value": "N/A",
        //                                     "new_value": "False",
        //                                     "display": "Set Enable Multi Currency to False"
        //                                 },
        //                                 {
        //                                     "field": "fiscal_year_start_day",
        //                                     "field_name": "Fiscal Year Start Day",
        //                                     "old_value": "N/A",
        //                                     "new_value": "1",
        //                                     "display": "Set Fiscal Year Start Day to 1"
        //                                 },
        //                                 {
        //                                     "field": "fiscal_year_start_month",
        //                                     "field_name": "Fiscal Year Start Month",
        //                                     "old_value": "N/A",
        //                                     "new_value": "7",
        //                                     "display": "Set Fiscal Year Start Month to 7"
        //                                 },
        //                                 {
        //                                     "field": "enforce_parent_type_match",
        //                                     "field_name": "Enforce Parent Type Match",
        //                                     "old_value": "N/A",
        //                                     "new_value": "True",
        //                                     "display": "Set Enforce Parent Type Match to True"
        //                                 },
        //                                 {
        //                                     "field": "allow_transactions_on_header",
        //                                     "field_name": "Allow Transactions On Header",
        //                                     "old_value": "N/A",
        //                                     "new_value": "False",
        //                                     "display": "Set Allow Transactions On Header to False"
        //                                 }
        //                             ],
        //                             "changes_count": 15,
        //                             "operation": null,
        //                             "summary": "Deleted Company Accounting Config for Tanvir Constructions Limited"
        //                         },
        //                         {
        //                             "id": "3c64e869-943b-43b1-ba1c-767bb0fd23b8",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited",
        //                             "time": "05:13:55",
        //                             "timestamp": "2025-10-29T05:13:55.361907+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10095 (TCL10095)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "allow_transactions_on_header",
        //                                     "field_name": "Allow Transactions On Header",
        //                                     "old_value": "True",
        //                                     "new_value": "False",
        //                                     "display": "Changed Allow Transactions On Header from True to False"
        //                                 }
        //                             ],
        //                             "changes_count": 1,
        //                             "operation": null,
        //                             "summary": "Updated Allow Transactions On Header for Company Accounting Config for Tanvir Constructions Limited"
        //                         },
        //                         {
        //                             "id": "4852c6d2-8130-4d9c-8182-a6485f8e1da6",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited",
        //                             "time": "04:54:24",
        //                             "timestamp": "2025-10-29T04:54:24.161717+00:00",
        //                             "action": "CREATE",
        //                             "action_display": "Create",
        //                             "performed_by": "TCL10095 (TCL10095)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Created Company Accounting Config for Tanvir Constructions Limited"
        //                         },
        //                         {
        //                             "id": "575f6a12-a0d4-4ef0-ba9e-60c037799b9a",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited",
        //                             "time": "04:53:01",
        //                             "timestamp": "2025-10-29T04:53:01.820620+00:00",
        //                             "action": "CREATE",
        //                             "action_display": "Create",
        //                             "performed_by": "TCL10095 (TCL10095)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Created Company Accounting Config for Tanvir Constructions Limited"
        //                         }
        //                     ]
        //                 }
        //             },
        //             "2026": {
        //                 "February": {
        //                     "15": [
        //                         {
        //                             "id": "21b266bf-2206-44ed-ab36-5876ca02bdf6",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "06:06:43",
        //                             "timestamp": "2026-02-15T06:06:43.338157+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "currency",
        //                                     "field_name": "Currency",
        //                                     "old_value": "1",
        //                                     "new_value": "2",
        //                                     "display": "Changed Currency from 1 to 2"
        //                                 }
        //                             ],
        //                             "changes_count": 1,
        //                             "operation": null,
        //                             "summary": "Updated Currency for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "5967d5fc-2e51-4ffb-ad1f-3d7f4213a2fa",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "06:06:23",
        //                             "timestamp": "2026-02-15T06:06:23.132614+00:00",
        //                             "action": "CREATE",
        //                             "action_display": "Create",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Created Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "482b7879-be2d-4912-9676-85d55e571304",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "05:20:53",
        //                             "timestamp": "2026-02-15T05:20:53.622097+00:00",
        //                             "action": "UPDATE",
        //                             "action_display": "Update",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [
        //                                 {
        //                                     "field": "currency",
        //                                     "field_name": "Currency",
        //                                     "old_value": "1",
        //                                     "new_value": "2",
        //                                     "display": "Changed Currency from 1 to 2"
        //                                 }
        //                             ],
        //                             "changes_count": 1,
        //                             "operation": null,
        //                             "summary": "Updated Currency for Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         },
        //                         {
        //                             "id": "0d5791a5-2d85-4cce-a2ce-190afd8a59c8",
        //                             "object_id": "9dbef4fc-f248-4a40-bfe6-a1454436b893",
        //                             "object_display": "Company Accounting Config for Tanvir Constructions Limited - SINGLE",
        //                             "time": "05:17:22",
        //                             "timestamp": "2026-02-15T05:17:22.451399+00:00",
        //                             "action": "CREATE",
        //                             "action_display": "Create",
        //                             "performed_by": "TCL10114 (TCL10114)",
        //                             "user_type": "HRM User",
        //                             "ip_address": "127.0.0.1",
        //                             "changes_made": [],
        //                             "changes_count": 0,
        //                             "operation": null,
        //                             "summary": "Created Company Accounting Config for Tanvir Constructions Limited - SINGLE"
        //                         }
        //                     ]
        //                 }
        //             }
        //         }
        // }
        // return data;
    }

    useEffect(() => {
        if (uiPermissions.canView && companyId) {
            fetchCurrencies();
            fetchFxRates();
        }
    }, [uiPermissions.canView, companyId]);

    // Filter FX rates
    useEffect(() => {
        let filtered = fxRates;

        // Filter by currency
        if (filterCurrency) {
            filtered = filtered.filter(rate =>
                rate.from_currency_code === filterCurrency ||
                rate.to_currency_code === filterCurrency
            );
        }

        // Filter by search
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(rate =>
                rate.from_currency_code?.toLowerCase().includes(searchLower) ||
                rate.to_currency_code?.toLowerCase().includes(searchLower) ||
                rate.company_name?.toLowerCase().includes(searchLower) ||
                rate.rate?.toString().includes(searchLower)
            );
        }

        setFilteredFxRates(filtered);
    }, [fxRates, searchTerm, filterCurrency]);

    // Modal Handlers
    const handleShowModal = (mode, fxRate = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create FX rates', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update FX rates', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedFxRate(fxRate);
        setModalError('');
        setShowModal(true);
    };

    const handleShowHistoryModal = () => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const handleShowRecordHistoryModal = (fxRate = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedFxRate(fxRate);
        setModalError('');
        setShowRecordHistoryModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedFxRate(null);
        setModalMode('create');
        setModalError('');
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);
            setModalError('');

            // Add company_id to formData
            const dataWithCompany = {
                ...formData,
                company: companyId
            };

            if (modalMode === 'create') {
                await fxRateApi.create(dataWithCompany);
                showAlert('FX rate created successfully', 'success');
            } else if (modalMode === 'edit') {
                await fxRateApi.update(selectedFxRate.id, dataWithCompany);
                showAlert('FX rate updated successfully', 'success');
            }
            await fetchFxRates();
            handleCloseModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Modal Handlers
    const handleShowDeleteModal = (fxRate) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete FX rates', 'warning');
            return;
        }
        setFxRateToDelete(fxRate);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setFxRateToDelete(null);
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            await fxRateApi.delete(fxRateToDelete.id);
            showAlert('FX rate deleted successfully', 'success');
            await fetchFxRates();
            handleCloseDeleteModal();
        } catch (error) {
            showAlert(`Failed to delete FX rate: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading FX rates...</p>
            </div>
        );
    }

    return (
        <>
            {/* Filters and Actions */}
            <div className="p-3 border-bottom">
                <Row className="g-3 align-items-center">
                    <Col md={3}>
                        <Form.Group>
                            <Form.Select
                                value={filterCurrency}
                                onChange={(e) => setFilterCurrency(e.target.value)}
                            >
                                <option value="">All Currencies</option>
                                {currencies.map(currency => (
                                    <option key={currency.id} value={currency.code}>
                                        {currency.code} - {currency.name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={5}>
                        <Form.Group>
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="solar:magnifer-broken" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by currency codes or rate..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </InputGroup>
                        </Form.Group>
                    </Col>
                    <Col md={4} className="d-flex justify-content-end gap-2">
                        {uiPermissions.canAuditView && (
                            <Button
                                variant="secondary"
                                onClick={handleShowHistoryModal}
                                disabled={submitting}
                            >
                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                History
                            </Button>
                        )}
                        {uiPermissions.canCreate && (
                            <Button
                                variant="primary"
                                onClick={() => handleShowModal('create')}
                                disabled={submitting || currencies.length < 2}
                            >
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                Add FX Rate
                            </Button>
                        )}
                    </Col>
                </Row>
            </div>

            {/* Warning if not enough currencies */}
            {currencies.length < 2 && (
                <div className="p-3">
                    <Alert variant="warning">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                        You need at least 2 currencies to create FX rates. Please add currencies first.
                    </Alert>
                </div>
            )}

            {/* FX Rate Table */}
            {filteredFxRates.length === 0 ? (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:card-transfer-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No FX Rates Found</h5>
                    <p className="text-muted">
                        {fxRates.length === 0
                            ? 'No foreign exchange rates have been configured yet.'
                            : 'No FX rates match your search criteria.'
                        }
                    </p>
                    {uiPermissions.canCreate && fxRates.length === 0 && currencies.length >= 2 && (
                        <Button variant="primary" onClick={() => handleShowModal('create')}>
                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                            Add First FX Rate
                        </Button>
                    )}
                </div>
            ) : (
                <div className="table-responsive">
                    <Table className="align-middle text-nowrap table-hover mb-0">
                        <thead className="bg-light-subtle">
                            <tr>
                                <th>#</th>
                                <th>From Currency</th>
                                <th>To Currency</th>
                                <th>Exchange Rate</th>
                                <th>Date</th>
                                <th style={{ width: '120px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredFxRates.map((rate, idx) => (
                                <tr key={rate.id}>
                                    <td>{idx + 1}</td>
                                    <td>
                                        <Badge bg="primary">{rate.from_currency_code}</Badge>
                                    </td>
                                    <td>
                                        <Badge bg="info">{rate.to_currency_code}</Badge>
                                    </td>
                                    <td className="fw-bold">{parseFloat(rate.rate).toFixed(6)}</td>
                                    <td>{formatDate(rate.date)}</td>
                                    <td>
                                        <div className="d-flex gap-1">
                                            <Button
                                                variant="soft-info"
                                                onClick={() => handleShowModal('view', rate)}
                                                title="View Details"
                                            >
                                                <IconifyIcon icon="solar:eye-broken" />
                                            </Button>
                                            {uiPermissions.canAuditView && (
                                                <Button
                                                    variant='soft-secondary'
                                                    onClick={() => handleShowRecordHistoryModal(rate)}
                                                    disabled={false}
                                                    title="View Edit Hostory"
                                                >
                                                    <IconifyIcon icon="solar:history-broken" />
                                                </Button>
                                            )} 
                                            {uiPermissions.canUpdate && (
                                                <Button
                                                    variant="soft-primary"
                                                    onClick={() => handleShowModal('edit', rate)}
                                                    disabled={submitting}
                                                    title="Edit FX Rate"
                                                >
                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                </Button>
                                            )}
                                            {uiPermissions.canDelete && (
                                                <Button
                                                    variant="soft-danger"
                                                    onClick={() => handleShowDeleteModal(rate)}
                                                    disabled={submitting}
                                                    title="Delete FX Rate"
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
            )}

            {/* Footer */}
            <div className="p-3 border-top">
                <span className="text-muted">
                    Showing {filteredFxRates.length} of {fxRates.length} FX rates
                </span>
            </div>

            {/* FX Rate Modal */}
            <FxRateModal
                show={showModal}
                mode={modalMode}
                fxRate={selectedFxRate}
                currencies={currencies}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
                title="Delete FX Rate"
                message="Are you sure you want to delete this FX rate?"
                itemName={fxRateToDelete ? `${fxRateToDelete.from_currency_code}/${fxRateToDelete.to_currency_code}` : ''}
                submitting={submitting}
            />

            {/* History View Modal*/}
            <HistoryViewModal
                show={showHistoryModal}
                fetchData = {fetchHistory}
                onHide={() => setShowHistoryModal(false)}
            />

            <RecordHistoryModal
                show={showRecordHistoryModal}
                fetchData = {() => fetchHistory(selectedFxRate.id)}
                onHide={() => {
                    setShowRecordHistoryModal(false);
                    setSelectedFxRate(null);
                }}
                modelName="Fix Rate Configuration"
            />
        </>
    );
};

export default FxRateTab;