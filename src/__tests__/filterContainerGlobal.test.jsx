import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { GlobalDropdown } from '@/core';

function renderWithQuery(node) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      {node}
    </QueryClientProvider>
  );
}

describe('FilterContainer Global Smart Suppression', () => {
  it('suppresses filter card shell when only 1 company is present and no other filters exist, but renders actions', () => {
    const html = renderWithQuery(
      <FilterContainer>
        <Row>
          <Col>
            <GlobalDropdown
              type="company"
              name="company"
              required
              options={[{ id: 1, name: 'Acme Corp' }]}
              value="1"
            />
          </Col>
        </Row>
        <FilterActionButtons>
          <button type="button">Action Button</button>
        </FilterActionButtons>
      </FilterContainer>
    );

    // The "Filters" card header should NOT be in the HTML output
    expect(html.includes('Filters')).toBe(false);

    // The action button should still be rendered directly
    expect(html.includes('Action Button')).toBe(true);
  });

  it('renders filter card shell when multiple companies exist', () => {
    const html = renderWithQuery(
      <FilterContainer>
        <Row>
          <Col>
            <GlobalDropdown
              type="company"
              name="company"
              required
              options={[
                { id: 1, name: 'Acme Corp' },
                { id: 2, name: 'Beta Ltd' },
              ]}
              value="1"
            />
          </Col>
        </Row>
        <FilterActionButtons>
          <button type="button">Action Button</button>
        </FilterActionButtons>
      </FilterContainer>
    );

    // The "Filters" card header should be rendered
    expect(html.includes('Filters')).toBe(true);
    expect(html.includes('Action Button')).toBe(true);
  });

  it('renders filter card shell when 1 company is present but additional filters exist', () => {
    const html = renderWithQuery(
      <FilterContainer>
        <Row>
          <Col>
            <GlobalDropdown
              type="company"
              name="company"
              required
              options={[{ id: 1, name: 'Acme Corp' }]}
              value="1"
            />
          </Col>
          <Col>
            <select data-testid="status-filter">
              <option value="active">Active</option>
            </select>
          </Col>
        </Row>
        <FilterActionButtons>
          <button type="button">Action Button</button>
        </FilterActionButtons>
      </FilterContainer>
    );

    expect(html.includes('Filters')).toBe(true);
    expect(html.includes('status-filter')).toBe(true);
    expect(html.includes('Action Button')).toBe(true);
  });

  it('respects forceRender={true} or autoHideEmptyFilters={false}', () => {
    const html = renderWithQuery(
      <FilterContainer forceRender={true}>
        <Row>
          <Col>
            <GlobalDropdown
              type="company"
              name="company"
              required
              options={[{ id: 1, name: 'Acme Corp' }]}
              value="1"
            />
          </Col>
        </Row>
        <FilterActionButtons>
          <button type="button">Action Button</button>
        </FilterActionButtons>
      </FilterContainer>
    );

    expect(html.includes('Filters')).toBe(true);
    expect(html.includes('Action Button')).toBe(true);
  });

  it('renders filter card shell when activeFilterCount > 0 even with single company', () => {
    const html = renderWithQuery(
      <FilterContainer activeFilterCount={1}>
        <Row>
          <Col>
            <GlobalDropdown
              type="company"
              name="company"
              required
              options={[{ id: 1, name: 'Acme Corp' }]}
              value="1"
            />
          </Col>
        </Row>
        <FilterActionButtons>
          <button type="button">Action Button</button>
        </FilterActionButtons>
      </FilterContainer>
    );

    expect(html.includes('Filters')).toBe(true);
  });
});

describe('GlobalDropdown Company Auto-Hide Behavior', () => {
  it('renders only a hidden input when only 1 company exists with required={true}', () => {
    const html = renderWithQuery(
      <GlobalDropdown
        type="company"
        name="company"
        required
        options={[{ id: 1, name: 'Acme Corp' }]}
        value="1"
      />
    );
    expect(html).toContain('type="hidden"');
    expect(html).toContain('value="1"');
    expect(html).toContain('data-company-hidden="true"');
    expect(html).not.toContain('Select Company');
  });

  it('renders dropdown when multiple companies exist', () => {
    const html = renderWithQuery(
      <GlobalDropdown
        type="company"
        name="company"
        required
        options={[
          { id: 1, name: 'Acme Corp' },
          { id: 2, name: 'Beta Ltd' },
        ]}
        value="1"
      />
    );
    expect(html).toContain('global-dropdown-container');
    expect(html).not.toContain('data-company-hidden="true"');
  });

  it('renders dropdown when autoHideIfSingle={false} with single company', () => {
    const html = renderWithQuery(
      <GlobalDropdown
        type="company"
        name="company"
        required
        autoHideIfSingle={false}
        options={[{ id: 1, name: 'Acme Corp' }]}
        value="1"
      />
    );
    expect(html).toContain('global-dropdown-container');
    expect(html).not.toContain('data-company-hidden="true"');
  });

  it('correctly handles valueKey passed as a string (e.g. valueKey="id")', () => {
    const html = renderWithQuery(
      <GlobalDropdown
        type="company"
        name="company"
        required
        options={[{ id: 99, name: 'Acme Corp' }]}
        valueKey="id"
      />
    );
    expect(html).toContain('value="99"');
    expect(html).toContain('type="hidden"');
  });

  it('correctly handles valueKey passed as a function', () => {
    const html = renderWithQuery(
      <GlobalDropdown
        type="company"
        name="company"
        required
        options={[{ customId: 42, name: 'Acme Corp' }]}
        valueKey={(c) => c.customId}
      />
    );
    expect(html).toContain('value="42"');
    expect(html).toContain('type="hidden"');
  });
});
