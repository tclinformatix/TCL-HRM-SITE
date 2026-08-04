export const sanitizeChartValue = (value, defaultValue = 0) => {
  if (value === undefined || value === null || value === '') {
    return defaultValue
  }
  const num = Number(value)
  const sanitized = isNaN(num) ? defaultValue : Math.max(0, num)
  return parseFloat(sanitized.toFixed(2))
}

export const sanitizePercentage = (value, defaultValue = 0) => {
  const num = sanitizeChartValue(value, defaultValue)
  const percentage = Math.min(100, Math.max(0, num))
  return parseFloat(percentage.toFixed(2))
}

export const getAttendanceDistributionChart = (data) => {
  try {
    const summaryData = data && typeof data === 'object' && data.summary ? data.summary : {}

    const presentCount = sanitizeChartValue(summaryData.present_count)
    const lateCount = sanitizeChartValue(summaryData.late_count)
    const absentCount = sanitizeChartValue(summaryData.absent_count)
    const halfDayCount = sanitizeChartValue(summaryData.half_day_count)
    const onLeaveCount = sanitizeChartValue(summaryData.on_leave_count)

    const totalCount = presentCount + lateCount + absentCount + halfDayCount + onLeaveCount
    if (totalCount === 0) {
      return {
        data: {
          labels: ['No Data Available'],
          datasets: [
            {
              data: [1],
              backgroundColor: ['#e9ecef'],
              borderColor: ['#dee2e6'],
              borderWidth: 2,
            },
          ],
        },
        options: {
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: () => 'No attendance data available',
              },
            },
          },
        },
      }
    }

    const chartData = []
    const labels = []
    const colors = []
    const borderColors = []

    if (presentCount > 0) {
      chartData.push(presentCount)
      labels.push('Present')
      colors.push('#28a745')
      borderColors.push('#1e7e34')
    }
    if (lateCount > 0) {
      chartData.push(lateCount)
      labels.push('Late')
      colors.push('#ffc107')
      borderColors.push('#e0a800')
    }
    if (absentCount > 0) {
      chartData.push(absentCount)
      labels.push('Absent')
      colors.push('#dc3545')
      borderColors.push('#c82333')
    }
    if (halfDayCount > 0) {
      chartData.push(halfDayCount)
      labels.push('Half Day')
      colors.push('#17a2b8')
      borderColors.push('#138496')
    }
    if (onLeaveCount > 0) {
      chartData.push(onLeaveCount)
      labels.push('On Leave')
      colors.push('#6c757d')
      borderColors.push('#5a6268')
    }

    return {
      data: {
        labels: labels,
        datasets: [
          {
            data: chartData,
            backgroundColor: colors,
            borderColor: borderColors,
            borderWidth: 3,
            hoverOffset: 8,
            hoverBorderWidth: 4,
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 25,
              usePointStyle: true,
              font: {
                size: 13,
                weight: 'bold',
              },
              generateLabels: function (chart) {
                const data = chart.data
                return data.labels.map((label, i) => {
                  const value = data.datasets[0].data[i]
                  const total = data.datasets[0].data.reduce((a, b) => a + b, 0)
                  const percentage = (value / total) * 100
                  return {
                    text: `${label}: ${value} (${percentage.toFixed(1)}%)`,
                    fillStyle: data.datasets[0].backgroundColor[i],
                    strokeStyle: data.datasets[0].borderColor[i],
                    lineWidth: 2,
                    hidden: false,
                    index: i,
                  }
                })
              },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(0,0,0,0.8)',
            titleColor: '#fff',
            bodyColor: '#fff',
            borderColor: '#fff',
            borderWidth: 1,
            callbacks: {
              label: function (context) {
                const label = context.label || ''
                const value = context.parsed
                const total = context.dataset.data.reduce((a, b) => a + b, 0)
                const percentage = (value / total) * 100
                return `${label}: ${value.toFixed(0)} employee${value !== 1 ? 's' : ''} (${percentage.toFixed(1)}%)`
              },
            },
          },
        },
        cutout: '65%',
        animation: {
          animateScale: true,
          animateRotate: true,
          duration: 1200,
        },
        elements: {
          arc: {
            borderJoinStyle: 'round',
          },
        },
      },
    }
  } catch (error) {
    return {
      data: {
        labels: ['Error'],
        datasets: [
          {
            data: [1],
            backgroundColor: ['#dc3545'],
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
      },
    }
  }
}

export const getProductivityChart = (data) => {
  try {
    const hourlyData = data && typeof data === 'object' && data.hourly_summary ? data.hourly_summary : {}
    const summaryData = data && typeof data === 'object' && data.summary ? data.summary : {}

    const totalHours = sanitizeChartValue(hourlyData.total_hours)
    const averageHours = sanitizeChartValue(hourlyData.average_hours)
    const totalEmployees = sanitizeChartValue(summaryData.total_employees)
    const presentCount = sanitizeChartValue(summaryData.present_count)
    const lateCount = sanitizeChartValue(summaryData.late_count)

    const attendancePercentage = totalEmployees > 0 ? sanitizePercentage(((presentCount + lateCount) / totalEmployees) * 100) : 0
    const productivityPercentage = averageHours > 0 ? sanitizePercentage((averageHours / 8) * 100) : 0

    const presentEmployees = presentCount + lateCount
    const efficiencyPercentage = presentEmployees > 0 ? sanitizePercentage((totalHours / (presentEmployees * 8)) * 100) : 0

    return {
      data: {
        labels: [
          `Attendance Rate (${(presentCount + lateCount).toFixed(0)}/${totalEmployees.toFixed(0)})`,
          `Productivity (${averageHours.toFixed(2)}h avg)`,
          `Efficiency (${totalHours.toFixed(2)}h total)`,
        ],
        datasets: [
          {
            data: [attendancePercentage, productivityPercentage, efficiencyPercentage],
            backgroundColor: [
              'rgba(26, 183, 234, 0.7)',
              'rgba(0, 132, 255, 0.7)',
              'rgba(57, 83, 158, 0.7)',
            ],
            borderColor: ['#1ab7ea', '#0084ff', '#39539E'],
            borderWidth: 2,
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'right',
            labels: {
              padding: 20,
              usePointStyle: true,
              font: { size: 12 },
              generateLabels: function (chart) {
                const data = chart.data
                if (data.labels.length && data.datasets.length) {
                  return data.labels.map((label, i) => {
                    const value = data.datasets[0].data[i]
                    return {
                      text: `${label}: ${value.toFixed(2)}%`,
                      fillStyle: data.datasets[0].backgroundColor[i],
                      strokeStyle: data.datasets[0].borderColor[i],
                      lineWidth: data.datasets[0].borderWidth,
                      hidden: false,
                      index: i,
                    }
                  })
                }
                return []
              },
            },
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                const label = context.label || ''
                const value = context.parsed.r || 0

                let explanation = ''
                if (label.includes('Attendance')) {
                  explanation = `\nEmployees present: ${(presentCount + lateCount).toFixed(0)} out of ${totalEmployees.toFixed(0)}`
                } else if (label.includes('Productivity')) {
                  explanation = `\nAverage: ${averageHours.toFixed(2)}h vs 8.00h standard`
                } else if (label.includes('Efficiency')) {
                  explanation = `\nTotal: ${totalHours.toFixed(2)}h worked by ${presentEmployees.toFixed(0)} employees`
                }

                return `${label}: ${value.toFixed(2)}%${explanation}`
              },
            },
          },
        },
        scales: {
          r: {
            beginAtZero: true,
            max: 100,
            ticks: {
              stepSize: 20,
              callback: function (value) {
                return value.toFixed(2) + '%'
              },
            },
          },
        },
        animation: {
          animateScale: true,
          animateRotate: true,
        },
      },
    }
  } catch (error) {
    return {
      data: {
        labels: ['Attendance', 'Productivity', 'Efficiency'],
        datasets: [
          {
            data: [0, 0, 0],
            backgroundColor: ['#1ab7ea', '#0084ff', '#39539E'],
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
      },
    }
  }
}

export const getEmployeeAttendanceChart = (data) => {
  try {
    if (!data || !data.summary) {
      return {
        data: {
          labels: ['Present', 'Late', 'Absent'],
          datasets: [
            {
              label: 'Days',
              data: [0, 0, 0],
              backgroundColor: ['#28a745', '#ffc107', '#dc3545'],
            },
          ],
        },
        options: {
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        },
      }
    }

    const summary = data.summary
    const presentDays = sanitizeChartValue(summary.present_days)
    const lateDays = sanitizeChartValue(summary.late_days)
    const absentDays = sanitizeChartValue(summary.absent_days)

    return {
      data: {
        labels: ['Present Days', 'Late Days', 'Absent Days'],
        datasets: [
          {
            label: 'Days',
            data: [presentDays, lateDays, absentDays],
            backgroundColor: ['rgba(16, 185, 129, 0.85)', 'rgba(245, 158, 11, 0.85)', 'rgba(239, 68, 68, 0.85)'],
            borderColor: ['#10b981', '#f59e0b', '#ef4444'],
            borderWidth: 1.5,
            borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
            borderSkipped: 'bottom',
            maxBarThickness: 48,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(17, 24, 39, 0.95)',
            titleFont: { size: 12, weight: 'bold', family: 'Inter' },
            bodyFont: { size: 12, family: 'Inter' },
            padding: 10,
            cornerRadius: 6,
            callbacks: {
              label: function (context) {
                const value = context.parsed.y
                return ` ${context.label}: ${value.toFixed(0)} day${value !== 1 ? 's' : ''}`
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: '#94a3b8',
              font: { size: 11, family: 'Inter' },
              callback: function (value) {
                return Number.isInteger(value) ? value.toFixed(0) : ''
              },
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.08)',
              borderDash: [5, 5],
              drawBorder: false,
            },
          },
          x: {
            ticks: {
              color: '#64748b',
              font: { size: 12, weight: '500', family: 'Inter' },
            },
            grid: {
              display: false,
              drawBorder: false,
            },
          },
        },
        animation: {
          duration: 1000,
          easing: 'easeInOutQuart',
        },
      },
    }
  } catch (error) {
    return {
      data: {
        labels: ['Present', 'Late', 'Absent'],
        datasets: [
          {
            label: 'Days',
            data: [0, 0, 0],
            backgroundColor: ['#28a745', '#ffc107', '#dc3545'],
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } },
      },
    }
  }
}

export const getStatusColor = (status) => {
  if (!status) return 'light'
  const colors = {
    present: 'success',
    absent: 'danger',
    late: 'warning',
    'half day': 'info',
    'on leave': 'secondary',
    'exchanged leave': 'primary',
    holiday: 'primary',
    weekend: 'dark',
    no_record: 'light',
  }
  return colors[status.toLowerCase()] || 'light'
}

export const capitalizeStatus = (status) => {
  if (!status) return ''
  return status
    .split(/[_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}
