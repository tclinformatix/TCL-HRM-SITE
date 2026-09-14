// src/config/features.js
import { MENU_ITEMS } from '@/assets/data/menu-items';

/**
 * Dynamically extract all feature keys from MENU_ITEMS at runtime.
 * Generates UPPER_SNAKE_CASE (e.g. FEATURE_NAMES.EMPLOYEE, FEATURE_NAMES.SALARY_STRUCTURES)
 * and camelCase (e.g. FEATURE_NAMES.employee, FEATURE_NAMES.salaryStructures) keys.
 *
 * Single Source of Truth: All keys originate strictly from MENU_ITEMS.
 */
const buildFeaturesMap = (items) => {
  const result = {};

  const walk = (list) => {
    if (!Array.isArray(list)) return;
    list.forEach((item) => {
      if (item.key && !item.isTitle) {
        // CONSTANT_CASE (e.g. FEATURE_NAMES.EMPLOYEE_LIST)
        const upperKey = item.key.toUpperCase().replace(/[^A-Z0-9]/g, '_');
        if (!result[upperKey]) {
          result[upperKey] = item.key;
        }

        // camelCase (e.g. FEATURE_NAMES.employeeList)
        const camelKey = item.key.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase());
        if (!result[camelKey]) {
          result[camelKey] = item.key;
        }

        // Direct key (e.g. FEATURE_NAMES['employee-list'])
        if (!result[item.key]) {
          result[item.key] = item.key;
        }
      }
      if (item.children) {
        walk(item.children);
      }
    });
  };

  walk(items);
  return Object.freeze(result);
};

export const FEATURE_NAMES = buildFeaturesMap(MENU_ITEMS);
export const FEATURES = FEATURE_NAMES;

export default FEATURE_NAMES;

