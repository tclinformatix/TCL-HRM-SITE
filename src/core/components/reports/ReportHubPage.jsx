'use client';

import React, { useMemo } from 'react';
import ReportHub from '@/components/reports/ReportHub';
import { createReportApi } from '@/utils/reportApi';
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL';

/**
 * ReportHubPage — Universal declarative container for Archetype C (Report Hub Modules).
 *
 * Automatically wires a declarative report module configuration (from `defineReportConfig`)
 * into the section-spec report engine (`ReportHub`).
 *
 * @param {object} props
 * @param {object} props.config - Master report module descriptor from `defineReportConfig`
 * @param {object} [props.reportApi] - Optional explicit report API client instance
 * @param {string} [props.title] - Optional override for report title
 * @param {string} [props.subName] - Optional override for report subtitle/category
 * @param {string} [props.guideId] - Optional override for guidance guide ID
 * @param {string} [props.catalogueBlurb] - Optional override for catalogue blurb
 * @param {string} [props.companyNameKey] - Optional override ('name' vs 'company_name')
 * @param {Array} [props.dependentFilterKeys] - Dependent filter keys re-triggering option sources
 * @param {object} [props.interactiveGroup] - Optional custom interactive explorer group
 * @param {Function} [props.reportFilter] - Optional filter predicate for catalogue reports
 */
export default function ReportHubPage({
  config,
  reportApi: explicitReportApi,
  title,
  subName,
  guideId,
  catalogueBlurb,
  companyNameKey,
  dependentFilterKeys,
  interactiveGroup,
  reportFilter,
  ...restProps
}) {
  if (!config) {
    throw new Error('[ReportHubPage] A valid `config` object created via `defineReportConfig` is required.');
  }

  const resolvedApi = useMemo(() => {
    if (explicitReportApi) return explicitReportApi;
    if (config.reportApi) return config.reportApi;
    if (config.apiBasePath) {
      const baseUrl = config.baseUrl || (config.isHrm ? BaseURL : ERP_BASE_URL);
      return createReportApi(config.apiBasePath, { baseUrl });
    }
    throw new Error(
      `[ReportHubPage] Missing reportApi for feature "${config.featureKey || config.featureName}". Either supply \`reportApi\` prop or specify \`apiBasePath\` in module config.`
    );
  }, [config, explicitReportApi]);

  const resolvedFeatureName = config.featureKey || config.featureName;
  const resolvedGuideId = guideId || config.guideId || resolvedFeatureName;
  const resolvedTitle = title || config.title;
  const resolvedSubName = subName || config.subName;
  const resolvedCatalogueBlurb = catalogueBlurb || config.catalogueBlurb;
  const resolvedCompanyNameKey =
    companyNameKey || config.companyNameKey || (config.isHrm ? 'name' : 'company_name');
  const resolvedDependentKeys = dependentFilterKeys || config.dependentFilterKeys || [];
  const resolvedInteractiveGroup = interactiveGroup || config.interactiveGroup || null;
  const resolvedReportFilter = reportFilter || config.reportFilter || null;

  return (
    <ReportHub
      reportApi={resolvedApi}
      featureName={resolvedFeatureName}
      guideId={resolvedGuideId}
      title={resolvedTitle}
      subName={resolvedSubName}
      catalogueBlurb={resolvedCatalogueBlurb}
      companyNameKey={resolvedCompanyNameKey}
      dependentFilterKeys={resolvedDependentKeys}
      interactiveGroup={resolvedInteractiveGroup}
      reportFilter={resolvedReportFilter}
      {...restProps}
    />
  );
}
