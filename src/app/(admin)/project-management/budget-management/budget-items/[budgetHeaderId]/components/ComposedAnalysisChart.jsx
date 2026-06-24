'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const ComposedAnalysisChart = ({
    chartId: chartIdProp,
    title,
    data = [], // [{ label: 'V1', value: 120 }, { label: 'V2', value: 1670 }]
    barColor = '#3b82f6',
    lineColor = '#f97316',
    yAxisTitle = ''
}) => {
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
            toolbar: {
                show: false
            },
            background: '#1a1f2c',
        },
        theme: {
            mode: 'dark'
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
            borderColor: '#334155',
            strokeDashArray: 4
        },
        xaxis: {
            categories: categories,
            labels: {
                style: {
                    colors: '#94a3b8',
                    fontFamily: 'Inter, sans-serif'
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
                    color: '#94a3b8',
                    fontFamily: 'Inter, sans-serif'
                }
            },
            labels: {
                style: {
                    colors: '#94a3b8',
                    fontFamily: 'Inter, sans-serif'
                },
                formatter: (val) => Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
            }
        },
        tooltip: {
            theme: 'dark',
            shared: true,
            intersect: false,
            y: {
                formatter: (val) => Number(val).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
            }
        },
        legend: {
            show: true,
            position: 'bottom',
            labels: {
                colors: '#94a3b8'
            }
        }
    };

    return (
        <div className="p-3 rounded-3" style={{ background: '#1a1f2c', border: '1px solid #2d3748' }}>
            <h6 className="text-white fw-bold mb-3 font-monospace fs-13">{title}</h6>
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
