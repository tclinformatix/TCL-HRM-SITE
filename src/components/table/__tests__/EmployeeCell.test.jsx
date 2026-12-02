import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon, className }) => <span data-icon={icon} className={className} />,
}));

import EmployeeCell from '../EmployeeCell';

describe('Universal EmployeeCell Component', () => {
  it('correctly creates EmployeeCell element with full row object', () => {
    const row = {
      id: 10,
      employee_details: {
        employee_full_name: 'John Doe',
        employee_id: 'EMP-001',
        employee_department_name: 'Engineering',
        employee_designation_name: 'Lead Developer',
      },
    };

    const element = <EmployeeCell row={row} />;
    expect(element.type).toBe(EmployeeCell);
    expect(element.props.row).toBe(row);
  });

  it('supports explicit employee object prop', () => {
    const emp = {
      employee_full_name: 'Jane Smith',
      employee_id: 'EMP-002',
      employee_department_name: 'HR',
      employee_designation_name: 'Manager',
    };

    const element = <EmployeeCell employee={emp} />;
    expect(element.props.employee).toBe(emp);
  });

  it('supports linkable navigation via basePath and id', () => {
    const element = (
      <EmployeeCell
        name="Alex Turner"
        employeeId="EMP-003"
        department="Finance"
        designation="Analyst"
        basePath="/leave-management/employee-encashment"
        id={55}
      />
    );

    expect(element.props.basePath).toBe('/leave-management/employee-encashment');
    expect(element.props.id).toBe(55);
  });

  it('supports subText override and configuration flags', () => {
    const element = (
      <EmployeeCell
        name="Sarah Connor"
        employeeId="EMP-004"
        subText="Special Assignment"
        showId={false}
        showMeta={true}
        maxWidth="350px"
      />
    );

    expect(element.props.subText).toBe('Special Assignment');
    expect(element.props.showId).toBe(false);
    expect(element.props.maxWidth).toBe('350px');
  });

  it('handles flat attendance payloads where row.employee is an ID string', () => {
    const html = renderToStaticMarkup(
      <EmployeeCell
        row={{
          id: 5,
          employee: 'EMP-900',
          employee_name: 'Tariq Rahman',
          employee_department: 'Operations',
          employee_designation: 'Supervisor',
        }}
      />
    );

    expect(html).toContain('Tariq Rahman');
    expect(html).toContain('(EMP-900)');
    expect(html).toContain('Operations • Supervisor');
  });

  it('renders optional inline StatusBadge and avatar thumbnail when enabled', () => {
    const html = renderToStaticMarkup(
      <EmployeeCell
        name="Farhana Yasmin"
        employeeId="EMP-777"
        status="active"
        showStatus
        showAvatar
        showMeta={false}
      />
    );

    expect(html).toContain('Farhana Yasmin');
    expect(html).toContain('(EMP-777)');
    expect(html).toContain('Active');
    expect(html).toContain('solar:user-broken');
  });

  it('exposes accurate isInteractiveCell check for TableView link guard', () => {
    expect(EmployeeCell.isInteractiveCell({ href: '/employees/10' })).toBe(true);
    expect(EmployeeCell.isInteractiveCell({ basePath: '/employees', row: { id: 10 } })).toBe(true);
    expect(EmployeeCell.isInteractiveCell({ basePath: '/employees', row: {} })).toBe(false);
    expect(EmployeeCell.isInteractiveCell({ row: { id: 10 } })).toBe(false);
  });
});
