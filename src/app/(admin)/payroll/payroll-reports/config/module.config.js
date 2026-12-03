import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const PAYROLL_REPORTS_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_REPORTS, {
  modelName: 'Payroll Report',
  title: 'Payroll Reports',
  subName: 'Payroll Management',
  companyNameKey: 'name',
  apiBasePath: '/api/service_payroll/payroll/reports',
  basePath: '/payroll/payroll-reports',
  hasDetailsPage: false,
  requireCompany: true,
  guideId: 'payroll-reports',
  catalogueBlurb:
    'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Deduction columns appear in the order payroll applies them, so a report reconciles against the record sheet it came from.',
});

export default PAYROLL_REPORTS_CONFIG;
