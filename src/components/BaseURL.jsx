const BaseURL = process.env.NEXT_PUBLIC_BACKEND_API_URL || process.env.BACKEND_API_URL || 'http://127.0.0.1:8000';

export default BaseURL;

export const ERP_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_ERP_API_URL || process.env.BACKEND_ERP_API_URL || 'http://127.0.0.1:4000'; 