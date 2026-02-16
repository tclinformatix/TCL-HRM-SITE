import { useState, useEffect } from 'react';
import {
    Button, Spinner, Col, Row, Badge, Card, CardHeader, CardBody, Alert
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { accountingConfigApi } from '../utils/accountingConfigApi';
import AccountingConfigModal from '../modals/AccountingConfigModal';
import DeleteConfirmModal from '../modals/DeleteConfirmModal';
import HistoryViewModal from '../modals/HistoryViewModal';
import formatDate from '@/utils/formatDate';

const AccountingConfigTab = ({ uiPermissions, showAlert, companyId }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [config, setConfig] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteError, setDeleteError] = useState(''); // Add this

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    
    // Fetch accounting configuration
    const fetchConfig = async () => {
        if (!companyId) return;

        try {
            setLoading(true);
            const data = await accountingConfigApi.getConfigs(companyId);
            setConfig(data && data.length > 0 ? data[0] : null);
        } catch (error) {
            showAlert(`Failed to load accounting configuration: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async (historyId = null) => {
        return (historyId) ? 
            await accountingConfigApi.getHistory(historyId) :
            await accountingConfigApi.getHistory();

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
            fetchConfig();
        }
    }, [uiPermissions.canView, companyId]);

    // Modal Handlers
    const handleShowModal = (mode) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create accounting configurations', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update accounting configurations', 'warning');
            return;
        }

        if (mode === 'create' && config) {
            showAlert('Accounting configuration already exists for this company. Each company can have only one accounting configuration.', 'warning');
            return;
        }

        setModalMode(mode);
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
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);

            const dataWithCompany = {
                ...formData,
                company: companyId
            };

            if (modalMode === 'create') {
                await accountingConfigApi.createConfig(dataWithCompany);
                showAlert('Accounting configuration created successfully', 'success');
            } else if (modalMode === 'edit') {
                await accountingConfigApi.updateConfig(config.pk, dataWithCompany);
                showAlert('Accounting configuration updated successfully', 'success');
            }
            await fetchConfig();
            handleCloseModal();
        } catch (error) {
            throw error;
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete accounting configurations', 'warning');
            return;
        }
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setDeleteError(''); // Add this
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            setDeleteError(''); // Clear any previous errors
            await accountingConfigApi.deleteConfig(config.pk);
            showAlert('Accounting configuration deleted successfully', 'success');
            await fetchConfig();
            handleCloseDeleteModal();
        } catch (error) {
            setDeleteError(error.message); // Set error instead of showing alert
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading accounting configuration...</p>
            </div>
        );
    }

    // No configuration exists
    if (!config) {
        return (
            <>
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:settings-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Accounting Configuration</h5>
                    <p className="text-muted">
                        This company doesn't have an accounting configuration yet.
                    </p>
                    {uiPermissions.canCreate && (
                        <Button
                            variant="primary"
                            onClick={() => handleShowModal('create')}
                            disabled={submitting}
                        >
                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                            Create Configuration
                        </Button>
                    )}
                </div>

                <AccountingConfigModal
                    show={showModal}
                    mode={modalMode}
                    config={null}
                    onHide={handleCloseModal}
                    onSave={handleSave}
                    submitting={submitting}
                    companyId={companyId}
                />
            </>
        );
    }

    // Configuration exists - show details
    return (
        <>
            <div className="p-4">
                {/* Action buttons */}
                <div className="d-flex justify-content-end mb-4 gap-2">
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
                    {uiPermissions.canUpdate && (
                        <Button
                            variant="primary"
                            onClick={() => handleShowModal('edit')}
                            disabled={submitting}
                        >
                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                            Edit Configuration
                        </Button>
                    )}
                    {uiPermissions.canDelete && (
                        <Button
                            variant="danger"
                            onClick={handleDelete}
                            disabled={submitting}
                        >
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                            Delete
                        </Button>
                    )}
                </div>

                <Row>
                    {/* COA Setup Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-primary text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                    Chart of Accounts Setup
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">COA Type</small>
                                    <div>
                                        <Badge bg={config.coa_type === 'SINGLE' ? 'success' : 'info'}>
                                            {config.coa_type || 'Not set'}
                                        </Badge>
                                    </div>
                                </div>
                                {config.coa_type === 'MULTIPLE' && (
                                    <>
                                        <div className="mb-3">
                                            <small className="text-muted">Entity Type</small>
                                            <div>{config.coa_entity_type_display || 'N/A'}</div>
                                        </div>
                                        <div className="mb-3">
                                            <small className="text-muted">Sync Depth</small>
                                            <div>{config.sync_depth} levels</div>
                                        </div>
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Code Generation Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-info text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:code-broken" className="me-2" />
                                    Code Generation Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">Code Format</small>
                                    <div>
                                        <Badge bg="info">
                                            {config.code_format || 'Not set'}
                                        </Badge>
                                    </div>
                                </div>
                                <div className="mb-3">
                                    <small className="text-muted">Spacing Strategy</small>
                                    <div>{config.get_spacicing_strategy_display || config.spacing_strategy || 'N/A'}</div>
                                </div>
                                <div className="mb-0">
                                    <small className="text-muted">Max Hierarchy Depth</small>
                                    <div>
                                        <strong>{config.max_hierarchy_depth || 0}</strong> levels
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Account Settings Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-warning text-dark">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:bill-list-broken" className="me-2" />
                                    Account Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-3">
                                    <small className="text-muted">Allow Transactions on Header</small>
                                    <div>
                                        <Badge bg={config.allow_transactions_on_header ? 'success' : 'secondary'}>
                                            {config.allow_transactions_on_header ? 'Yes' : 'No'}
                                        </Badge>
                                    </div>
                                </div>
                                <div className="mb-0">
                                    <small className="text-muted">Enforce Parent Type Match</small>
                                    <div>
                                        <Badge bg={config.enforce_parent_type_match ? 'success' : 'secondary'}>
                                            {config.enforce_parent_type_match ? 'Yes' : 'No'}
                                        </Badge>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Fiscal Year Settings Card */}
                    <Col md={6} className="mb-4">
                        <Card className="h-100">
                            <CardHeader className="bg-success text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                    Fiscal Year Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <div className="mb-0">
                                    <small className="text-muted">Fiscal Year Start</small>
                                    <div className="mt-1">
                                        <strong>
                                            {config.fiscal_year_start_month || 'N/A'}/{config.fiscal_year_start_day || 'N/A'}
                                        </strong>
                                        {' '}
                                        <small className="text-muted">
                                            (Month/Day)
                                        </small>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Currency Settings Card */}
                    <Col md={12} className="mb-4">
                        <Card>
                            <CardHeader className="bg-secondary text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:dollar-broken" className="me-2" />
                                    Currency Settings
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted">Base Currency</small>
                                            <div>
                                                {config.currency_code ? (
                                                    <Badge bg="primary">{config.currency_code}</Badge>
                                                ) : (
                                                    <span className="text-muted">Not set</span>
                                                )}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <small className="text-muted">Multi-Currency Enabled</small>
                                            <div>
                                                <Badge bg={config.enable_multi_currency ? 'success' : 'secondary'}>
                                                    {config.enable_multi_currency ? 'Yes' : 'No'}
                                                </Badge>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* System Information Card */}
                    <Col md={12} className="mb-4">
                        <Card>
                            <CardHeader className="bg-dark text-white">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    System Information
                                </h6>
                            </CardHeader>
                            <CardBody>
                                <Row>
                                    <Col md={4}>
                                        <div className="mb-2">
                                            <small className="text-muted d-block">Company</small>
                                            <span>{config.company_name || 'N/A'}</span>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-2">
                                            <small className="text-muted d-block">Created At</small>
                                            <span>{formatDate(config.created_at)}</span>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-2">
                                            <small className="text-muted d-block">Last Updated</small>
                                            <span>{formatDate(config.updated_at)}</span>
                                        </div>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Industry Template Info */}
                    {config.industry_template && (
                        <Col md={12}>
                            <Alert variant="info" className="mb-0">
                                <IconifyIcon icon="solar:folder-with-files-broken" className="me-2" />
                                <strong>Industry Template:</strong> {config.industry_template}
                            </Alert>
                        </Col>
                    )}
                </Row>
            </div>

            {/* Modal */}
            <AccountingConfigModal
                show={showModal}
                mode={modalMode}
                config={config}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
                companyId={companyId}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
                title="Delete Accounting Configuration"
                message="Are you sure you want to delete this accounting configuration? This action will remove all accounting settings for this company."
                itemName={config.company_name}
                submitting={submitting}
                error={deleteError} // Add this
            />

            {/* History View Modal*/}
            <HistoryViewModal
                show={showHistoryModal}
                fetchData = {fetchHistory}
                onHide={() => setShowHistoryModal(false)}
                modelName="Accounting Configuration"
            />
        </>
    );
};

export default AccountingConfigTab;