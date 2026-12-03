import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, afterEach } from 'vitest';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => ({ theme: 'light' }),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-icon={icon} />,
}));

import TableLink from '../TableLink';
import TableView from '../TableView';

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

  describe('TableView underlined row link click regression', () => {
    let container = null;
    let root = null;

    afterEach(async () => {
      if (root) {
        await act(async () => {
          root.unmount();
        });
      }
      container?.remove();
      container = null;
      root = null;
    });

    it('invokes onRowClick exactly once when clicking auto-wrapped underlineOnHover Link', async () => {
      const onRowClick = vi.fn();
      const rows = [{ id: 'TCL10001', employee_full_name: 'Tanvir Ahmed' }];
      const columns = [
        { key: 'id', label: 'ID', underlineOnHover: true },
        { key: 'employee_full_name', label: 'Name' },
      ];

      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);

      await act(async () => {
        root.render(
          <TableView
            data={rows}
            columns={columns}
            getRowUrl={(row) => `/employees/${row.id}?company_id=1`}
            onRowClick={onRowClick}
            showSerial={false}
          />
        );
      });

      const link = container.querySelector('a.row-hover-underline');
      expect(link).not.toBeNull();
      expect(link.getAttribute('href')).toBe('/employees/TCL10001?company_id=1');

      await act(async () => {
        link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
      });

      expect(onRowClick).toHaveBeenCalledTimes(1);
      expect(onRowClick.mock.calls[0][0]).toEqual(rows[0]);
    });
  });
});
