import { createEmployeeComponentSchemas } from '../../_shared/employeeComponentSchema';

const {
  createSchema: createEmployeeBenefitSchema,
  editSchema: editEmployeeBenefitSchema,
  buildPayload: buildEmployeeBenefitPayload,
} = createEmployeeComponentSchemas({
  typeField: 'allowance_type',
  typeLabel: 'Benefit / Allowance type',
  amountLabel: 'Amount',
});

export {
  createEmployeeBenefitSchema,
  editEmployeeBenefitSchema,
  buildEmployeeBenefitPayload,
};

export default createEmployeeBenefitSchema;
