/**
 * Enterprise Core Architecture Kit
 *
 * Centralized, unified, and declarative primitives for the new system.
 * All re-exports point directly to leaf modules (no nested `export *` barrels)
 * so Next.js `optimizePackageImports: ['@/core']` resolves imports in one hop.
 */

// 1. CRUD Listing & Modal Engine
export { default as CrudModal } from './components/crud/CrudModal';
export { default as CrudFilterBar } from './components/crud/CrudFilterBar';
export { default as CrudHeaderActions } from './components/crud/CrudHeaderActions';
export { default as CrudFilterPanel } from './components/crud/CrudFilterPanel';
export { default as CrudListPage } from './components/crud/CrudListPage';
export { default as CrudRedirectOverlay } from './components/crud/CrudRedirectOverlay';
export { default as SmartTableSection } from '@/components/table/SmartTableSection';
export { default as ModuleGuard } from '@/components/guards/ModuleGuard';

// 2. React Hook Form & Dropdown Registry Controls
export { default as CrudForm } from './components/form/CrudForm';
export { default as CrudFormModal, flattenFormFields, buildInitialFormValues } from './components/form/CrudFormModal';
export { default as CrudFormCard } from './components/form/CrudFormCard';
export { default as FormFieldRenderer } from './components/form/FormFieldRenderer';
export { default as FormSection } from './components/form/FormSection';
export { default as RHFSearchableCheckboxList } from './components/form/RHFSearchableCheckboxList';
export { default as RHFTextInput } from './components/form/RHFTextInput';
export { default as RHFNumberInput } from './components/form/RHFNumberInput';
export { default as RHFCurrencyInput } from './components/form/RHFCurrencyInput';
export { default as RHFPercentInput } from './components/form/RHFPercentInput';
export { default as RHFSwitch } from './components/form/RHFSwitch';
export { default as RHFCheckbox } from './components/form/RHFCheckbox';
export { default as RHFCheckboxGroup } from './components/form/RHFCheckboxGroup';
export { default as RHFRadioGroup } from './components/form/RHFRadioGroup';
export { default as RHFDatePicker } from './components/form/RHFDatePicker';
export { default as RHFTimePicker } from './components/form/RHFTimePicker';
export { default as RHFTextarea } from './components/form/RHFTextarea';
export { default as RHFFileInput } from './components/form/RHFFileInput';
export { default as RHFSearchableDropdown } from './components/form/RHFSearchableDropdown';
export { default as RHFDropdown } from './components/form/RHFDropdown';
export { default as RHFMultiSelectDropdown } from './components/form/RHFMultiSelectDropdown';
export { default as GlobalDropdown } from '@/components/form/GlobalDropdown';
export { default as UniversalMultiSelectDropdown } from '@/components/form/UniversalMultiSelectDropdown';
export { default as UniversalDatePicker } from '@/components/form/UniversalDatePicker';
export { default as RHFCompanyField } from './components/form/RHFCompanyField';

// 3. Details Architecture
export { default as CrudDetailsPage } from './components/details/CrudDetailsPage';
export { default as CrudDetailModal } from './components/details/CrudDetailModal';
export { default as WorkflowActionModal } from './components/details/WorkflowActionModal';
export { default as DetailsHeader } from './components/details/DetailsHeader';
export { default as DetailsActionsRenderer } from './components/details/DetailsActionsRenderer';
export {
  default as DetailsCard,
  DetailsGrid,
  DetailsField,
  DetailsFormField,
  DetailsSection,
  isSectionVisible,
  resolvePropertyPath,
} from './components/details/DetailsCard';
export { resolveAction, partitionActions } from './components/details/resolveAction';
export { CANONICAL_ACTIONS } from './components/details/canonicalActions';
export { buildEmployeeProfileSection } from './components/details/sectionBuilders';

// 4. Embedded & Sub-Table Architecture
export { default as CrudSubTable } from './components/table/CrudSubTable';

