import { z } from 'zod';
import { zRequiredId } from '@/core';

/**
 * Create / edit reporting line schema.
 */
export const hierarchyLineSchema = z
  .object({
    employee: zRequiredId('Employee'),
    manager: z.string().optional().nullable().default(''),
    hierarchy_level: z.coerce
      .number({ invalid_type_error: 'Hierarchy level must be at least 1.' })
      .int('Hierarchy level must be a whole number.')
      .min(1, 'Hierarchy level must be at least 1.'),
    effective_from: z.string().optional().nullable().default(''),
    is_primary: z.boolean().default(false),
    is_active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.manager && data.employee && String(data.manager) === String(data.employee)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['manager'],
        message: 'An employee cannot report to themselves.',
      });
    }
  });

export const buildHierarchyLinePayload = (values) => ({
  employee: values.employee,
  manager: values.manager ? values.manager : null,
  hierarchy_level: Number(values.hierarchy_level),
  is_primary: Boolean(values.is_primary),
  is_active: Boolean(values.is_active),
  effective_from: values.effective_from ? values.effective_from : null,
});

/**
 * Bulk assign manager schema.
 */
export const bulkAssignSchema = z
  .object({
    manager: z.string().optional().nullable().default(''),
    hierarchy_level: z.coerce
      .number({ invalid_type_error: 'Hierarchy level must be at least 1.' })
      .int('Hierarchy level must be a whole number.')
      .min(1, 'Hierarchy level must be at least 1.'),
    is_primary: z.boolean().default(true),
    employees: z
      .array(
        z.object({
          value: z.string(),
          label: z.string(),
        })
      )
      .min(1, 'Pick at least one employee.'),
  })
  .superRefine((data, ctx) => {
    if (
      data.manager &&
      Array.isArray(data.employees) &&
      data.employees.some((row) => String(row.value) === String(data.manager))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employees'],
        message: "The manager cannot also be in the employees list — an employee can't report to themselves.",
      });
    }
  });

export const buildBulkAssignPayload = (values) =>
  (values.employees || []).map((row) => ({
    employee_id: row.value,
    manager_id: values.manager ? values.manager : null,
    hierarchy_level: Number(values.hierarchy_level),
    is_primary: Boolean(values.is_primary),
  }));

/**
 * Reassign direct reports schema.
 */
export const reassignManagerSchema = z
  .object({
    from_manager: zRequiredId('Current manager'),
    leave_unassigned: z.boolean().default(false),
    to_manager: z.string().optional().nullable().default(''),
  })
  .superRefine((data, ctx) => {
    if (!data.leave_unassigned && !data.to_manager) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to_manager'],
        message: 'Pick the new manager, or choose to leave reports unassigned.',
      });
    }
    if (
      !data.leave_unassigned &&
      data.from_manager &&
      data.to_manager &&
      String(data.from_manager) === String(data.to_manager)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to_manager'],
        message: 'New manager must be someone else.',
      });
    }
  });

export const buildReassignManagerPayload = (values) => ({
  from_manager_id: values.from_manager,
  to_manager_id: values.leave_unassigned ? null : values.to_manager,
});
