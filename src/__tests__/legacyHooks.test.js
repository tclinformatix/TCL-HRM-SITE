import { describe, it, expect } from 'vitest';
import * as depDropdowns from '@/hooks/useDependencyDropdowns';
import * as moduleFilters from '@/hooks/useModuleFilters';
import * as fetchList from '@/hooks/useFetchList';

describe('Planning-Forecasting Internal Hook Imports', () => {
  it('imports useDependencyDropdowns from @/hooks without error', () => {
    expect(depDropdowns.default).toBeDefined();
    expect(depDropdowns.useDependencyDropdowns).toBeDefined();
  });

  it('imports useModuleFilters from @/hooks without error', () => {
    expect(moduleFilters.default).toBeDefined();
    expect(moduleFilters.useModuleFilters).toBeDefined();
  });

  it('imports useFetchList from @/hooks without error', () => {
    expect(fetchList.default).toBeDefined();
    expect(fetchList.useFetchList).toBeDefined();
  });
});
