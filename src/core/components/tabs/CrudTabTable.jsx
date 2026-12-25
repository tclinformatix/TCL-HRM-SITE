'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { HEADER_ACTIONS } from '../../constants/actions';
import { ModuleActionModals } from '../../hooks/useRecordActions';
import CrudSubTable from '../table/CrudSubTable';
import { useCrudTab } from '../../hooks/useCrudTab';

const BulkUploadModal = dynamic(() => import('@/components/bulk/BulkUploadModal'), { ssr: false });
const BulkJobHistoryModal = dynamic(() => import('@/components/bulk/BulkJobHistoryModal'), { ssr: false });
const CrudFormModal = dynamic(() => import('../form/CrudFormModal'), { ssr: false });
const CrudDetailModal = dynamic(() => import('../details/CrudDetailModal'), { ssr: false });

/**
 * Universal Tab Sub-Module Engine: CrudTabTable
 *
 * Symmetrical counterpart to CrudListPage for child collections and detail view tabs.
 * - Powered 100% by declarative tab.config.js (via defineTabConfig)
 * - Auto-manages namespaced URL pagination, search, TanStack Query, and loading states
 * - Auto-manages RBAC permissions and dual-gating against parent record status
 * - Auto-generates declarative header actions (Create, Bulk Upload, Export)
 * - Auto-generates declarative row actions (Edit, Delete confirmation, Record Audit History)
 * - Integrates with Global BulkUploadModal covering Excel, CSV, and JSON formats
 * - Self-manages complete modal lifecycles with zero boilerplate
 *
 * @param {object} props
 * @param {object} props.config - Tab configuration descriptor (from defineTabConfig)
 * @param {object} props.api - REST API client for the tab's entity
 * @param {object} [props.parentRecord] - Parent entity record
 * @param {Array<object>} [props.columns] - Column descriptors for CrudSubTable
 * @param {object} [props.tableConfig] - Table config object containing `{ columns }`
 * @param {React.ComponentType} [props.CreateModal] - Optional Create modal component
 * @param {React.ComponentType} [props.EditModal] - Optional Edit modal component
 * @param {Function} [props.onCreateSubmit] - Custom create submit handler
 * @param {Function} [props.onEditSubmit] - Custom edit submit handler
 * @param {object} [props.bulkUpload] - Bulk upload configuration ({ api, basePath, title, templateParams })
 * @param {React.ReactNode|Function} [props.headerActions] - Extra action buttons in sub-table header
 * @param {Array<object>} [props.rowActions] - Extra or override row action buttons
 * @param {React.ReactNode} [props.extraFilters] - Optional filters strip (e.g. date range picker)
 * @param {object} [props.queryOptions] - Options for TanStack Query
 * @param {Function} [props.onMutationSuccess] - Callback when data is mutated
 * @param {object|boolean} [props.colProps={ xl: 12 }] - Bootstrap Col props, or false to skip Col
 */
