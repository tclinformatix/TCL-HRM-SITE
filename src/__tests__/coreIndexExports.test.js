import { describe, it, expect } from 'vitest';
import * as CoreExports from '@/core';

describe('@/core Master Barrel Exports', () => {
  it('exports all CRUD components without collision', () => {
    expect(CoreExports.CrudModal).toBeDefined();
    expect(CoreExports.CrudFilterBar).toBeDefined();
    expect(CoreExports.CrudHeaderActions).toBeDefined();
    expect(CoreExports.CrudFilterPanel).toBeDefined();
    expect(CoreExports.CrudListPage).toBeDefined();
    expect(CoreExports.SmartTableSection).toBeDefined();
    expect(CoreExports.ModuleGuard).toBeDefined();
    expect(CoreExports.ModuleActionModals).toBeDefined();
  });

  it('exports all Form & Dropdown components', () => {
    expect(CoreExports.RHFDropdown).toBeDefined();
    expect(CoreExports.RHFMultiSelectDropdown).toBeDefined();
    expect(CoreExports.RHFTextInput).toBeDefined();
    expect(CoreExports.RHFNumberInput).toBeDefined();
  });

  it('exports all Core Hooks', () => {
    expect(CoreExports.useCrudList).toBeDefined();
    expect(CoreExports.useRecordActions).toBeDefined();
    expect(CoreExports.useModal).toBeDefined();
    expect(CoreExports.useDropdownSource).toBeDefined();
    expect(CoreExports.useCompanySolver).toBeDefined();
    expect(CoreExports.useUrlFilter).toBeDefined();
  });
});