// 5. Tabs Architecture
export { default as CrudTabs } from './components/tabs/CrudTabs';
export { default as CrudTabTable } from './components/tabs/CrudTabTable';

// 6. Core Enterprise Hooks
export { useCrudList, default as defaultUseCrudList } from './hooks/useCrudList';
export { useCrudDetails, default as defaultUseCrudDetails } from './hooks/useCrudDetails';
export { useRecordActions, ModuleActionModals } from './hooks/useRecordActions';
export { useModal, useModalView } from './hooks/useModalView';
export { useDropdownSource } from './hooks/useDropdownSource';
export { useCompanySolver } from './hooks/useCompanySolver';
export { default as useUrlFilter } from './hooks/useUrlFilter';
export { useSubTableState, default as defaultUseSubTableState } from './hooks/useSubTableState';
export { useTabNavigation, checkTabPermission, default as defaultUseTabNavigation } from './hooks/useTabNavigation';
export { useCrudTab, default as defaultUseCrudTab } from './hooks/useCrudTab';
export { useWorkspaceList, default as defaultUseWorkspaceList } from './hooks/useWorkspaceList';
export { useServerQueryList, default as defaultUseServerQueryList } from './hooks/useServerQueryList';
export { useFeaturePermissions } from '@/context/PermissionsStore';
export { default as useActionConfirm } from '@/hooks/useActionConfirm';

// 7. Global Dropdown Registry
export {
  default as DROPDOWN_REGISTRY,
  DROPDOWN_REGISTRY as namedDropdownRegistry,
  getDropdownConfig,
  parseDropdownOptions,
  smartHumanizeLabel,
} from './config/dropdownRegistry';

// 8. Core Utilities
export { default as zodResolver, zodResolver as namedZodResolver } from './utils/zodResolver';
export { applyServerErrors } from './utils/applyServerErrors';
export { handleFormError, extractErrorMessage, readEventValue } from './utils/handleFormError';
export {
  default as erpMoney,
  toUnits,
  fromUnits,
  toDecimalString,
  roundMoney,
  addMoney,
  subMoney,
  mulMoney,
  divMoney,
  percentOf,
  sumMoney,
  computeLineTotal,
  computeDocumentTotals,
  isBalanced,
} from './utils/erpMoney';
export { showToast, dismissToast } from './utils/toast';
export { createCrudApi } from './utils/createCrudApi';
export { normalizeCompanies, normalizePaginatedResponse } from './utils/normalizeErpData';
export {
  toRequiredId,
  toRequiredNumber,
  toOptionalNumber,
  zRequiredId,
  zOptionalId,
  zRequiredNumber,
  zOptionalNumber,
  zNonNegativeNumber,
} from './utils/zodHelpers';
export {
  http,
  erpHttp,
  createHttpClient,
  normalizeParams,
  DEFAULT_PARAM_KEY_MAP,
  serializeParams,
} from '@/utils/httpClient';
export {
  formatCurrency,
  formatMoney,
  formatAmount,
  formatNumber,
  ceilTo3Decimals,
  formatCeil3Decimals,
} from '@/utils/numberFormatter';
export { default as formatDate } from '@/utils/formatDate';
export { default as formatDateText } from '@/utils/formatDateText';
export { default as formatTime } from '@/utils/formatTime';
export { todayDhaka, shiftDate, inclusiveDayCount } from '@/utils/dhakaDate';
export { default as downloadBlob } from '@/utils/downloadBlob';
export { openPdfPreview, openPdfPreview as namedOpenPdfPreview } from '@/utils/openPdfPreview';
export { openPdfBlob } from '@/utils/openPdfBlob';
export {
  calculateLastWorkingDay,
  useLastWorkingDay,
  default as defaultCalculateLastWorkingDay,
} from './utils/calculateLastWorkingDay';

