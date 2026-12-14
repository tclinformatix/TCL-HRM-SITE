import { formatNumber, shiftDate, todayDhaka } from '@/core';

export const CHART_FONT_FAMILY = 'Outfit, Inter, sans-serif';

export const defaultAnalyticsDateRange = () => {
  const dateTo = todayDhaka();
  const dateFrom = shiftDate(dateTo, -365);
  return { dateFrom, dateTo };
};

export const formatAnalyticsAmount = (value) =>
  formatNumber(Number(value || 0), { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export const formatCompactNumber = (value) =>
  new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(Number(value || 0));

export const getAnalyticsThemeTokens = (isDark) => ({
  cardBg: isDark ? '#111827' : '#ffffff',
  textColor: isDark ? '#f3f4f6' : '#111827',
  labelColor: isDark ? '#9ca3af' : '#4b5563',
  gridColor: isDark ? '#374151' : '#f3f4f6',
  borderColor: isDark ? '#1f2937' : '#e5e7eb',
});

export const getAgingBucketMeta = (isDark) => ({
  '0-30': {
    label: '0 - 30 Days',
    color: '#10b981',
    icon: 'solar:calendar-date-broken',
    bgClass: 'kpi-gradient-2',
    badgeBg: 'success',
    iconBg: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.08)',
    iconColor: '#10b981',
  },
  '31-60': {
    label: '31 - 60 Days',
    color: '#3b82f6',
    icon: 'solar:clock-circle-broken',
    bgClass: 'kpi-gradient-3-success',
    badgeBg: 'primary',
    iconBg: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.08)',
    iconColor: '#3b82f6',
  },
  '61-90': {
    label: '61 - 90 Days',
    color: '#f59e0b',
    icon: 'solar:alarm-broken',
    bgClass: 'kpi-gradient-warning',
    badgeBg: 'warning',
    iconBg: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.08)',
    iconColor: '#f59e0b',
  },
  '90+': {
    label: '90+ Days',
    color: '#ef4444',
    icon: 'solar:danger-circle-broken',
    bgClass: 'kpi-gradient-3-danger',
    badgeBg: 'danger',
    iconBg: isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.08)',
    iconColor: '#ef4444',
  },
});

export const buildValuationStatusDonutConfig = (valuationData, isDark) => {
  if (!valuationData?.by_status?.length) return null;
  const { cardBg, textColor, labelColor } = getAnalyticsThemeTokens(isDark);
  const series = valuationData.by_status.map((s) => Number(s.value));
  const labels = valuationData.by_status.map((s) => s.stock_status);

  const colorsMap = {
    AVAILABLE: '#10b981',
    QUARANTINE: '#f59e0b',
    REJECTED: '#ef4444',
  };
  const colors = labels.map((label) => colorsMap[label] || '#6366f1');

  return {
    series,
    options: {
      chart: {
        type: 'donut',
        fontFamily: CHART_FONT_FAMILY,
        background: 'transparent',
      },
      labels,
      colors,
      theme: { mode: isDark ? 'dark' : 'light' },
      stroke: { show: true, width: 3, colors: [cardBg] },
      legend: {
        position: 'right',
        labels: { colors: labelColor, useSeriesColors: false },
        fontFamily: CHART_FONT_FAMILY,
        fontSize: '13px',
        markers: { radius: 12 },
      },
      dataLabels: {
        enabled: true,
        style: { fontFamily: CHART_FONT_FAMILY, fontWeight: 'bold' },
        dropShadow: { enabled: false },
      },
      tooltip: {
        y: { formatter: (val) => `${formatAnalyticsAmount(val)}` },
      },
      plotOptions: {
        pie: {
          donut: {
            size: '72%',
            labels: {
              show: true,
              value: {
                show: true,
                fontSize: '18px',
                fontFamily: CHART_FONT_FAMILY,
                fontWeight: 'bold',
                color: textColor,
                formatter: (val) => formatAnalyticsAmount(val),
              },
              total: {
                show: true,
                label: 'Total Value',
                color: labelColor,
                fontFamily: CHART_FONT_FAMILY,
                fontSize: '12px',
                fontWeight: 600,
                formatter: () => formatAnalyticsAmount(valuationData.total_value),
              },
            },
          },
        },
      },
    },
  };
};

