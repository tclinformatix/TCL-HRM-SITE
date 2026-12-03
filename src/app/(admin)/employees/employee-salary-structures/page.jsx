'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';

import { EMPLOYEE_SALARY_STRUCTURES_CONFIG } from './config/module.config';
import { employeeSalaryStructureApi } from './utils/employeeSalaryStructureApi';
import { useEmployeeSalaryStructureTableConfig } from './hooks/useEmployeeSalaryStructureTableConfig';
import CreateEmployeeSalaryStructureModal from './modals/CreateEmployeeSalaryStructureModal';

/**
 * Employee Salary Structures Management List Page
 */
export default function EmployeeSalaryStructuresPage() {
  const crud = useCrudList(EMPLOYEE_SALARY_STRUCTURES_CONFIG, employeeSalaryStructureApi);
  const { columns } = useEmployeeSalaryStructureTableConfig();

  return (
    <CrudListPage
      config={EMPLOYEE_SALARY_STRUCTURES_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Salary Structure Assignments"
      titleIcon="solar:wallet-money-broken"
      emptyText="No employee salary structure assignments found."
      CreateModal={CreateEmployeeSalaryStructureModal}
      createModalProps={{ defaultCompany: crud.company, companies: crud.companies }}
    />
  );
}
