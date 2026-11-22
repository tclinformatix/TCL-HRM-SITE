/** Picker rows: who is already in *another* group carries a pill naming it. */
export const toPickerItems = (employees = [], groupId = null) => employees.map((emp) => ({
    id: String(emp.id),
    name: emp.name || emp.employee_id,
    subtitle: [emp.location, emp.department].filter(Boolean).join(' · '),
    pills: emp.group && String(emp.group.id) !== String(groupId)
        ? [{ text: `In ${emp.group.name}`, title: 'Saving moves them to this group', variant: 'warning' }]
        : [],
}));
