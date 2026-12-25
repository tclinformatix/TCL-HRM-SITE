import { createEmployeeComponentSchemas } from '../../_shared/employeeComponentSchema';

const {
  createSchema: createEmployeeDeductionSchema,
  editSchema: editEmployeeDeductionSchema,
  buildPayload: buildEmployeeDeductionPayload,
} = createEmployeeComponentSchemas({
  typeField: 'deduction_type',
  typeLabel: 'Deduction type',
  amountLabel: 'Amount',
});

export {
  createEmployeeDeductionSchema,
  editEmployeeDeductionSchema,
  buildEmployeeDeductionPayload,
};

export default createEmployeeDeductionSchema;