// 9. Master Actions & Permissions Constants
export {
  PERMISSIONS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  ACTIONS,
} from './constants/actions';
export { defineModuleConfig, defineTabConfig, defineReportConfig, FEATURE_KEYS, FEATURES } from '@/config/featuresRegistry';

// 10. Shared UI Primitives
export { default as VoucherLink, VoucherStatusBadge, voucherHref } from './components/ui/VoucherLink';
export { default as KpiStrip } from './components/ui/KpiStrip';
export { default as AnalyticsDrawerStrip } from './components/ui/AnalyticsDrawerStrip';
export { default as PageTitle } from '@/components/ui/PageTitle';
export { default as BackButton } from '@/components/ui/BackButton';
export { default as CardTabs } from '@/components/ui/CardTabs';
export { default as DetailsPageHeader } from '@/components/details/DetailsPageHeader';
export { default as useTabState } from '@/hooks/useTabState';
export { default as AppButton } from '@/components/ui/AppButton';
export { default as AppBadge } from '@/components/ui/AppBadge';
export { default as AppModal } from '@/components/ui/AppModal';
export { default as DateBadge } from '@/components/ui/DateBadge';
export { default as StatusBadge } from '@/components/ui/StatusBadge';
export { default as TableLink } from '@/components/table/TableLink';
export { default as EmployeeCell } from '@/components/table/EmployeeCell';
export { default as PaginationBar } from '@/components/table/PaginationBar';
export { default as TableSearch } from '@/components/table/TableSearch';
export { default as TableView } from '@/components/table/TableView';
export { default as ActionConfirmModal } from '@/components/modals/ActionConfirmModal';
export { default as RecordHistoryModal } from '@/components/modals/RecordHistoryModal';
export { default as HistoryViewModal } from '@/components/modals/HistoryViewModal';
export { default as RichActionDropdown } from '@/components/ui/RichActionDropdown';
export { default as ModelHistoryButton } from '@/components/ui/ModelHistoryButton';
export { default as IconifyIcon } from '@/components/wrappers/IconifyIcon';
export { default as DocumentDownloadButton } from '@/components/ui/DocumentDownloadButton';
export { default as KpiTile } from '@/components/ui/KpiTile';
export { default as UniversalSearchableDropdown } from '@/components/form/UniversalSearchableDropdown';
export { default as SmoothCollapse } from '@/components/ui/SmoothCollapse';
export { default as AnalyticsButton } from '@/components/ui/AnalyticsButton';
export { default as useRowSelection } from '@/hooks/useRowSelection';
export { makeSelectionColumn } from '@/components/table/SelectionColumn';
export {
  defineColumn,
  buildAlignProps,
  normalizeAlign,
  buildDetailHref,
  makeEmployeeColumn,
  makeStatusColumn,
  makeDateColumn,
  makeCurrencyColumn,
  makeQuantityColumn,
  makePercentColumn,
  makeCodeColumn,
  makeBadgeColumn,
  makeEntityLinkColumn,
  makeTextMetaColumn,
  makeTextColumn,
  makeBooleanColumn,
  makeProgressColumn,
  makeItemColumn,
  makeAuditColumn,
  makeAccountColumn,
  makeVoucherColumn,
} from '@/components/table/columns';
export { guideAnchor, subAnchor, anchorSelector } from '@/guidance/anchor';

// 11. Enterprise Bulk Operations Architecture (Excel, CSV, JSON)
export { default as BulkUploadModal } from '@/components/bulk/BulkUploadModal';
export { default as BulkJobHistoryModal } from '@/components/bulk/BulkJobHistoryModal';
export { default as BulkSubmitModal } from '@/components/bulk/BulkSubmitModal';
export { default as BulkActionsDropdown } from '@/components/bulk/BulkActionsDropdown';
export {
  createBulkApi,
  BULK_FORMATS,
  resolveBulkBaseUrl,
  isErpPath,
  ERP_PATH_PREFIXES,
} from '@/components/bulk/bulkUploadApi';