export default function CrudTabTable({
  config,
  api,
  parentRecord,
  columns,
  tableConfig,
  can: propCan,
  formConfig,
  detailConfig,
  CreateModal,
  EditModal,
  createModalProps,
  editModalProps,
  onCreateSubmit,
  onEditSubmit,
  bulkUpload,
  selectable = false,
  bulkActions,
  showIndex = true,
  headerActions: propHeaderActions,
  rowActions: propRowActions,
  onRowClick = null,
  extraFilters,
  filterParams,
  queryOptions,
  onMutationSuccess,
  colProps = { xl: 12 },
  guideId,
}) {
  const isFilterElement = React.isValidElement(extraFilters);
  const resolvedFilterParams =
    filterParams || (!isFilterElement && extraFilters && typeof extraFilters === 'object' ? extraFilters : {});
  const uiExtraFilters = isFilterElement ? extraFilters : null;

  const crudTab = useCrudTab(config, api, {
    parentRecord,
    extraFilters: resolvedFilterParams,
    queryOptions,
    onMutationSuccess,
    can: propCan,
  });

  const resolvedColumns = columns || tableConfig?.columns || [];

  // Resolve HRM vs ERP service base URL for bulk operations
  const defaultBaseUrl = useMemo(() => {
    if (typeof config?.isHrm === 'boolean') {
      return config.isHrm ? BaseURL : ERP_BASE_URL;
    }
    const featureKey = config?.featureName || config?.feature;
    if (featureKey && FEATURES_REGISTRY[featureKey]) {
      return FEATURES_REGISTRY[featureKey].isHrm !== false ? BaseURL : ERP_BASE_URL;
    }
    return BaseURL;
  }, [config]);

  // Resolve Standard Enterprise Bulk API (Excel, CSV, JSON)
  const resolvedBulkApi = useMemo(() => {
    if (bulkUpload?.options && bulkUpload?.upload) return bulkUpload;
    if (bulkUpload?.api) return bulkUpload.api;
    if (api?.bulk) return api.bulk;
    if (bulkUpload?.basePath) return createBulkApi(bulkUpload.basePath, defaultBaseUrl);
    if (api?.basePath) return createBulkApi(`${api.basePath}/bulk`, defaultBaseUrl);
    if (config?.apiBasePath) return createBulkApi(`${config.apiBasePath}/bulk`, defaultBaseUrl);
    if (config?.basePath && typeof config.basePath === 'string' && config.basePath.startsWith('/api')) {
      return createBulkApi(`${config.basePath}/bulk`, defaultBaseUrl);
    }

    // Standard fallback adapter for endpoints with uploadApi / templateApi
    if (bulkUpload?.uploadApi || api?.bulkUpload) {
      const uploadFn = bulkUpload?.uploadApi || api?.bulkUpload;
      const downloadFn = bulkUpload?.templateApi || api?.downloadTemplate;

      return {
        options: async () => ({
          data: [
            {
              key: config?.key || 'records',
              label: config?.modelName || 'Records',
              formats: [
                { value: 'xlsx', label: 'Excel', extension: '.xlsx', allowed: true },
                { value: 'csv', label: 'CSV', extension: '.csv', allowed: true },
                { value: 'json', label: 'JSON', extension: '.json', allowed: true },
              ],
            },
          ],
        }),
        downloadTemplate: async (format, companyId, params = {}) => {
          if (downloadFn) {
            return downloadFn({ company_id: companyId, format, ...params });
          }
          throw new Error('Template download is not configured.');
        },
        upload: async (format, { file, companyId, params }) => {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('format', format);
          if (companyId) formData.append('company_id', companyId);
          if (crudTab.headerPk && crudTab.parentKey) {
            formData.append(crudTab.parentKey, crudTab.headerPk);
          }
          if (params) formData.append('params', JSON.stringify(params));
          return uploadFn(formData);
        },
      };
    }
    return null;
  }, [bulkUpload, api, config, crudTab.headerPk, crudTab.parentKey, defaultBaseUrl]);

  // Header Actions Slot
  const resolvedHeaderActions = useMemo(() => {
    const buttons = [];
    const declared = config?.headerActions || ['create'];

    // 1. Declarative Create Button
    if (declared.includes(HEADER_ACTIONS.CREATE) && crudTab.canCreate) {
      buttons.push(
        <AppButton
          key="tab-create"
          size="sm"
          variant="primary"
          icon="solar:add-circle-broken"
          onClick={crudTab.createModal.show}
        >
          Add {config?.modelName || 'Record'}
        </AppButton>
      );
    }

    // 2. Automatic Global Bulk Operations Dropdown
    // Automatically renders whenever the user holds ANY of the format permissions:
    // (can.bulkUploadExcel || can.bulkUploadCsv || can.bulkUploadJson)
    const canBulkUpload = Boolean(
      crudTab.tabCan?.bulkUploadExcel ||
      crudTab.tabCan?.bulkUploadCsv ||
      crudTab.tabCan?.bulkUploadJson ||
      crudTab.tabCan?.bulk_upload_excel ||
      crudTab.tabCan?.bulk_upload_csv ||
      crudTab.tabCan?.bulk_upload_json ||
      crudTab.tabCan?.['bulk-upload-excel'] ||
      crudTab.tabCan?.['bulk-upload-csv'] ||
      crudTab.tabCan?.['bulk-upload-json']
    );

    const allowsBulkUpload =
      config?.bulkUpload !== false &&
      canBulkUpload &&
      crudTab.effectiveParentCanEdit;

    if (allowsBulkUpload && (resolvedBulkApi || bulkUpload)) {
      buttons.push(
        <BulkActionsDropdown
          key="tab-bulk-dropdown"
          can={crudTab.tabCan}
          onUpload={crudTab.bulkUploadModal.show}
          onHistory={crudTab.bulkHistoryModal.show}
          disabled={!crudTab.companyId && !crudTab.headerPk}
        />
      );
    }

    // 3. Declarative Export Button
    if (declared.includes(HEADER_ACTIONS.EXPORT) && crudTab.canExport && (api?.exportPdf || api?.exportExcel)) {
      buttons.push(
        <AppButton
          key="tab-export"
          size="sm"
          variant="outline-secondary"
          icon="solar:download-minimalistic-broken"
          onClick={() => {
            const exportFn = api.exportPdf || api.exportExcel;
            exportFn?.({ [crudTab.parentKey]: crudTab.headerPk });
          }}
        >
          Export
        </AppButton>
      );
    }

    // 4. Custom prop header actions
    const extra = typeof propHeaderActions === 'function'
      ? propHeaderActions({ crudTab, parentRecord, can: crudTab.tabCan })
      : propHeaderActions;

    return (
      <div className="d-flex align-items-center flex-wrap gap-2">
        {buttons}
        {extra}
      </div>
    );
  }, [config?.headerActions, config?.modelName, crudTab, resolvedBulkApi, bulkUpload, api, propHeaderActions, parentRecord]);

  // Combined Row Actions
  const resolvedRowActions = useMemo(() => {
    if (propRowActions) {
      return typeof propRowActions === 'function'
        ? propRowActions(crudTab.rowActions)
        : [...crudTab.rowActions, ...propRowActions];
    }
    return crudTab.rowActions;
  }, [crudTab.rowActions, propRowActions]);

  // Submission proxies (forward `(payload, form)` to applyServerErrors / handleFormError)
  const handleCreateSubmit = (payload, formArg) => {
    if (typeof onCreateSubmit === 'function') {
      return onCreateSubmit(payload, crudTab, formArg);
    }
    return crudTab.handleCreate(payload, formArg);
  };

  const handleEditSubmit = (arg1, arg2) => {
    if (typeof onEditSubmit === 'function') {
      return onEditSubmit(arg1, crudTab, arg2);
    }
    return crudTab.handleEdit(arg1, arg2);
  };

  const resolvedFormConfig = formConfig || config?.formConfig || null;
  const resolvedDetailConfig = detailConfig || config?.detailConfig || null;
  const tabKey = config?.key || config?.modelName || 'crud-tab';

  const viewRecordId = crudTab.viewingRecord?.id ?? crudTab.viewingRecord?.pk;
  const shouldFetchViewDetail = Boolean(
    resolvedDetailConfig?.fetchDetail &&
      crudTab.viewModal.open &&
      viewRecordId &&
      typeof api?.getById === 'function'
  );
  const { data: fetchedViewDetail, isLoading: viewDetailLoading } = useQuery({
    queryKey: [tabKey, 'view-detail', viewRecordId],
    queryFn: () => api.getById(viewRecordId),
    enabled: shouldFetchViewDetail,
  });

  const editRecordId = crudTab.selectedRecord?.id ?? crudTab.selectedRecord?.pk;
  const shouldFetchEditDetail = Boolean(
    !EditModal &&
      resolvedFormConfig?.fetchDetail &&
      crudTab.editModal.open &&
      editRecordId &&
      typeof api?.getById === 'function'
  );
  const { data: fetchedEditDetail, isLoading: editDetailLoading } = useQuery({
    queryKey: [tabKey, 'edit-detail', editRecordId],
    queryFn: () => api.getById(editRecordId),
    enabled: shouldFetchEditDetail,
    staleTime: 0,
  });

  return (
    <>
      <CrudSubTable
        tableKey={crudTab.config.key}
        title={crudTab.config.label || crudTab.config.modelName}
        titleIcon={crudTab.config.icon}
        data={crudTab.records}
        totalCount={crudTab.totalRecords}
        columns={resolvedColumns}
        rowKey={crudTab.config.rowKey || 'id'}
        loading={crudTab.loading}
        searchable={crudTab.config.searchable}
        searchPlaceholder={crudTab.config.searchPlaceholder}
        searchKeys={crudTab.config.searchKeys}
        pagination={true}
        defaultPageSize={crudTab.config.defaultPageSize}
        serverPagination={true}
        selectable={selectable}
        bulkActions={bulkActions}
        showIndex={showIndex}
        headerActions={resolvedHeaderActions}
        rowActions={resolvedRowActions}
        onRowClick={onRowClick}
        emptyText={crudTab.config.emptyText}
        extraFilters={uiExtraFilters}
        colProps={colProps}
        guideId={guideId}
      />

      {/* 1. Create Modal: Explicit component or auto-generated from formConfig */}
      {crudTab.canCreate && (
        CreateModal ? (
          <CreateModal
            show={crudTab.createModal.open}
            onHide={crudTab.createModal.hide}
            onSubmit={handleCreateSubmit}
            parentRecord={parentRecord}
            headerRecord={parentRecord}
            preselectedCompany={crudTab.companyId}
            initialHeader={crudTab.headerPk}
            submitting={crudTab.submitting}
            onSuccess={crudTab.refetch}
            reload={crudTab.refetch}
            {...(createModalProps || {})}
          />
        ) : resolvedFormConfig && crudTab.createModal.open ? (
          <CrudFormModal
            show={crudTab.createModal.open}
            onHide={crudTab.createModal.hide}
            formConfig={resolvedFormConfig}
            title={`Add ${config?.modelName || 'Record'}`}
            onSubmit={handleCreateSubmit}
            submitting={crudTab.submitting}
            submitLabel={`Add ${config?.modelName || 'Record'}`}
            guideId={guideId ? `${guideId}.create` : undefined}
          />
        ) : null
      )}

      {/* 2. Edit Modal: Explicit component or auto-generated from formConfig */}
      {crudTab.tabCan.update && (
        EditModal ? (
          <EditModal
            show={crudTab.editModal.open}
            onHide={() => {
              crudTab.editModal.hide();
              crudTab.setSelectedRecord(null);
            }}
            onSubmit={handleEditSubmit}
            record={crudTab.selectedRecord}
            parentRecord={parentRecord}
            headerRecord={parentRecord}
            preselectedCompany={crudTab.companyId}
            initialHeader={crudTab.headerPk}
            submitting={crudTab.submitting}
            onSuccess={crudTab.refetch}
            reload={crudTab.refetch}
            {...(editModalProps || {})}
          />
        ) : resolvedFormConfig && crudTab.editModal.open ? (
          <CrudFormModal
            show={crudTab.editModal.open}
            onHide={() => {
              crudTab.editModal.hide();
              crudTab.setSelectedRecord(null);
            }}
            formConfig={resolvedFormConfig}
            record={
              shouldFetchEditDetail
                ? fetchedEditDetail || (editDetailLoading ? null : crudTab.selectedRecord)
                : crudTab.selectedRecord
            }
            isEdit={true}
            title={`Edit ${config?.modelName || 'Record'}`}
            onSubmit={handleEditSubmit}
            submitting={crudTab.submitting}
            submitDisabled={shouldFetchEditDetail && editDetailLoading && !fetchedEditDetail}
            submitLabel="Save Changes"
            guideId={guideId ? `${guideId}.edit` : undefined}
          />
        ) : null
      )}

      {/* 2b. Quick-View Detail Modal (when detailConfig is provided) */}
      {resolvedDetailConfig && crudTab.viewModal.open && (
        <CrudDetailModal
          show={crudTab.viewModal.open}
          onHide={() => {
            crudTab.viewModal.hide();
            crudTab.setViewingRecord(null);
          }}
          record={
            shouldFetchViewDetail ? fetchedViewDetail || crudTab.viewingRecord : crudTab.viewingRecord
          }
          detailConfig={resolvedDetailConfig}
          config={config}
          can={crudTab.tabCan}
          loading={shouldFetchViewDetail && viewDetailLoading && !fetchedViewDetail}
          onEdit={
            (EditModal || resolvedFormConfig) && crudTab.tabCan?.update && crudTab.effectiveParentCanEdit
              ? (rec) => {
                  crudTab.setSelectedRecord(rec);
                  crudTab.editModal.show();
                }
              : undefined
          }
          onHistory={
            crudTab.recordActions?.openHistory
              ? (rec) => crudTab.recordActions.openHistory(rec)
              : undefined
          }
          guideId={guideId ? `${guideId}.detail` : undefined}
        />
      )}

      {/* 3. Global Bulk Upload Modal (Excel, CSV, JSON) */}
      {resolvedBulkApi &&
        crudTab.bulkUploadModal.open && (
        crudTab.canBulkUpload ||
        crudTab.tabCan?.bulkUploadExcel ||
        crudTab.tabCan?.bulkUploadCsv ||
        crudTab.tabCan?.bulkUploadJson ||
        crudTab.tabCan?.bulk_upload_excel ||
        crudTab.tabCan?.bulk_upload_csv ||
        crudTab.tabCan?.bulk_upload_json
      ) && (
        <BulkUploadModal
          show={crudTab.bulkUploadModal.open}
          onHide={crudTab.bulkUploadModal.hide}
          api={resolvedBulkApi}
          company={crudTab.companyId}
          can={crudTab.tabCan}
          title={bulkUpload?.title || `Bulk Upload ${config?.modelName || 'Record'}s`}
          templateParams={
            crudTab.headerPk && crudTab.parentKey
              ? { [crudTab.parentKey]: crudTab.headerPk, ...(bulkUpload?.templateParams || {}) }
              : bulkUpload?.templateParams
          }
          onCompleted={() => {
            crudTab.refetch();
            onMutationSuccess?.();
          }}
        />
      )}

      {/* 4. Global Bulk Upload Job History Modal */}
      {resolvedBulkApi && crudTab.bulkHistoryModal.open && (
        <BulkJobHistoryModal
          show={crudTab.bulkHistoryModal.open}
          onHide={crudTab.bulkHistoryModal.hide}
          api={resolvedBulkApi}
          company={crudTab.companyId}
          title={bulkUpload?.historyTitle || `${config?.modelName || 'Record'} Bulk Upload History`}
          onCompleted={() => {
            crudTab.refetch();
            onMutationSuccess?.();
          }}
        />
      )}

      {/* 5. Action Confirm & Record History Modals */}
      <ModuleActionModals recordActions={crudTab.recordActions} />
    </>
  );
}
