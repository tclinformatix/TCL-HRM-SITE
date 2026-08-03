'use client'

import React from 'react'
import { Card, CardBody, CardHeader, Col, Row, Spinner, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SafeChart from './SafeChart'

const AttendanceStatistics = ({
  summaryData = {},
  loading = false,
  showStats = false,
  statusChoices = [],
  selectedStatus = '',
  onStatusChange,
}) => {
  // Extract info from summaryData supporting both flat and nested schemas
  const stats = summaryData?.summary || summaryData || {}
  
  const date = summaryData?.date || ''
  const weekday = summaryData?.weekday || ''
  const isHoliday = summaryData?.is_holiday || false
  const holidayName = summaryData?.holiday_name || summaryData?.holiday_info?.name || null
  const holidayInfo = summaryData?.holiday_info || null
  
  const totalRecords = stats.total_records ?? 0
  const presentCount = stats.present_count ?? 0
  const lateCount = stats.late_count ?? 0
  const halfDayCount = stats.half_day_count ?? 0
  const onLeaveCount = stats.on_leave_count ?? 0
  const holidayCount = stats.holiday_count ?? 0
  const exchangedLeaveCount = stats.exchanged_leave_count ?? 0
  const absentCount = stats.absent_count ?? 0

  // Maps card identifier to backend status key from statusChoices
  const getStatusKey = (cardType) => {
    if (cardType === 'total') return ''

    const mapping = {
      present: 'present',
      late: 'late',
      halfday: 'half day',
      onleave: 'on leave',
      holiday: 'holiday',
      exchanged: 'exchanged leave',
      absent: 'absent',
    }

    const targetKey = mapping[cardType]

    if (statusChoices && statusChoices.length > 0) {
      const match = statusChoices.find((opt) => {
        const val = opt.value.toLowerCase().replace(/[^a-z0-9]/g, '')
        const target = targetKey.replace(/[^a-z0-9]/g, '')
        return val === target
      })
      if (match) return match.value
    }

    return targetKey
  }

  // Determines if a statistics card matches the current filter status
  const isCardSelected = (cardType) => {
    const key = getStatusKey(cardType)
    if (key === '') {
      return !selectedStatus
    }
    return selectedStatus && selectedStatus.toLowerCase() === key.toLowerCase()
  }

  const hasDepartmentData = Object.keys(stats.department_breakdown || {}).length > 0
  const hasLocationData = Object.keys(stats.location_breakdown || {}).length > 0

  const getStatusDistributionChartConfig = () => {
    const labels = []
    const chartData = []
    const colors = []
    const borderColors = []

    if (presentCount > 0) {
      labels.push('Present')
      chartData.push(presentCount)
      colors.push('rgba(40, 167, 69, 0.8)')
      borderColors.push('#28a745')
    }
    if (lateCount > 0) {
      labels.push('Late')
      chartData.push(lateCount)
      colors.push('rgba(255, 193, 7, 0.8)')
      borderColors.push('#ffc107')
    }
    if (absentCount > 0) {
      labels.push('Absent')
      chartData.push(absentCount)
      colors.push('rgba(220, 53, 69, 0.8)')
      borderColors.push('#dc3545')
    }
    if (halfDayCount > 0) {
      labels.push('Half Day')
      chartData.push(halfDayCount)
      colors.push('rgba(23, 162, 184, 0.8)')
      borderColors.push('#17a2b8')
    }
    if (onLeaveCount > 0) {
      labels.push('On Leave')
      chartData.push(onLeaveCount)
      colors.push('rgba(108, 117, 125, 0.8)')
      borderColors.push('#6c757d')
    }

    // Fallback if all counts are 0
    if (chartData.length === 0) {
      labels.push('No Data')
      chartData.push(1)
      colors.push('rgba(233, 236, 239, 0.8)')
      borderColors.push('#dee2e6')
    }

    return {
      data: {
        labels: labels,
        datasets: [
          {
            data: chartData,
            backgroundColor: colors,
            borderColor: borderColors,
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 10,
              padding: 15,
              usePointStyle: true,
              font: {
                size: 11,
              },
            },
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                const label = context.label || ''
                const value = context.parsed
                const total = context.dataset.data.reduce((a, b) => a + b, 0)
                const percentage = total > 0 ? (value / total) * 100 : 0
                if (label === 'No Data') return 'No attendance records'
                return `${label}: ${value} (${percentage.toFixed(1)}%)`
              },
            },
          },
        },
        cutout: '60%',
        responsive: true,
        maintainAspectRatio: false,
      },
    }
  }

  const getDepartmentChartConfig = () => {
    const breakdownObj = stats.department_breakdown || {}
    const labels = []
    const presentData = []
    const absentData = []
    const totalData = []
    let isDetailed = false

    Object.entries(breakdownObj).forEach(([key, value]) => {
      labels.push(key)
      if (value && typeof value === 'object') {
        isDetailed = true
        const present = Number(value.present || value.present_count || value.present_days || 0)
        const late = Number(value.late || value.late_count || value.late_days || 0)
        const halfDay = Number(value.half_day || value.half_day_count || value.half_days || 0)
        const absent = Number(value.absent || value.absent_count || value.absent_days || 0)
        
        presentData.push(present + late + halfDay)
        absentData.push(absent)
      } else {
        totalData.push(Number(value || 0))
      }
    })

    const datasets = []
    if (isDetailed) {
      datasets.push(
        {
          label: 'Present',
          data: presentData,
          backgroundColor: 'rgba(40, 167, 69, 0.8)',
          borderColor: '#28a745',
          borderWidth: 1.5,
          borderRadius: 4,
        },
        {
          label: 'Absent',
          data: absentData,
          backgroundColor: 'rgba(220, 53, 69, 0.8)',
          borderColor: '#dc3545',
          borderWidth: 1.5,
          borderRadius: 4,
        }
      )
    } else {
      datasets.push({
        label: 'Count',
        data: totalData,
        backgroundColor: 'rgba(0, 132, 255, 0.8)',
        borderColor: '#0084ff',
        borderWidth: 1.5,
        borderRadius: 4,
      })
    }

    return {
      data: {
        labels,
        datasets,
      },
      options: {
        plugins: {
          legend: {
            display: isDetailed,
            position: 'top',
            labels: {
              boxWidth: 10,
              usePointStyle: true,
            }
          },
        },
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: isDetailed,
            grid: { display: false }
          },
          y: {
            stacked: isDetailed,
            beginAtZero: true,
            ticks: {
              precision: 0
            }
          }
        }
      }
    }
  }

  const getLocationChartConfig = () => {
    const breakdownObj = stats.location_breakdown || {}
    const labels = []
    const presentData = []
    const absentData = []
    const totalData = []
    let isDetailed = false

    Object.entries(breakdownObj).forEach(([key, value]) => {
      labels.push(key)
      if (value && typeof value === 'object') {
        isDetailed = true
        const present = Number(value.present || value.present_count || value.present_days || 0)
        const late = Number(value.late || value.late_count || value.late_days || 0)
        const halfDay = Number(value.half_day || value.half_day_count || value.half_days || 0)
        const absent = Number(value.absent || value.absent_count || value.absent_days || 0)
        
        presentData.push(present + late + halfDay)
        absentData.push(absent)
      } else {
        totalData.push(Number(value || 0))
      }
    })

    const datasets = []
    if (isDetailed) {
      datasets.push(
        {
          label: 'Present',
          data: presentData,
          backgroundColor: 'rgba(40, 167, 69, 0.8)',
          borderColor: '#28a745',
          borderWidth: 1.5,
          borderRadius: 4,
        },
        {
          label: 'Absent',
          data: absentData,
          backgroundColor: 'rgba(220, 53, 69, 0.8)',
          borderColor: '#dc3545',
          borderWidth: 1.5,
          borderRadius: 4,
        }
      )
    } else {
      datasets.push({
        label: 'Count',
        data: totalData,
        backgroundColor: 'rgba(23, 162, 184, 0.8)',
        borderColor: '#17a2b8',
        borderWidth: 1.5,
        borderRadius: 4,
      })
    }

    return {
      data: {
        labels,
        datasets,
      },
      options: {
        plugins: {
          legend: {
            display: isDetailed,
            position: 'top',
            labels: {
              boxWidth: 10,
              usePointStyle: true,
            }
          },
        },
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: isDetailed,
            grid: { display: false }
          },
          y: {
            stacked: isDetailed,
            beginAtZero: true,
            ticks: {
              precision: 0
            }
          }
        }
      }
    }
  }

  return (
    <Collapse in={showStats}>
      <div className="mb-4 animate__animated animate__fadeIn">
        {/* Style block for self-contained theme colors, click effects, and active state styles */}
        <style>{`
          .card-stat-records {
              background-color: rgba(93, 109, 126, 0.08) !important;
              border: 1px solid rgba(93, 109, 126, 0.15) !important;
          }
          .card-stat-records .avatar-sm {
              background-color: #5d6d7e !important;
          }
          .card-stat-active-records {
              border: 2px solid #5d6d7e !important;
              box-shadow: 0 0 12px rgba(93, 109, 126, 0.4) !important;
          }

          .card-stat-present {
              background-color: rgba(121, 185, 125, 0.08) !important;
              border: 1px solid rgba(121, 185, 125, 0.15) !important;
          }
          .card-stat-present .avatar-sm {
              background-color: #79b97d !important;
          }
          .card-stat-active-present {
              border: 2px solid #79b97d !important;
              box-shadow: 0 0 12px rgba(121, 185, 125, 0.4) !important;
          }

          .card-stat-late {
              background-color: rgba(222, 151, 63, 0.08) !important;
              border: 1px solid rgba(222, 151, 63, 0.15) !important;
          }
          .card-stat-late .avatar-sm {
              background-color: #de973f !important;
          }
          .card-stat-active-late {
              border: 2px solid #de973f !important;
              box-shadow: 0 0 12px rgba(222, 151, 63, 0.4) !important;
          }

          .card-stat-halfday {
              background-color: rgba(97, 181, 201, 0.08) !important;
              border: 1px solid rgba(97, 181, 201, 0.15) !important;
          }
          .card-stat-halfday .avatar-sm {
              background-color: #61b5c9 !important;
          }
          .card-stat-active-halfday {
              border: 2px solid #61b5c9 !important;
              box-shadow: 0 0 12px rgba(97, 181, 201, 0.4) !important;
          }

          .card-stat-onleave {
              background-color: rgba(166, 166, 166, 0.08) !important;
              border: 1px solid rgba(166, 166, 166, 0.15) !important;
          }
          .card-stat-onleave .avatar-sm {
              background-color: #a6a6a6 !important;
          }
          .card-stat-active-onleave {
              border: 2px solid #a6a6a6 !important;
              box-shadow: 0 0 12px rgba(166, 166, 166, 0.4) !important;
          }

          .card-stat-holiday {
              background-color: rgba(243, 156, 18, 0.08) !important;
              border: 1px solid rgba(243, 156, 18, 0.15) !important;
          }
          .card-stat-holiday .avatar-sm {
              background-color: #f39c12 !important;
          }
          .card-stat-active-holiday {
              border: 2px solid #f39c12 !important;
              box-shadow: 0 0 12px rgba(243, 156, 18, 0.4) !important;
          }

          .card-stat-exchanged {
              background-color: rgba(74, 83, 88, 0.08) !important;
              border: 1px solid rgba(74, 83, 88, 0.15) !important;
          }
          .card-stat-exchanged .avatar-sm {
              background-color: #4a5358 !important;
          }
          .card-stat-active-exchanged {
              border: 2px solid #4a5358 !important;
              box-shadow: 0 0 12px rgba(74, 83, 88, 0.4) !important;
          }

          .card-stat-absent {
              background-color: rgba(214, 111, 106, 0.08) !important;
              border: 1px solid rgba(214, 111, 106, 0.15) !important;
          }
          .card-stat-absent .avatar-sm {
              background-color: #d66f6a !important;
          }
          .card-stat-active-absent {
              border: 2px solid #d66f6a !important;
              box-shadow: 0 0 12px rgba(214, 111, 106, 0.4) !important;
          }

          .stat-card-clickable {
              cursor: pointer;
              transition: all 0.2s ease-in-out;
              user-select: none;
          }
          .stat-card-clickable:hover {
              transform: translateY(-3px);
              box-shadow: 0 6px 15px rgba(0, 0, 0, 0.1) !important;
          }
        `}</style>


        {/* Statistics Grid */}
        <Row className="row-cols-1 row-cols-sm-2 row-cols-md-4 row-cols-xl-8 g-3 mb-3">
          {/* Total Records */}
          <Col>
            <Card
              className={`card-stat-records stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('total') ? 'card-stat-active-records' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('total')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:users-group-rounded-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">{loading ? <Spinner animation="border" size="sm" /> : totalRecords}</h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Total Records</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Present */}
          <Col>
            <Card
              className={`card-stat-present stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('present') ? 'card-stat-active-present' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('present')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:check-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : presentCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Present</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Late */}
          <Col>
            <Card
              className={`card-stat-late stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('late') ? 'card-stat-active-late' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('late')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : lateCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Late</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Half Day */}
          <Col>
            <Card
              className={`card-stat-halfday stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('halfday') ? 'card-stat-active-halfday' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('halfday')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : halfDayCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Half Day</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* On Leave */}
          <Col>
            <Card
              className={`card-stat-onleave stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('onleave') ? 'card-stat-active-onleave' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('onleave')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:calendar-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : onLeaveCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">On Leave</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Holiday */}
          <Col>
            <Card
              className={`card-stat-holiday stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('holiday') ? 'card-stat-active-holiday' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('holiday')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:sun-fog-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : holidayCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Holiday</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Exchanged Leave */}
          <Col>
            <Card
              className={`card-stat-exchanged stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('exchanged') ? 'card-stat-active-exchanged' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('exchanged')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:refresh-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : exchangedLeaveCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Exchanged</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Absent */}
          <Col>
            <Card
              className={`card-stat-absent stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('absent') ? 'card-stat-active-absent' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('absent')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:close-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : absentCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Absent</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>

        {/* Charts Row */}
        <Row className="g-3 mt-2">
          {/* Status Distribution Doughnut Chart */}
          <Col xs={12} md={4}>
            <Card className="shadow-sm border border-light h-100 mb-0">
              <CardHeader className="bg-white border-bottom border-light py-2 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:chart-pie-broken" className="text-primary fs-18" />
                <h6 className="mb-0 fw-semibold text-dark fs-14">Status Distribution</h6>
              </CardHeader>
              <CardBody className="d-flex align-items-center justify-content-center p-3" style={{ minHeight: '320px' }}>
                <SafeChart chartConfig={getStatusDistributionChartConfig()} type="doughnut" height={280} />
              </CardBody>
            </Card>
          </Col>

          {/* Department Breakdown Bar Chart */}
          <Col xs={12} md={hasLocationData ? 4 : 8}>
            <Card className="shadow-sm border border-light h-100 mb-0">
              <CardHeader className="bg-white border-bottom border-light py-2 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-primary fs-18" />
                <h6 className="mb-0 fw-semibold text-dark fs-14">Department Breakdown</h6>
              </CardHeader>
              <CardBody className="p-3 d-flex flex-column justify-content-center" style={{ minHeight: '320px' }}>
                {hasDepartmentData ? (
                  <SafeChart chartConfig={getDepartmentChartConfig()} type="bar" height={280} />
                ) : (
                  <div className="d-flex align-items-center justify-content-center h-100 flex-column text-muted py-5">
                    <IconifyIcon icon="solar:info-circle-broken" className="fs-32 text-muted mb-2" />
                    <span className="fs-13">No department analytics data available</span>
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>

          {/* Location Breakdown Bar Chart */}
          {hasLocationData && (
            <Col xs={12} md={4}>
              <Card className="shadow-sm border border-light h-100 mb-0">
                <CardHeader className="bg-white border-bottom border-light py-2 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:map-point-broken" className="text-primary fs-18" />
                  <h6 className="mb-0 fw-semibold text-dark fs-14">Location Breakdown</h6>
                </CardHeader>
                <CardBody className="p-3" style={{ minHeight: '320px' }}>
                  <SafeChart chartConfig={getLocationChartConfig()} type="bar" height={280} />
                </CardBody>
              </Card>
            </Col>
          )}
        </Row>
      </div>
    </Collapse>
  )
}

export default AttendanceStatistics
