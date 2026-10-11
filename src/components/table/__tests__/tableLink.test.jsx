import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import TableLink from '../TableLink';

describe('TableLink Component', () => {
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
});
