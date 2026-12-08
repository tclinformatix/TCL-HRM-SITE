'use client';

import React, { useMemo, useState } from 'react';
import { ButtonGroup } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CrudListPage from '../crud/CrudListPage';

/**
 * Standard Architecture G Tree & Grouped List Page Engine.
 *
 * Reuses 100% of `CrudListPage` chrome (ModuleGuard, PageTitle, CrudFilterPanel,
 * CrudHeaderActions, statsStrip, BulkUploadModal, BulkJobHistoryModal,
 * Create/Edit/Detail/History modals) while swapping the list body between
 * `CrudTreeTable` (`viewMode="tree"`), `CrudGroupedTable` (`viewMode="grouped"`),
 * and `SmartTableSection` (`viewMode="table"`).
 *
 * Supports an optional built-in Tree / Flat segmented toggle (`allowFlatToggle`).
 */
export default function CrudTreeListPage({
  viewMode: controlledViewMode,
  defaultViewMode = 'tree',
  onViewModeChange = null,
  allowFlatToggle = false,
  viewModeLabels = {
    tree: 'Tree',
    table: 'Flat',
    grouped: 'Grouped',
  },
  tree = null,
  treeKey = 'name',
  indentSize = 24,
  renderNodeIcon = null,
  showTreeControls = true,
  onToggleExpand = null,
  onExpandAll = null,
  onCollapseAll = null,
  onLoadMoreChildren = null,
  treeProps = null,
  groupedProps = null,
  tableProps = null,
  ...listPageProps
}) {
  const [internalViewMode, setInternalViewMode] = useState(defaultViewMode);
  const activeViewMode = controlledViewMode ?? internalViewMode;

  const handleViewModeChange = (nextMode) => {
    if (nextMode === activeViewMode) return;
    if (controlledViewMode === undefined) {
      setInternalViewMode(nextMode);
    }
    onViewModeChange?.(nextMode);
  };

  const viewModeToggle = useMemo(() => {
    if (!allowFlatToggle) return null;
    const primaryMode = defaultViewMode === 'grouped' ? 'grouped' : 'tree';
    const primaryIcon =
      primaryMode === 'grouped'
        ? 'solar:layers-minimalistic-broken'
        : 'solar:hierarchy-broken';

    return (
      <ButtonGroup size="sm" aria-label="View mode toggle" className="flex-shrink-0">
        <AppButton
          variant={activeViewMode === primaryMode ? 'primary' : 'soft-secondary'}
          size="sm"
          onClick={() => handleViewModeChange(primaryMode)}
          aria-pressed={activeViewMode === primaryMode}
        >
          <IconifyIcon icon={primaryIcon} className="me-1" />
          {viewModeLabels?.[primaryMode] || (primaryMode === 'grouped' ? 'Grouped' : 'Tree')}
        </AppButton>
        <AppButton
          variant={activeViewMode === 'table' ? 'primary' : 'soft-secondary'}
          size="sm"
          onClick={() => handleViewModeChange('table')}
          aria-pressed={activeViewMode === 'table'}
        >
          <IconifyIcon icon="solar:list-broken" className="me-1" />
          {viewModeLabels?.table || 'Flat'}
        </AppButton>
      </ButtonGroup>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowFlatToggle, activeViewMode, defaultViewMode, viewModeLabels]);

  const mergedTreeProps = useMemo(
    () => ({
      tree,
      treeKey,
      indentSize,
      renderNodeIcon,
      showTreeControls,
      ...(onToggleExpand ? { onToggleExpand } : {}),
      ...(onExpandAll ? { onExpandAll } : {}),
      ...(onCollapseAll ? { onCollapseAll } : {}),
      ...(onLoadMoreChildren ? { onLoadMoreChildren } : {}),
      ...(viewModeToggle ? { viewModeToggle } : {}),
      ...(treeProps || {}),
    }),
    [
      tree,
      treeKey,
      indentSize,
      renderNodeIcon,
      showTreeControls,
      onToggleExpand,
      onExpandAll,
      onCollapseAll,
      onLoadMoreChildren,
      viewModeToggle,
      treeProps,
    ]
  );

  const mergedGroupedProps = useMemo(
    () => ({
      ...(viewModeToggle ? { viewModeToggle } : {}),
      ...(groupedProps || {}),
    }),
    [viewModeToggle, groupedProps]
  );

  const mergedTableProps = useMemo(() => {
    if (!viewModeToggle && !tableProps) return tableProps;
    return {
      ...(tableProps || {}),
      ...(viewModeToggle
        ? {
            searchActions: (
              <>
                {viewModeToggle}
                {tableProps?.searchActions || null}
              </>
            ),
          }
        : {}),
    };
  }, [tableProps, viewModeToggle]);

  return (
    <CrudListPage
      {...listPageProps}
      viewMode={activeViewMode}
      treeProps={mergedTreeProps}
      groupedProps={mergedGroupedProps}
      tableProps={mergedTableProps}
    />
  );
}
