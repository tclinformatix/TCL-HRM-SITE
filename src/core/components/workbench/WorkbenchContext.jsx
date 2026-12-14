'use client';

import React, { createContext, useContext } from 'react';

/**
 * Shared context for Architecture H Specialized Interactive Workbenches (`CrudWorkbenchPage`).
 *
 * Exposes resolved company scope, multi-feature RBAC (`can`, `canByFeature`, `uiPermissions`),
 * custom workbench scope state, URL filter patching, and reload triggers to child visual
 * canvases, toolbars, and panels without prop drilling.
 */
export const WorkbenchContext = createContext(null);

export function WorkbenchProvider({ value, children }) {
  return (
    <WorkbenchContext.Provider value={value}>
      {children}
    </WorkbenchContext.Provider>
  );
}

/**
 * Reads the active `CrudWorkbenchPage` scope from any descendant canvas or panel.
 * Returns a safe default object if called outside a `CrudWorkbenchPage` so canvases
 * remain independently unit-testable.
 */
export function useWorkbenchScope() {
  const ctx = useContext(WorkbenchContext);
  if (ctx) return ctx;
  return {
    config: null,
    companyId: '',
    companies: [],
    selectedCompany: null,
    companiesLoading: false,
    setCompanyId: () => {},
    can: {},
    canByFeature: {},
    uiPermissions: {},
    isSuperUser: false,
    scope: {},
    setScopeValue: () => {},
    patchUrl: () => {},
    reload: () => {},
    refreshKey: 0,
  };
}

export default WorkbenchContext;
