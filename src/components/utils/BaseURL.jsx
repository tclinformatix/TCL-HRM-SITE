const BaseURL = process.env.NEXT_PUBLIC_BACKEND_API_URL || process.env.BACKEND_API_URL || 'http://192.168.11.93:8000';

export default BaseURL;

export const ERP_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_ERP_API_URL || process.env.BACKEND_ERP_API_URL || 'http://192.168.11.93:4000'; 

// Nexora AI is a separate microservice, deployed and scaled on its own.
// It authenticates with the same HRM token as everything else here.
export const NEXORA_AI_BASE_URL =
  process.env.NEXT_PUBLIC_NEXORA_AI_API_URL || 'http://127.0.0.1:8100';
