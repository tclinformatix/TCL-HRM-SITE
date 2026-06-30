// src/app/(admin)/asset-management/all-asset-return-requests/utils/assetReturnRequestApi.js

import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const BaseURL = ERP_BASE_URL;

const getAuthHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

export const assetReturnRequestApi = {
    // Utility Data
    async getUtils(params) {
        try {
            const cleanParams = {};
            if (params) {
                Object.entries(params).forEach(([key, value]) => {
                    if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
                        cleanParams[key] = String(value);
                    }
                });
            }
            const queryParams = new URLSearchParams(cleanParams).toString();
            const response = await fetch(`${BaseURL}/api/asset-management/utils/asset-return-request/utils/?${queryParams}`, {
                headers: getAuthHeaders(),
            });
            if (response.ok) return await response.json();
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to fetch utility data');
        } catch (error) {
            throw error;
        }
    },

    // All Requests (Admin/Company-wide)
    async getAllRequests(params) {
        try {
            const queryParams = new URLSearchParams(params).toString();
            const response = await fetch(`${BaseURL}/api/asset-management/asset-return-request/list/?${queryParams}`, {
                headers: getAuthHeaders(),
            });
            if (response.ok) return await response.json();
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to fetch all requests');
        } catch (error) {
            throw error;
        }
    },

    // Detailed Request Data (ById)
    async getById(pk) {
        try {
            const response = await fetch(`${BaseURL}/api/asset-management/asset-return-request/${pk}/details/`, {
                headers: getAuthHeaders(),
            });
            if (response.ok) return await response.json();
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to fetch request details');
        } catch (error) {
            throw error;
        }
    },

    async getRequestHistory(pk) {
        try {
            const response = await fetch(`${BaseURL}/api/asset-management/asset-return-request/${pk}/get-asset-return-request-history/`, {
                headers: getAuthHeaders(),
            });
            if (response.ok) return await response.json();
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to fetch history');
        } catch (error) {
            throw error;
        }
    },

    async getRequestModelHistory() {
        try {
            const response = await fetch(`${BaseURL}/api/asset-management/asset-return-request/get-asset-return-request-model-history/`, {
                headers: getAuthHeaders(),
            });
            if (response.ok) return await response.json();
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to fetch model history');
        } catch (error) {
            throw error;
        }
    },
};

export default assetReturnRequestApi;
