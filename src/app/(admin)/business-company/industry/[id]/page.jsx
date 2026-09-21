'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import { showToast } from '@/utils/toast';

import { industryApi } from '../utils/industryApi';
import EditIndustryModal from '../modals/EditIndustryModal';

const FEATURE_NAME = 'industry';

export default function IndustryDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const industryId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'update', 'delete', 'audit-view',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [utilsData, setUtilsData] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    const loadUtils = useCallback(async () => {
        try {
            const data = await industryApi.getUtils({ static: 'true' });
            setUtilsData(data);
        } catch (err) {
            console.error('[IndustryDetails] Failed to fetch utils:', err);
        }
    }, []);

    const loadDetails = useCallback(async () => {
        if (!industryId) return;
        setPageLoading(true);
        try {
            const [detailsRes] = await Promise.all([
                industryApi.getById(industryId),
                loadUtils(),
            ]);
            setDetails(detailsRes);
        } catch (err) {
            showToast(err.message || 'Failed to load industry details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [industryId, loadUtils]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const industryTypeMap = useMemo(() => utilsData?.industry_type || {}, [utilsData]);

    const industryTypeOptions = useMemo(() => {
        if (!utilsData?.industry_type) return [];
        return Object.entries(utilsData.industry_type).map(([value, label]) => ({
            value,
            label,
        }));
    }, [utilsData]);

    const handleBack = () => {
        router.push('/business-company/industry');
    };

    const handleUpdateIndustry = async (id, payload) => {
        setSubmitting(true);
        try {
            await industryApi.update(id, payload);
            showToast('Industry updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update industry.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 3. Record Actions
    const recordActions = useRecordActions({
        modelName: 'Industry',
        basePath: '/business-company/industry',
        deleteApiFn: industryApi.delete,
        historyApiFn: industryApi.getHistory,
        modelHistoryApiFn: industryApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Industry',
        onDeleteSuccess: () => {
            router.push('/business-company/industry');
        },
    });

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Business & Company"
                title="Industry Details"
                message="Loading industry details..."
            />
        );
    }

    const typeKey = details?.industry_type;
    const typeLabel = industryTypeMap[typeKey] || typeKey || '—';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Industry Details" />

            <DetailsPageHeader
                record={details}
                can={can}
                api={industryApi}
                modelName="Industry"
                setIsEditing={editModal.show}
                onBack={handleBack}
                showDelete={can.delete}
                onDeleteSuccess={() => router.push('/business-company/industry')}
                historyFetchData={() => industryApi.getHistory(industryId)}
            />

            <Row className="g-3">
                <Col xl={12}>
                    <DetailsCard title="Industry Information">
                        <DetailsField label="Industry Name" value={details?.name} />
                        <DetailsField label="Industry Type">
                            <Badge bg="info" className="badge-soft-info border border-info border-opacity-25 fs-12 fw-medium px-2 py-1">
                                {typeLabel}
                            </Badge>
                        </DetailsField>
                        <DetailsField label="Description" xl={6} lg={6} md={12} sm={12} value={details?.description || 'No description provided'} />
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Modal */}
            <EditIndustryModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdateIndustry}
                record={details}
                industryTypeOptions={industryTypeOptions}
                submitting={submitting}
            />

            {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
