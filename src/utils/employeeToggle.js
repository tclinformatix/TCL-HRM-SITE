/**
 * Toggle employee ID in a list of selected employee IDs
 * @param {string|number} employeeId - The employee ID to toggle
 * @param {Array<string|number>} currentIds - Current array of selected employee IDs
 * @returns {Array<string>} Updated array of employee IDs
 */
export const toggleEmployeeId = (employeeId, currentIds = []) => {
  const empIdStr = String(employeeId)
  const normalized = Array.isArray(currentIds) ? currentIds.map(String) : []
  return normalized.includes(empIdStr) ? normalized.filter((id) => id !== empIdStr) : [...normalized, empIdStr]
}
