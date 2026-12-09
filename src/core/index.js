/**
 * Enterprise Core Architecture Kit
 *
 * Centralized, unified, and declarative primitives for the new system.
 * Use this single entry point for all refactored modules:
 *
 * import {
 *   useCrudList,
 *   CrudModal,
 *   CrudFilterBar,
 *   SmartTableSection,
 *   ModuleGuard,
 *   ModuleActionModals,
 *   RHFDropdown,
 *   RHFMultiSelectDropdown,
 *   RHFTextInput,
 *   RHFNumberInput,
 *   RHFCurrencyInput,
 *   RHFPercentInput,
 *   RHFDatePicker,
 *   RHFTextarea,
 *   RHFSwitch,
 *   showToast,
 * } from '@/core';
 */

// 1. CRUD Listing & Modal Engine
export * from './components/crud';

// 2. React Hook Form & Dropdown Registry Controls
export * from './components/form';

// 3. Details Architecture
export * from './components/details';

// 4. Embedded & Sub-Table Architecture
export * from './components/table';

// 5. Tabs Architecture
export * from './components/tabs';

// 6. Core Enterprise Hooks
export * from './hooks';

// 5. Global Dropdown Registry
export {
  default as DROPDOWN_REGISTRY,
  DROPDOWN_REGISTRY as namedDropdownRegistry,
  getDropdownConfig,
  parseDropdownOptions,
  smartHumanizeLabel,
} from './config/dropdownRegistry';

// 6. Core Utilities
export * from './utils';

// 7. Master Actions & Permissions Constants
export * from './constants';
export { defineModuleConfig, defineTabConfig, defineReportConfig, FEATURE_KEYS, FEATURES } from '@/config/featuresRegistry';

// 8. Shared UI Primitives
export * from './components/ui';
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
export { default as UniversalDatePicker } from '@/components/form/UniversalDatePicker';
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
} from '@/components/table/columns';
export { guideAnchor, subAnchor, anchorSelector } from '@/guidance/anchor';

// 9. Enterprise Bulk Operations Architecture (Excel, CSV, JSON)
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

// 10. Report Hub Architecture (Archetype C)
export * from './components/reports';
export { createReportApi, buildReportQuery } from '@/utils/reportApi';

// 11. Company-Singleton Configuration Architecture (Archetype F)
export * from './components/config';

// 12. Hierarchical Tree & Grouped List Architecture (Archetype G)
export * from './components/tree';

// 13. Multi-Line Commercial & Financial Document Architecture (Archetype D)
export * from './components/document';

// 14. Multi-Tab & Hierarchical Workspace Hub Architecture (Archetype E)
export * from './components/workspace';

// 15. Specialized Interactive Workbench Architecture (Archetype H)
export * from './components/workbench';



