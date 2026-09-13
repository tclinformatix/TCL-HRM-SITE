// services/dashboardApi.js
import BaseURL from "@/components/utils/BaseURL";
const API_BASE_URL = BaseURL;
import { secureTokenManager } from '@/utils/secureTokenManager';

class DashboardApiService {
    constructor() {
        this.baseURL = `${API_BASE_URL}/api/dashboard`;
    }

    // Helper method to get auth headers
    getAuthHeaders() {
        const token = secureTokenManager.getToken('access_token'); // Adjust based on your auth implementation
        return {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
        };
    }

    // Helper method to handle API responses
    async handleResponse(response) {
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Network error' }));
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
        }
        return response.json();
    }

    // HR Dashboard APIs
    async getEmployeesOnLeave(params = {}) {
        const queryParams = new URLSearchParams();

        // Add all possible parameters from your backend API
        Object.keys(params).forEach(key => {
            if (params[key] !== undefined && params[key] !== null) {
                queryParams.append(key, params[key]);
            }
        });

        const url = `${this.baseURL}/hr-dashboard/employees-on-leave/?${queryParams}`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: this.getAuthHeaders(),
            });
            return await this.handleResponse(response);
        } catch (error) {
            console.error('Error fetching employees on leave:', error);
            throw error;
        }
    }

    async getHolidaysList(params = {}) {
        const queryParams = new URLSearchParams();

        Object.keys(params).forEach(key => {
            if (params[key] !== undefined && params[key] !== null) {
                queryParams.append(key, params[key]);
            }
        });

        const url = `${this.baseURL}/hr-dashboard/holidays-list/?${queryParams}`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: this.getAuthHeaders(),
            });
            return await this.handleResponse(response);
        } catch (error) {
            console.error('Error fetching holidays list:', error);
            throw error;
        }
    }

    async getAttendanceAnalytics(params = {}) {
        const queryParams = new URLSearchParams();

        Object.keys(params).forEach(key => {
            if (params[key] !== undefined && params[key] !== null) {
                queryParams.append(key, params[key]);
            }
        });

        const url = `${this.baseURL}/hr-dashboard/attendace-analytics/?${queryParams}`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: this.getAuthHeaders(),
            });
            return await this.handleResponse(response);
        } catch (error) {
            console.error('Error fetching attendance analytics:', error);
            throw error;
        }
    }

    // Employee Dashboard APIs
    async getEmployeeHierarchyTree(params = {}) {
        const queryParams = new URLSearchParams();

        Object.keys(params).forEach(key => {
            if (params[key] !== undefined && params[key] !== null) {
                queryParams.append(key, params[key]);
            }
        });

        const url = `${this.baseURL}/employee-dashboard/employee-hierarchy-tree/?${queryParams}`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: this.getAuthHeaders(),
            });
            return await this.handleResponse(response);
        } catch (error) {
            console.error('Error fetching employee hierarchy tree:', error);
            throw error;
        }
    }
}

const dashboardApiService = new DashboardApiService();
export default dashboardApiService;