export const buildValuationCategoryBarConfig = (valuationData, isDark) => {
  if (!valuationData?.by_category?.length) return null;
  const { labelColor, gridColor } = getAnalyticsThemeTokens(isDark);
  const categories = valuationData.by_category.map((c) => c.category || 'Uncategorized');
  const values = valuationData.by_category.map((c) => Number(c.value));

  return {
    series: [{ name: 'Valuation', data: values }],
    options: {
      chart: {
        type: 'bar',
        fontFamily: CHART_FONT_FAMILY,
        toolbar: { show: false },
        background: 'transparent',
      },
      plotOptions: {
        bar: {
          horizontal: true,
          barHeight: '50%',
          borderRadius: 6,
          dataLabels: { position: 'bottom' },
        },
      },
      dataLabels: {
        enabled: true,
        formatter: (val) => formatCompactNumber(val),
        textAnchor: 'start',
        style: {
          colors: ['#ffffff'],
          fontSize: '11px',
          fontFamily: CHART_FONT_FAMILY,
          fontWeight: 600,
        },
        offsetX: 10,
      },
      theme: { mode: isDark ? 'dark' : 'light' },
      colors: ['#8b5cf6'],
      xaxis: {
        categories,
        labels: {
          style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
          formatter: (val) => formatCompactNumber(val),
        },
      },
      // `axisBorder` is spelled out because ApexCharts reads
      // `yaxis[0].axisBorder.width.toString()` unconditionally for horizontal bars.
      yaxis: {
        axisBorder: { show: false, color: '#e0e0e0', width: 1, offsetX: 0, offsetY: 0 },
        labels: {
          style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY, fontWeight: 500 },
        },
      },
      grid: { borderColor: gridColor, strokeDashArray: 5 },
      tooltip: {
        y: { formatter: (val) => formatAnalyticsAmount(val) },
      },
    },
  };
};

export const buildAgingColumnConfig = (agingData, isDark) => {
  if (!agingData?.buckets) return null;
  const { textColor, labelColor, gridColor } = getAnalyticsThemeTokens(isDark);
  const buckets = agingData.buckets;
  const seriesData = [
    Number(buckets['0-30'] || 0),
    Number(buckets['31-60'] || 0),
    Number(buckets['61-90'] || 0),
    Number(buckets['90+'] || 0),
  ];

  return {
    series: [{ name: 'Aging Value', data: seriesData }],
    options: {
      chart: {
        type: 'bar',
        fontFamily: CHART_FONT_FAMILY,
        toolbar: { show: false },
        background: 'transparent',
      },
      plotOptions: {
        bar: {
          columnWidth: '42%',
          borderRadius: 6,
          distributed: true,
          dataLabels: { position: 'top' },
        },
      },
      theme: { mode: isDark ? 'dark' : 'light' },
      colors: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444'],
      dataLabels: {
        enabled: true,
        formatter: (val) => formatCompactNumber(val),
        offsetY: -20,
        style: { fontSize: '11px', fontFamily: CHART_FONT_FAMILY, colors: [textColor] },
      },
      xaxis: {
        categories: ['0-30 Days', '31-60 Days', '61-90 Days', '90+ Days'],
        labels: {
          style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY, fontWeight: 500 },
        },
      },
      yaxis: {
        labels: {
          style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY },
          formatter: (val) => formatCompactNumber(val),
        },
      },
      grid: { borderColor: gridColor, strokeDashArray: 5 },
      legend: { show: false },
      tooltip: {
        y: { formatter: (val) => formatAnalyticsAmount(val) },
      },
    },
  };
};

export const buildAbcParetoConfig = (abcData, isDark) => {
  if (!abcData?.items?.length) return null;
  const { labelColor, gridColor } = getAnalyticsThemeTokens(isDark);
  const topItems = abcData.items.slice(0, 10);
  const categories = topItems.map((item) => item.item_sku || item.item_name);
  const values = topItems.map((item) => Number(item.consumption_value));
  const lineData = topItems.map((item) => Number(item.cumulative_pct));

  return {
    series: [
      { name: 'Consumption Value', type: 'column', data: values },
      { name: 'Cumulative %', type: 'line', data: lineData },
    ],
    options: {
      chart: {
        height: 300,
        type: 'line',
        fontFamily: CHART_FONT_FAMILY,
        toolbar: { show: false },
        background: 'transparent',
      },
      stroke: { width: [0, 4], curve: 'smooth' },
      theme: { mode: isDark ? 'dark' : 'light' },
      colors: ['#4f46e5', '#ec4899'],
      plotOptions: {
        bar: { columnWidth: '38%', borderRadius: 6 },
      },
      xaxis: {
        categories,
        labels: { style: { colors: labelColor, fontFamily: CHART_FONT_FAMILY } },
      },
      yaxis: [
        {
          title: {
            text: 'Consumption Value',
            style: { color: labelColor, fontFamily: CHART_FONT_FAMILY, fontWeight: 600 },
          },
          labels: {
            style: { colors: labelColor },
            formatter: (val) => formatCompactNumber(val),
          },
        },
        {
          opposite: true,
          title: {
            text: 'Cumulative Percent (%)',
            style: { color: labelColor, fontFamily: CHART_FONT_FAMILY, fontWeight: 600 },
          },
          min: 0,
          max: 100,
          labels: {
            style: { colors: labelColor },
            formatter: (val) => `${val}%`,
          },
        },
      ],
      grid: { borderColor: gridColor, strokeDashArray: 5 },
      tooltip: {
        shared: true,
        intersect: false,
        y: {
          formatter: (val, opts) =>
            opts.seriesIndex === 0 ? formatAnalyticsAmount(val) : `${val}%`,
        },
      },
    },
  };
};