// 12. Report Hub Architecture (Archetype C)
export { default as ReportHubPage } from './components/reports/ReportHubPage';
export { default as ReportHub } from '@/components/reports/ReportHub';
export { default as ReportExplorerFrame } from './components/reports/ReportExplorerFrame';
export { createReportApi, buildReportQuery } from '@/utils/reportApi';

// 13. Company-Singleton Configuration Architecture (Archetype F)
export { default as CrudConfigPage } from './components/config/CrudConfigPage';
export { useCrudConfig } from './components/config/useCrudConfig';
export {
  SENTINEL_UNCONFIGURED_ID,
  CONFIG_LOOKUP_BUILDERS,
  stripSentinelRecords,
  detectSentinelPlaceholder,
  isNotFoundConfigError,
  unwrapConfigRecord,
  unwrapConfigLookups,
  buildConfigLookupOptions,
  resolveFormConfigWithLookups,
  resolveConfigReadValue,
  hasFormFields,
} from './components/config/configHelpers';

// 14. Hierarchical Tree & Grouped List Architecture (Archetype G)
export { default as useLazyTree } from './components/tree/useLazyTree';
export { default as CrudTreeTable } from './components/tree/CrudTreeTable';
export { default as CrudGroupedTable } from './components/tree/CrudGroupedTable';
export { default as CrudTreeListPage } from './components/tree/CrudTreeListPage';
export {
  DEFAULT_GET_ID,
  DEFAULT_GET_PARENT_ID,
  DEFAULT_GET_HAS_CHILDREN,
  normalizeTreeId,
  getTreeNodeId,
  getTreeParentId,
  getTreeHasChildren,
  unwrapTreeItems,
  buildTreeFromFlat,
  flattenVisibleTree,
  groupRootsBy,
  groupRecordsBy,
  normalizeGroupedSections,
} from './components/tree/treeHelpers';

// 15. Multi-Line Commercial & Financial Document Architecture (Archetype D)
export { default as RHFLineItemsGrid } from './components/document/RHFLineItemsGrid';
export { default as DocumentTotalsCard } from './components/document/DocumentTotalsCard';
export { default as CrudDocumentLinesSection } from './components/document/CrudDocumentLinesSection';
export { default as AccountingTraceCard, GLPreviewPanel } from './components/document/AccountingTraceCard';
export { default as DocumentAttachmentsSection } from './components/document/DocumentAttachmentsSection';
export {
  computeCommercialTotals,
  computeJournalTotals,
  getRowFieldError,
  getArrayRootError,
  formatAttachmentSize,
  isImageAttachment,
  isPdfAttachment,
  normalizeDocumentAttachments,
  normalizeAccountingVouchers,
} from './components/document/documentHelpers';

// 16. Multi-Tab & Hierarchical Workspace Hub Architecture (Archetype E)
export { default as CrudWorkspaceHub } from './components/workspace/CrudWorkspaceHub';
export {
  WorkspaceContext,
  WorkspaceProvider,
  useWorkspaceScope,
} from './components/workspace/WorkspaceContext';
export {
  DEFAULT_WORKSPACE_ACTIONS,
  DEFAULT_CLEAR_ON_TAB_CHANGE,
  normalizeWorkspaceTab,
  normalizeWorkspaceTabs,
  collectWorkspaceFeatureConfig,
  toUiPermissions,
  buildFeatureCanMap,
  evaluateTabAccess,
  filterPermittedWorkspaceTabs,
  resolveWorkspaceTabState,
  buildWorkspaceTabUrl,
} from './components/workspace/workspaceHelpers';

// 17. Specialized Interactive Workbench Architecture (Archetype H)
export { default as CrudWorkbenchPage } from './components/workbench/CrudWorkbenchPage';
export {
  WorkbenchContext,
  WorkbenchProvider,
  useWorkbenchScope,
} from './components/workbench/WorkbenchContext';
