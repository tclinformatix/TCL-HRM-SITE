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

// `getAttendanceDistributionChart` and `getProductivityChart` lived here for the
// Company Report modal, which was unreachable - nothing on the page ever opened it -
// and computed its figures in the browser from one page of table rows using
// pre-migration status strings ('on leave', 'half day'), so those counters were
// permanently zero. The modal and both builders are gone; company reporting goes
// through the Export Reports flow, which is computed on the server.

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
    'exchanged leave': 'dark',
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
