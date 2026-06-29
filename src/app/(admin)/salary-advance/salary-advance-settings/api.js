import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;
const API_TOKEN = secureTokenManager.getToken('access_token');

export const createSettingAPI = async (company, allow_line_manager_first_signatory, allow_department_head_first_signatory) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/settings/create/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`
        },
        body: JSON.stringify({
            company,
            allow_line_manager_first_signatory,
            allow_department_head_first_signatory
        })
    });
    if (!response.ok) {
        throw new Error('Failed to create salary advance setting');
    }
    return response;
}

export const fetchSettingsAPI = async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/settings/`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`
        }
    });
    if (!response.ok) {
        throw new Error('Failed to fetch salary advance settings');
    }
    return response;
}
