import React from 'react';
import { describe, it, expect } from 'vitest';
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
});
