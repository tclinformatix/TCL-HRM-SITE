import downloadBlobResponse from '@/utils/downloadBlob';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

const getAuthHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
    };
};

export const attendanceRecordApi = {
    /**
     * Fetch utility dropdown configurations (companies, static options, locations, departments)
     * @param {Object} params - Query parameters (static, company_id, location, department, location_id, etc.)
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, String(val));
            }
        });

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/utils/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Get attendance record detail by ID
     * @param {number|string} recordId
     */
    getDetail: async (recordId) => {
        if (!recordId) return null;
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/${recordId}/detail/`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * List attendance records with filtering, searching, and pagination
     * @param {number|string} companyId - Selected Company ID (Mandatory)
     * @param {string} date - Selected Date (YYYY-MM-DD) (Mandatory)
     * @param {number} page - Page Number
     * @param {number} pageSize - Page Size
     * @param {string} search - Search query (by employee id, name)
     * @param {Object} filters - Optional filters (location_id, department_id, status_filter)
     */
    list: async ({ companyId, date, page = 1, pageSize = 10, search = '', ...filters } = {}) => {
        if (!companyId || !date) {
            return { paginated_data: { results: [], count: 0, total_pages: 1 }, summary: {} };
        }

        const queryParams = new URLSearchParams({
            company_id: String(companyId),
            date: String(date),
            page: String(page),
            page_size: String(pageSize),
        });

        if (search) {
            queryParams.append('search', search);
        }

        const filterMappings = {
            location: 'location_id',
            department: 'department_id',
            status: 'status',
            status_filter: 'status',
        };

        Object.entries(filters).forEach(([key, val]) => {
            const apiKey = filterMappings[key] || key;
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(apiKey, String(val));
            }
        });

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/list-attendance-records/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Day-level analytics for the records page, plus a short trend.
     *
     * A separate call from `list` on purpose: it takes every filter the list takes
     * EXCEPT `status`, so the KPI cards keep describing the whole day while one of
     * them is filtering the table. Folding this into `list` is what made clicking
     * "Late" zero every other card.
     */
    getAnalytics: async ({ companyId, date, locationId, departmentId, employeeStatus, search, trendDays } = {}) => {
        if (!companyId || !date) return null;

        const queryParams = new URLSearchParams({
            company_id: String(companyId),
            date: String(date),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (employeeStatus) queryParams.append('employee_status', String(employeeStatus));
        if (search) queryParams.append('search', String(search));
        if (trendDays) queryParams.append('trend_days', String(trendDays));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/analytics/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Lock attendance records for a company and date range
     */
    lock: async ({ companyId, startDate, endDate }) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/lock-attendance/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                company_id: companyId,
                start_date: startDate,
                end_date: endDate,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Unlock attendance records for a company and date range
     */
    unlock: async ({ companyId, startDate, endDate }) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/unlock-attendance/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                company_id: companyId,
                start_date: startDate,
                end_date: endDate,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Sync attendance from BioTime for a company and date range
     */
    sync: async ({ companyId, startDate, endDate, locationId = null }) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/sync-biotime/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                company_id: companyId,
                start_date: startDate,
                end_date: endDate,
                location_id: locationId || null,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Fetch employee monthly report
     */
    employeeMonthlyReport: async ({ employeeId, month, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            month: String(month),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-monthly-report/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Fetch employee daily report
     */
    employeeDailyReport: async ({ employeeId, date, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            date: String(date),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-daily-report/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Fetch employee weekly report
     */
    employeeWeeklyReport: async ({ employeeId, date, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            date: String(date),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-weekly-report/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    /**
     * Fetch employee daily PDF blob
     */
    employeeDailyPdf: async ({ employeeId, date, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            date: String(date),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-daily-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `employee_daily_report_${employeeId}_${date}.pdf`);
    },

    /**
     * Fetch employee daily Excel blob
     */
    employeeDailyExcel: async ({ employeeId, date, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            date: String(date),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-daily-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `employee_daily_report_${employeeId}_${date}.xlsx`);
    },

    /**
     * Fetch employee weekly PDF blob
     */
    employeeWeeklyPdf: async ({ employeeId, date, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            date: String(date),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-weekly-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `employee_weekly_report_${employeeId}_${date}.pdf`);
    },

    /**
     * Fetch employee weekly Excel blob
     */
    employeeWeeklyExcel: async ({ employeeId, date, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            date: String(date),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-weekly-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `employee_weekly_report_${employeeId}_${date}.xlsx`);
    },

    /**
     * Fetch employee monthly PDF blob
     */
    employeeMonthlyPdf: async ({ employeeId, date, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            date: String(date),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-monthly-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `employee_monthly_report_${employeeId}_${date}.pdf`);
    },

    /**
     * Fetch employee monthly Excel blob
     */
    employeeMonthlyExcel: async ({ employeeId, date, companyId }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            date: String(date),
            company_id: String(companyId),
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-monthly-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `employee_monthly_report_${employeeId}_${date}.xlsx`);
    },

    /**
     * Fetch employee custom range PDF blob
     */
    employeeCustomRangePdf: async ({ employeeId, startDate, endDate, companyId, locationId, departmentId, status }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            start_date: String(startDate),
            end_date: String(endDate),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-custom-range-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `employee_custom_range_report_${employeeId}_${startDate}_${endDate}.pdf`);
    },

    /**
     * Fetch employee custom range Excel blob
     */
    employeeCustomRangeExcel: async ({ employeeId, startDate, endDate, companyId, locationId, departmentId, status }) => {
        const queryParams = new URLSearchParams({
            employee_id: String(employeeId),
            start_date: String(startDate),
            end_date: String(endDate),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/employee-custom-range-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `employee_custom_range_report_${employeeId}_${startDate}_${endDate}.xlsx`);
    },

    /**
     * Fetch company custom range PDF blob
     */
    companyCustomRangePdf: async ({ startDate, endDate, companyId, locationId, departmentId, status }) => {
        const queryParams = new URLSearchParams({
            start_date: String(startDate),
            end_date: String(endDate),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-custom-range-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_custom_range_report_${startDate}_${endDate}.pdf`);
    },

    /**
     * Fetch company custom range Excel blob
     */
    companyCustomRangeExcel: async ({ startDate, endDate, companyId, locationId, departmentId, status }) => {
        const queryParams = new URLSearchParams({
            start_date: String(startDate),
            end_date: String(endDate),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-custom-range-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_custom_range_report_${startDate}_${endDate}.xlsx`);
    },

    /**
     * Fetch company daily PDF blob
     */
    companyDailyPdf: async ({ date, companyId, locationId, departmentId, status, search }) => {
        const queryParams = new URLSearchParams({
            date: String(date),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));
        if (search) queryParams.append('search', String(search));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-daily-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_daily_report_${date}.pdf`);
    },

    /**
     * Fetch company daily Excel blob
     */
    companyDailyExcel: async ({ date, companyId, locationId, departmentId, status, search }) => {
        const queryParams = new URLSearchParams({
            date: String(date),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));
        if (search) queryParams.append('search', String(search));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-daily-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_daily_report_${date}.xlsx`);
    },

    /**
     * Fetch company monthly PDF blob
     */
    companyMonthlyPdf: async ({ date, companyId, locationId, departmentId, status, search }) => {
        const queryParams = new URLSearchParams({
            date: String(date),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));
        if (search) queryParams.append('search', String(search));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-monthly-calendar-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_monthly_report_${date}.pdf`);
    },

    /**
     * Fetch company monthly Excel blob
     */
    companyMonthlyExcel: async ({ date, companyId, locationId, departmentId, status, search }) => {
        const queryParams = new URLSearchParams({
            date: String(date),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));
        if (search) queryParams.append('search', String(search));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-monthly-summary-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_monthly_report_${date}.xlsx`);
    },

    /**
     * Fetch company monthly summary PDF blob
     */
    companyMonthlySummaryPdf: async ({ date, companyId, locationId, departmentId, status }) => {
        const queryParams = new URLSearchParams({
            date: String(date),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-monthly-summary-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_monthly_summary_report_${date}.pdf`);
    },

    /**
     * Fetch company monthly summary Excel blob
     */
    companyMonthlySummaryExcel: async ({ date, companyId, locationId, departmentId, status }) => {
        const queryParams = new URLSearchParams({
            date: String(date),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-monthly-summary-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_monthly_summary_report_${date}.xlsx`);
    },

    /**
     * Fetch company monthly calendar PDF blob
     */
    companyMonthlyCalendarPdf: async ({ date, companyId, locationId, departmentId, status }) => {
        const queryParams = new URLSearchParams({
            date: String(date),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-monthly-calendar-pdf/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return downloadBlobResponse(response, `company_monthly_calendar_report_${date}.pdf`);
    },

    /**
     * Queue the company monthly calendar Excel report.
     *
     * This one does NOT download. The workbook is rendered by a Celery worker
     * (`generate_company_monthly_excel_report`) because a full month for a whole
     * company is too slow to hold a request open for; the endpoint answers 202 and
     * the finished file arrives as a notification carrying a `download-temp` link.
     * Saving the 202 body handed the user an .xlsx containing `{"detail": ...}`.
     *
     * Returns `{queued, detail}` — there is no file to name here.
     */
    companyMonthlyCalendarExcel: async ({ date, companyId, locationId, departmentId, status }) => {
        const queryParams = new URLSearchParams({
            date: String(date),
            company_id: String(companyId),
        });
        if (locationId) queryParams.append('location_id', String(locationId));
        if (departmentId) queryParams.append('department_id', String(departmentId));
        if (status) queryParams.append('status', String(status));

        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/company-monthly-calendar-excel/?${queryParams.toString()}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        let detail = 'Your report is being generated. You will receive a notification when it is ready.';
        try {
            const body = await response.json();
            detail = body.detail || detail;
        } catch {
            /* no JSON body — keep the default message */
        }

        return { queued: true, detail };
    },

    /**
     * Is attendance ingestion actually running?
     *
     * Answered by the web process from stored state, with no dependency on Celery.
     * That is the point: beat died at 04:15 one morning and nothing reported it,
     * because anything scheduled to notice dies with it.
     */
    getIngestHealth: async () => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/ingest-health/`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    getHistory: async (pk) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/${pk}/history/`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-records/model-history/`;
        const response = await fetch(url, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    },
};
