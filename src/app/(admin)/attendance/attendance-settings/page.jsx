'use client';

import { useState, useCallback, useRef } from 'react';
import { Alert } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components and Modals
import { attendanceSettingsApi } from './utils/attendanceSettingsApi';
import AttendanceSettingsFilters from './components/AttendanceSettingsFilters';
import EmptyAttendanceSettings from './components/EmptyAttendanceSettings';
import AttendanceSettingsDashboard from './components/AttendanceSettingsDashboard';
import CreateAttendanceSettingsModal from './modals/CreateAttendanceSettingsModal';
import EditAttendanceSettingsModal from './modals/EditAttendanceSettingsModal';

export default function AttendanceSettingsPage() {
    const FEATURE_NAME = 'attendance-settings';
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME);

    // Dynamic choices from utils API
    const [choices, setChoices] = useState({
        tracking_methods: {},
        day_choices: {},
    });

    const [settings, setSettings] = useState(null);
    const [fetchingSettings, setFetchingSettings] = useState(false);
    const [settingsError, setSettingsError] = useState(null);
    const settingsRequestRef = useRef(0);
    const [submitting, setSubmitting] = useState(false);

    // Fetch attendance settings for a company
    const fetchSettings = useCallback(async (companyId) => {
        if (!companyId) return;
        const requestId = ++settingsRequestRef.current;
        setFetchingSettings(true);
        setSettingsError(null);
        try {
            const data = await attendanceSettingsApi.getCompanySettings(companyId);
            if (requestId !== settingsRequestRef.current) return;
            if (Array.isArray(data)) {
                setSettings(data[0] || null);
            } else {
                setSettings(data);
            }
        } catch (err) {
            if (requestId !== settingsRequestRef.current) return;
            setSettings(null);
            // Only a 404 means "not configured"; anything else is a failure to load.
            if (err.status !== 404) {
                setSettingsError(err.message || 'Failed to load attendance settings.');
            }
        } finally {
            if (requestId === settingsRequestRef.current) setFetchingSettings(false);
        }
    }, []);

    // 1. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(
        async () => {
            try {
                const res = await attendanceSettingsApi.getUtils({ static: 'true' });
                if (res) {
                    setChoices({
                        tracking_methods: res.tracking_methods || {},
                        day_choices: res.day_choices || {},
                    });
                    return res.companies || [];
                }
            } catch (err) {
                console.error('Error fetching attendance settings utils:', err);
            }
            return [];
        },
        {
            onCompanySelected: (id) => {
                fetchSettings(id);
            },
        }
    );

    // 2. Modals Control
    const createModal = useModal();
    const editModal = useModal();

    // 3. Record Actions (Auditing, Deletion/Reset)
    const recordActions = useRecordActions({
        modelName: 'Attendance Settings',
        selectedCompany: company,
        deleteApiFn: attendanceSettingsApi.delete,
        historyApiFn: attendanceSettingsApi.getHistory,
        modelHistoryApiFn: attendanceSettingsApi.getModelHistory,
        recordLabel: (row) => row?.company_name || 'Attendance Settings',
        onDeleteSuccess: () => {
            fetchSettings(company);
        },
    });

    // 4. Save/Update Actions
    const handleCreateSettings = async (data) => {
        setSubmitting(true);
        try {
            await attendanceSettingsApi.create(data);
            showToast('Attendance settings initialized successfully.', 'success');
            createModal.hide();
            fetchSettings(company);
        } catch (err) {
            showToast(err.message || 'Failed to initialize attendance settings.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateSettings = async (data) => {
        if (!settings || !settings.id) return;
        setSubmitting(true);
        try {
            await attendanceSettingsApi.update(settings.id, data);
            showToast('Attendance settings updated successfully.', 'success');
            editModal.hide();
            fetchSettings(company);
        } catch (err) {
            showToast(err.message || 'Failed to update attendance settings.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                initLoading={permissionsLoading || initLoading || (fetchingSettings && !settings)}
                subName="Attendance"
                title="Attendance Settings"
            >
                <PageTitle title="Attendance Settings" />

                {/* Standardized Filters and Actions */}
                <AttendanceSettingsFilters
                    companies={companies}
                    company={company}
                    onCompanyChange={handleCompanyChange}
                    settings={settings}
                    can={can}
                    onEditSettings={editModal.show}
                    onResetSettings={() => recordActions.deleteConfirmModal.show(settings)}
                    onRecordHistory={() => recordActions.recordHistoryModal.show(settings)}
                    onModelHistory={recordActions.modelHistoryModal.show}
                    fetchingSettings={fetchingSettings}
                />

                {/* Empty State Callout when Settings do not exist */}
                {!fetchingSettings && settingsError && (
                    <Alert variant="danger">{settingsError}</Alert>
                )}
                {!fetchingSettings && !settings && !settingsError && (
                    <EmptyAttendanceSettings
                        canCreate={can.create}
                        onCreateClick={createModal.show}
                    />
                )}

                {/* Structured Settings Dashboard when Settings exist */}
                {settings && (
                    <AttendanceSettingsDashboard
                        settings={settings}
                        choices={choices}
                        companyId={company}
                        can={can}
                    />
                )}

                {/* Create & Edit Settings Overlay Modals */}
                <CreateAttendanceSettingsModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateSettings}
                    companies={companies}
                    preselectedCompany={company}
                    choices={choices}
                    submitting={submitting}
                />

                <EditAttendanceSettingsModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdateSettings}
                    record={settings}
                    companies={companies}
                    choices={choices}
                    submitting={submitting}
                />

                {/* Audit & Reset Action Dialogs */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}