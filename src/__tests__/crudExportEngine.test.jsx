import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import CrudHeaderActions from '@/core/components/crud/CrudHeaderActions';

describe('Universal CRUD Export Engine & Header Actions', () => {
  it('renders ExportDropdown inside CrudHeaderActions when canExport and onExport are provided', () => {
    const handleExport = vi.fn();
    const html = renderToStaticMarkup(
      <CrudHeaderActions
        canExport={true}
        onExport={handleExport}
        exportCan={{ export: true, excel_export: true }}
      />
    );

    // Should include export dropdown button
    expect(html).toContain('Export');
  });

  it('does not render ExportDropdown when canExport is false', () => {
    const handleExport = vi.fn();
    const html = renderToStaticMarkup(
      <CrudHeaderActions
        canExport={false}
        onExport={handleExport}
      />
    );

    expect(html).not.toContain('Export');
  });

  it('promotes ExportDropdown directly to the toolbar when it is the sole secondary action', () => {
    const handleExport = vi.fn();
    const html = renderToStaticMarkup(
      <CrudHeaderActions
        canAuditViewModel={false}
        canExport={true}
        onExport={handleExport}
        exportCan={{ export: true, excel_export: true }}
      />
    );

    // Single action promotion: No "More Actions" drawer dock
    expect(html).not.toContain('More Actions');
    expect(html).toContain('Export');
  });

  it('groups Feature Audit History and ExportDropdown into "More Actions" when both are present', () => {
    const handleExport = vi.fn();
    const handleHistory = vi.fn();
    const html = renderToStaticMarkup(
      <CrudHeaderActions
        canAuditViewModel={true}
        onOpenHistory={handleHistory}
        canExport={true}
        onExport={handleExport}
        exportCan={{ export: true, excel_export: true }}
      />
    );

    // Both are present, so SlideActionDrawer shows "More Actions" with count 2
    expect(html).toContain('More Actions');
    expect(html).toContain('2');
  });
});
