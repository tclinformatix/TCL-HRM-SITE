'use client';

import React, { createContext, useContext } from 'react';

export const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ value, children }) {
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

/**
 * Access the enclosing `CrudWorkspaceHub` shared scope, multi-feature RBAC maps,
 * and 1-/2-level tab navigation helpers without prop drilling.
 *
 * @param {{ optional?: boolean }} [options] - Set `optional: true` when a component
 *   can render both standalone and embedded inside a `CrudWorkspaceHub`.
 */
export function useWorkspaceScope({ optional = false } = {}) {
  const ctx = useContext(WorkspaceContext);
  if (!ctx && !optional) {
    throw new Error(
      '[useWorkspaceScope] Must be called inside a <CrudWorkspaceHub> (or pass { optional: true }).'
    );
  }
  return ctx;
}

export default useWorkspaceScope;
