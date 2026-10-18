'use client';

import React from 'react';
import { CrudSubTable } from '@/core';

/**
 * SalaryStructureAssignedEmployeesCard
 *
 * Lightweight wrapper around core CrudSubTable for backwards compatibility.
 */
export default function SalaryStructureAssignedEmployeesCard(props) {
  return <CrudSubTable {...props} />;
}
