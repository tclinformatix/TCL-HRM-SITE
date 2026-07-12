'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const CHART_EXPORT_FONT_FAMILY = 'Arial, Helvetica, sans-serif';

const useThemeMode = () => {
    const [theme, setTheme] = React.useState('light');

    React.useEffect(() => {
        if (typeof window === 'undefined') return;

        const getTheme = () => document.documentElement.getAttribute('data-bs-theme') || 'light';
        setTheme(getTheme());

        const observer = new MutationObserver(() => {
            setTheme(getTheme());
        });

        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-bs-theme']
        });

        return () => observer.disconnect();
    }, []);

    return theme;
};

const ComposedAnalysisChart = ({
    chartId: chartIdProp,
    title,
    data = [], // [{ label: 'V1', value: 120 }, { label: 'V2', value: 1670 }]
    barColor = '#3b82f6',
    lineColor = '#f97316',
    yAxisTitle = ''
}) => {
    const theme = useThemeMode();
    const isDark = theme === 'dark';

    const bgColor = isDark ? '#1a1f2c' : '#ffffff';
    const borderColor = isDark ? '#2d3748' : '#e2e8f0';
    const textColor = isDark ? '#ffffff' : '#1e293b';
    const labelColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? '#334155' : '#f1f5f9';

    // Generate stable unique chartId if not provided
    const chartId = React.useMemo(() => {
        return chartIdProp || `chart-${Math.random().toString(36).substr(2, 9)}`;
    }, [chartIdProp]);

    const categories = data.map(item => item.label);
    const values = data.map(item => item.value);

    const series = [
        {
            name: 'Value (Bar)',
            type: 'column',
            data: values
        },
        {
            name: 'Value (Line)',
            type: 'line',
            data: values
        }
    ];

    const options = {
        chart: {
            id: chartId,
            height: 350,
            type: 'line',
            fontFamily: CHART_EXPORT_FONT_FAMILY,
            toolbar: {
                show: false
            },
            background: bgColor,
        },
        theme: {
            mode: isDark ? 'dark' : 'light'
        },
        stroke: {
            width: [0, 3],
            curve: 'smooth'
        },
        colors: [barColor, lineColor],
        plotOptions: {
            bar: {
                columnWidth: '25%',
                borderRadius: 4
            }
        },
        markers: {
            size: 5,
            colors: ['#ffffff'],
            strokeColors: lineColor,
            strokeWidth: 3,
            hover: {
                size: 7
            }
        },
        grid: {
            borderColor: gridColor,
            strokeDashArray: 4
        },
        xaxis: {
            categories: categories,
            labels: {
                style: {
                    colors: labelColor,
                    fontFamily: CHART_EXPORT_FONT_FAMILY
                }
            },
            axisBorder: {
                show: false
            },
            axisTicks: {
                show: false
            }
        },
        yaxis: {
            title: {
                text: yAxisTitle,
                style: {
                    color: labelColor,
                    fontFamily: CHART_EXPORT_FONT_FAMILY
                }
            },
            labels: {
                style: {
                    colors: labelColor,
                    fontFamily: CHART_EXPORT_FONT_FAMILY
                },
                formatter: (val) => Number(val).toLocaleString(undefined, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})
            }
        },
        tooltip: {
            theme: isDark ? 'dark' : 'light',
            shared: true,
            intersect: false,
            y: {
                formatter: (val) => Number(val).toLocaleString(undefined, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})
            }
        },
        legend: {
            show: true,
            position: 'bottom',
            fontFamily: CHART_EXPORT_FONT_FAMILY,
            labels: {
                colors: labelColor
            }
        }
    };

    return (
        <div className="budget-analysis-chart p-3 rounded-3" style={{
 background: bgColor,
border: `1px solid ${borderColor}` 
}}>
            <style>{`
                .budget-analysis-chart .apexcharts-text,
                .budget-analysis-chart .apexcharts-title-text,
                .budget-analysis-chart .apexcharts-subtitle-text,
                .budget-analysis-chart .apexcharts-legend-text,
                .budget-analysis-chart .apexcharts-yaxis-title-text {
                    font-family: ${CHART_EXPORT_FONT_FAMILY} !important;
                }
            `}</style>
            <h6 className="fw-bold mb-3 font-monospace fs-13" style={{ color: textColor }}>{title}</h6>
            <ReactApexChart
                options={options}
                series={series}
                type="line"
                height={320}
            />
        </div>
    );
};

export default ComposedAnalysisChart;
