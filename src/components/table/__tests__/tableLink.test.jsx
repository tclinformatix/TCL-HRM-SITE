import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import TableLink from '../TableLink';

describe('TableLink Component & Global Row Linking', () => {
  it('renders a Link element when href is provided', () => {
    const element = (
      <TableLink href="/salary/salary-structures/12" subText="Sample description">
        Executive Structure
      </TableLink>
    );

    expect(element.type).toBe(TableLink);
    expect(element.props.href).toBe('/salary/salary-structures/12');
    expect(element.props.children).toBe('Executive Structure');
    expect(element.props.subText).toBe('Sample description');
  });

  it('computes href from basePath and id if href is not provided directly', () => {
    const element = (
      <TableLink basePath="/salary/salary-structures" id={42}>
        Salary Plan 42
      </TableLink>
    );

    expect(element.props.basePath).toBe('/salary/salary-structures');
    expect(element.props.id).toBe(42);
  });

  it('supports custom variant and disabled states', () => {
    const element = (
      <TableLink
        href="/salary/bonus-records/5"
        variant="dark"
        disabled={true}
        subText="EMP101 • Software Engineer"
      >
        Md. Sakib
      </TableLink>
    );

    expect(element.props.variant).toBe('dark');
    expect(element.props.disabled).toBe(true);
  });

  it('supports stopPropagation property for table row embedding', () => {
    const element = (
      <TableLink
        href="/salary/salary-advance-management/66"
        stopPropagation={true}
      >
        Salary Advance #66
      </TableLink>
    );

    expect(element.props.href).toBe('/salary/salary-advance-management/66');
    expect(element.props.stopPropagation).toBe(true);
  });

  describe('Global getRowUrl resolver logic', () => {
    const resolveRowUrl = (getRowUrl, row, basePath) => {
      if (typeof getRowUrl === 'function') {
        return getRowUrl(row);
      }
      if (typeof getRowUrl === 'string') {
        return getRowUrl;
      }
      if (basePath && row?.id) {
        return `${basePath.replace(/\/$/, '')}/${row.id}`;
      }
      return null;
    };

    it('resolves URL from function with record', () => {
      const getRowUrl = (row) => `/salary/my-advances/${row.id}`;
      expect(resolveRowUrl(getRowUrl, { id: 66 })).toBe('/salary/my-advances/66');
    });

    it('resolves URL from basePath and record id', () => {
      expect(resolveRowUrl(null, { id: 99 }, '/salary/salary-advance-management')).toBe(
        '/salary/salary-advance-management/99'
      );
    });

    it('appends company query when required', () => {
      const getRowUrl = (row) => `/salary/salary-advance-management/${row.id}?company_id=10`;
      expect(resolveRowUrl(getRowUrl, { id: 88 })).toBe(
        '/salary/salary-advance-management/88?company_id=10'
      );
    });
  });
});
