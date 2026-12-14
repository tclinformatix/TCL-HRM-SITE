import { describe, it, expect } from 'vitest';
import * as CoreExports from '@/core';

describe('@/core Master Barrel Exports', () => {
  it('exports all CRUD components without collision', () => {
    expect(CoreExports.CrudModal).toBeDefined();
    expect(CoreExports.CrudFilterBar).toBeDefined();
    expect(CoreExports.CrudHeaderActions).toBeDefined();
    expect(CoreExports.CrudFilterPanel).toBeDefined();
    expect(CoreExports.CrudListPage).toBeDefined();
    expect(CoreExports.CrudRedirectOverlay).toBeDefined();
    expect(CoreExports.SmartTableSection).toBeDefined();
    expect(CoreExports.ModuleGuard).toBeDefined();
    expect(CoreExports.ModuleActionModals).toBeDefined();
  });

  it('exports all Form & Dropdown components', () => {
    expect(CoreExports.RHFDropdown).toBeDefined();
    expect(CoreExports.RHFMultiSelectDropdown).toBeDefined();
    expect(CoreExports.RHFTextInput).toBeDefined();
    expect(CoreExports.RHFNumberInput).toBeDefined();
    expect(CoreExports.RHFCompanyField).toBeDefined();
    expect(CoreExports.FormSection).toBeDefined();
    expect(CoreExports.RHFSearchableCheckboxList).toBeDefined();
    expect(CoreExports.flattenFormFields).toBeDefined();
    expect(CoreExports.buildInitialFormValues).toBeDefined();
  });

  it('exports all Core Hooks', () => {
    expect(CoreExports.useCrudList).toBeDefined();
    expect(CoreExports.useCrudDetails).toBeDefined();
    expect(CoreExports.useRecordActions).toBeDefined();
    expect(CoreExports.useModal).toBeDefined();
    expect(CoreExports.useDropdownSource).toBeDefined();
    expect(CoreExports.useCompanySolver).toBeDefined();
    expect(CoreExports.useUrlFilter).toBeDefined();
    expect(CoreExports.useWorkspaceList).toBeDefined();
  });

  it('exports Details Architecture primitives', () => {
    expect(CoreExports.CrudDetailsPage).toBeDefined();
    expect(CoreExports.CrudDetailModal).toBeDefined();
    expect(CoreExports.WorkflowActionModal).toBeDefined();
    expect(CoreExports.DetailsHeader).toBeDefined();
    expect(CoreExports.DetailsCard).toBeDefined();
    expect(CoreExports.DetailsGrid).toBeDefined();
    expect(CoreExports.DetailsField).toBeDefined();
    expect(CoreExports.resolveAction).toBeDefined();
    expect(CoreExports.partitionActions).toBeDefined();
  });

  it('exports Actions and Permissions Constants Registry', () => {
    expect(CoreExports.PERMISSIONS).toBeDefined();
    expect(CoreExports.PERMISSIONS.VIEW).toBe('view');
    expect(CoreExports.PERMISSIONS.CREATE).toBe('create');
    expect(CoreExports.PERMISSIONS.UPDATE).toBe('update');
    expect(CoreExports.PERMISSIONS.DELETE).toBe('delete');
    expect(CoreExports.PERMISSIONS.POST).toBe('post');
    expect(CoreExports.PERMISSIONS.RELEASE).toBe('release');
    expect(CoreExports.PERMISSIONS.RESUBMIT).toBe('resubmit');
    expect(CoreExports.PERMISSIONS.REOPEN).toBe('reopen');
    expect(CoreExports.PERMISSIONS.REVISE).toBe('revise');
    expect(CoreExports.PERMISSIONS.ARCHIVE).toBe('archive');
    expect(CoreExports.PERMISSIONS.BULK_UPLOAD).toBe('bulk_upload');

    expect(CoreExports.HEADER_ACTIONS).toBeDefined();
    expect(CoreExports.HEADER_ACTIONS.CREATE).toBe('create');
    expect(CoreExports.HEADER_ACTIONS.MODEL_HISTORY).toBe('modelHistory');
    expect(CoreExports.HEADER_ACTIONS.BULK_UPLOAD).toBe('bulk_upload');

    expect(CoreExports.LIST_ACTIONS).toBeDefined();
    expect(CoreExports.LIST_ACTIONS.VIEW).toBe('view');
    expect(CoreExports.LIST_ACTIONS.EDIT).toBe('edit');

    expect(CoreExports.DETAILS_ACTIONS).toBeDefined();
    expect(CoreExports.DETAILS_ACTIONS.EDIT).toBe('edit');
    expect(CoreExports.DETAILS_ACTIONS.DELETE).toBe('delete');
    expect(CoreExports.DETAILS_ACTIONS.SUBMIT).toBe('submit');
    expect(CoreExports.DETAILS_ACTIONS.POST).toBe('post');
    expect(CoreExports.DETAILS_ACTIONS.RELEASE).toBe('release');
    expect(CoreExports.DETAILS_ACTIONS.RESUBMIT).toBe('resubmit');
    expect(CoreExports.DETAILS_ACTIONS.REOPEN).toBe('reopen');
    expect(CoreExports.DETAILS_ACTIONS.REVISE).toBe('revise');
    expect(CoreExports.DETAILS_ACTIONS.ARCHIVE).toBe('archive');

    expect(CoreExports.ACTIONS).toBeDefined();
    expect(CoreExports.ACTIONS.PERMISSIONS).toBe(CoreExports.PERMISSIONS);
  });

  it('exports Tabs Architecture primitives', () => {
    expect(CoreExports.CrudTabs).toBeDefined();
    expect(CoreExports.CrudTabTable).toBeDefined();
    expect(CoreExports.useTabNavigation).toBeDefined();
    expect(CoreExports.useCrudTab).toBeDefined();
    expect(CoreExports.checkTabPermission).toBeDefined();
    expect(CoreExports.defineTabConfig).toBeDefined();
  });

  it('exports Core Presentation Formatters and Download Helpers', () => {
    expect(CoreExports.formatCurrency).toBeDefined();
    expect(CoreExports.formatMoney).toBeDefined();
    expect(CoreExports.formatAmount).toBeDefined();
    expect(CoreExports.formatNumber).toBeDefined();
    expect(CoreExports.ceilTo3Decimals).toBeDefined();
    expect(CoreExports.formatCeil3Decimals).toBeDefined();
    expect(CoreExports.formatDate).toBeDefined();
    expect(CoreExports.formatDateText).toBeDefined();
    expect(CoreExports.formatTime).toBeDefined();
    expect(CoreExports.downloadBlob).toBeDefined();
    expect(CoreExports.openPdfPreview).toBeDefined();
    expect(CoreExports.applyServerErrors).toBeDefined();
    expect(CoreExports.handleFormError).toBeDefined();
    expect(CoreExports.extractErrorMessage).toBeDefined();
    expect(CoreExports.readEventValue).toBeDefined();
    expect(CoreExports.erpMoney).toBeDefined();
    expect(CoreExports.addMoney).toBeDefined();
    expect(CoreExports.subMoney).toBeDefined();
    expect(CoreExports.mulMoney).toBeDefined();
    expect(CoreExports.divMoney).toBeDefined();
    expect(CoreExports.roundMoney).toBeDefined();
    expect(CoreExports.percentOf).toBeDefined();
    expect(CoreExports.sumMoney).toBeDefined();
    expect(CoreExports.computeLineTotal).toBeDefined();
    expect(CoreExports.computeDocumentTotals).toBeDefined();
    expect(CoreExports.isBalanced).toBeDefined();
    expect(CoreExports.todayDhaka).toBeDefined();
    expect(CoreExports.shiftDate).toBeDefined();
    expect(CoreExports.inclusiveDayCount).toBeDefined();
    expect(CoreExports.showToast).toBeDefined();
    expect(CoreExports.zodResolver).toBeDefined();
    expect(CoreExports.createCrudApi).toBeDefined();
    expect(CoreExports.http).toBeDefined();
    expect(CoreExports.erpHttp).toBeDefined();
    expect(CoreExports.createHttpClient).toBeDefined();
    expect(CoreExports.normalizeCompanies).toBeDefined();
    expect(CoreExports.normalizePaginatedResponse).toBeDefined();
    expect(CoreExports.zRequiredId).toBeDefined();
    expect(CoreExports.zOptionalId).toBeDefined();
    expect(CoreExports.zRequiredNumber).toBeDefined();
    expect(CoreExports.zOptionalNumber).toBeDefined();
    expect(CoreExports.zNonNegativeNumber).toBeDefined();
    expect(CoreExports.buildEmployeeProfileSection).toBeDefined();
    expect(CoreExports.calculateLastWorkingDay).toBeDefined();
    expect(CoreExports.useLastWorkingDay).toBeDefined();
  });

  it('exports Shared UI Primitives and Feature Permissions Hook', () => {
    expect(CoreExports.useFeaturePermissions).toBeDefined();
    expect(CoreExports.AppButton).toBeDefined();
    expect(CoreExports.AppBadge).toBeDefined();
    expect(CoreExports.AppModal).toBeDefined();
    expect(CoreExports.StatusBadge).toBeDefined();
    expect(CoreExports.TableLink).toBeDefined();
    expect(CoreExports.EmployeeCell).toBeDefined();
    expect(CoreExports.makeSelectionColumn).toBeDefined();
    expect(CoreExports.defineColumn).toBeDefined();
    expect(CoreExports.buildAlignProps).toBeDefined();
    expect(CoreExports.normalizeAlign).toBeDefined();
    expect(CoreExports.buildDetailHref).toBeDefined();
    expect(CoreExports.makeEmployeeColumn).toBeDefined();
    expect(CoreExports.makeStatusColumn).toBeDefined();
    expect(CoreExports.makeDateColumn).toBeDefined();
    expect(CoreExports.makeCurrencyColumn).toBeDefined();
    expect(CoreExports.makeQuantityColumn).toBeDefined();
    expect(CoreExports.makePercentColumn).toBeDefined();
    expect(CoreExports.makeCodeColumn).toBeDefined();
    expect(CoreExports.makeBadgeColumn).toBeDefined();
    expect(CoreExports.makeEntityLinkColumn).toBeDefined();
    expect(CoreExports.makeTextMetaColumn).toBeDefined();
    expect(CoreExports.makeTextColumn).toBeDefined();
    expect(CoreExports.makeBooleanColumn).toBeDefined();
    expect(CoreExports.makeProgressColumn).toBeDefined();
    expect(CoreExports.PaginationBar).toBeDefined();
    expect(CoreExports.TableSearch).toBeDefined();
    expect(CoreExports.TableView).toBeDefined();
    expect(CoreExports.ActionConfirmModal).toBeDefined();
    expect(CoreExports.RecordHistoryModal).toBeDefined();
    expect(CoreExports.HistoryViewModal).toBeDefined();
    expect(CoreExports.RichActionDropdown).toBeDefined();
    expect(CoreExports.ModelHistoryButton).toBeDefined();
    expect(CoreExports.IconifyIcon).toBeDefined();
    expect(CoreExports.DocumentDownloadButton).toBeDefined();
    expect(CoreExports.VoucherLink).toBeDefined();
    expect(CoreExports.VoucherStatusBadge).toBeDefined();
    expect(CoreExports.voucherHref).toBeDefined();
    expect(CoreExports.KpiStrip).toBeDefined();
    expect(CoreExports.AnalyticsDrawerStrip).toBeDefined();
  });

  it('exports Enterprise Bulk Operations primitives (Excel, CSV, JSON)', () => {
    expect(CoreExports.BulkUploadModal).toBeDefined();
    expect(CoreExports.BulkJobHistoryModal).toBeDefined();
    expect(CoreExports.BulkSubmitModal).toBeDefined();
    expect(CoreExports.BulkActionsDropdown).toBeDefined();
    expect(CoreExports.createBulkApi).toBeDefined();
    expect(CoreExports.BULK_FORMATS).toBeDefined();
    expect(CoreExports.BULK_FORMATS.xlsx).toBeDefined();
    expect(CoreExports.BULK_FORMATS.csv).toBeDefined();
    expect(CoreExports.BULK_FORMATS.json).toBeDefined();
    expect(CoreExports.resolveBulkBaseUrl).toBeDefined();
    expect(CoreExports.isErpPath).toBeDefined();
    expect(CoreExports.ERP_PATH_PREFIXES).toBeDefined();
  });

  it('exports Report Hub Architecture primitives and factories (Archetype C)', () => {
    expect(CoreExports.ReportHubPage).toBeDefined();
    expect(CoreExports.ReportHub).toBeDefined();
    expect(CoreExports.ReportExplorerFrame).toBeDefined();
    expect(CoreExports.createReportApi).toBeDefined();
    expect(CoreExports.buildReportQuery).toBeDefined();
    expect(CoreExports.defineReportConfig).toBeDefined();
  });

  it('exports Company-Singleton Configuration Engine primitives (Archetype F)', () => {
    expect(CoreExports.CrudConfigPage).toBeDefined();
    expect(CoreExports.useCrudConfig).toBeDefined();
    expect(CoreExports.SENTINEL_UNCONFIGURED_ID).toBe('-1');
    expect(CoreExports.CONFIG_LOOKUP_BUILDERS).toBeDefined();
    expect(CoreExports.stripSentinelRecords).toBeDefined();
    expect(CoreExports.detectSentinelPlaceholder).toBeDefined();
    expect(CoreExports.isNotFoundConfigError).toBeDefined();
    expect(CoreExports.unwrapConfigRecord).toBeDefined();
    expect(CoreExports.unwrapConfigLookups).toBeDefined();
    expect(CoreExports.buildConfigLookupOptions).toBeDefined();
    expect(CoreExports.resolveFormConfigWithLookups).toBeDefined();
    expect(CoreExports.resolveConfigReadValue).toBeDefined();
  });

  it('exports Hierarchical Tree & Grouped List Engine primitives (Archetype G)', () => {
    expect(CoreExports.useLazyTree).toBeDefined();
    expect(CoreExports.CrudTreeTable).toBeDefined();
    expect(CoreExports.CrudGroupedTable).toBeDefined();
    expect(CoreExports.CrudTreeListPage).toBeDefined();
    expect(CoreExports.DEFAULT_GET_ID).toBeDefined();
    expect(CoreExports.DEFAULT_GET_PARENT_ID).toBeDefined();
    expect(CoreExports.DEFAULT_GET_HAS_CHILDREN).toBeDefined();
    expect(CoreExports.normalizeTreeId).toBeDefined();
    expect(CoreExports.getTreeNodeId).toBeDefined();
    expect(CoreExports.getTreeParentId).toBeDefined();
    expect(CoreExports.getTreeHasChildren).toBeDefined();
    expect(CoreExports.unwrapTreeItems).toBeDefined();
    expect(CoreExports.buildTreeFromFlat).toBeDefined();
    expect(CoreExports.flattenVisibleTree).toBeDefined();
    expect(CoreExports.groupRootsBy).toBeDefined();
    expect(CoreExports.groupRecordsBy).toBeDefined();
    expect(CoreExports.normalizeGroupedSections).toBeDefined();
  });

  it('exports Multi-Line Document Engine primitives (Archetype D)', () => {
    expect(CoreExports.RHFLineItemsGrid).toBeDefined();
    expect(CoreExports.DocumentTotalsCard).toBeDefined();
    expect(CoreExports.CrudDocumentLinesSection).toBeDefined();
    expect(CoreExports.AccountingTraceCard).toBeDefined();
    expect(CoreExports.GLPreviewPanel).toBeDefined();
    expect(CoreExports.DocumentAttachmentsSection).toBeDefined();
    expect(CoreExports.computeCommercialTotals).toBeDefined();
    expect(CoreExports.computeJournalTotals).toBeDefined();
    expect(CoreExports.getRowFieldError).toBeDefined();
    expect(CoreExports.getArrayRootError).toBeDefined();
    expect(CoreExports.formatAttachmentSize).toBeDefined();
    expect(CoreExports.isImageAttachment).toBeDefined();
    expect(CoreExports.isPdfAttachment).toBeDefined();
    expect(CoreExports.normalizeDocumentAttachments).toBeDefined();
    expect(CoreExports.normalizeAccountingVouchers).toBeDefined();
  });

  it('exports Multi-Tab & Hierarchical Workspace Hub Engine primitives (Archetype E)', () => {
    expect(CoreExports.CrudWorkspaceHub).toBeDefined();
    expect(CoreExports.WorkspaceContext).toBeDefined();
    expect(CoreExports.WorkspaceProvider).toBeDefined();
    expect(CoreExports.useWorkspaceScope).toBeDefined();
    expect(CoreExports.DEFAULT_WORKSPACE_ACTIONS).toBeDefined();
    expect(CoreExports.DEFAULT_CLEAR_ON_TAB_CHANGE).toBeDefined();
    expect(CoreExports.normalizeWorkspaceTab).toBeDefined();
    expect(CoreExports.normalizeWorkspaceTabs).toBeDefined();
    expect(CoreExports.collectWorkspaceFeatureConfig).toBeDefined();
    expect(CoreExports.toUiPermissions).toBeDefined();
    expect(CoreExports.buildFeatureCanMap).toBeDefined();
    expect(CoreExports.evaluateTabAccess).toBeDefined();
    expect(CoreExports.filterPermittedWorkspaceTabs).toBeDefined();
    expect(CoreExports.resolveWorkspaceTabState).toBeDefined();
    expect(CoreExports.buildWorkspaceTabUrl).toBeDefined();
  });

  it('exports Specialized Interactive Workbench Engine primitives (Archetype H)', () => {
    expect(CoreExports.CrudWorkbenchPage).toBeDefined();
    expect(CoreExports.WorkbenchContext).toBeDefined();
    expect(CoreExports.WorkbenchProvider).toBeDefined();
    expect(CoreExports.useWorkbenchScope).toBeDefined();
  });
});


