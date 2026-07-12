'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import ReactApexChart from 'react-apexcharts';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Row } from 'react-bootstrap';
import { useState } from 'react';

const EmployeeAttendanceChart = ({ employeeId }) => {
    const [timeRange, setTimeRange] = useState('This Month');

    // Mock attendance data - replace with actual API call
    const attendanceData = {
        present: 22,
        absent: 2,
        late: 3,
        totalDays: 25
    };

    const AttendanceChartOptions = {
        chart: {
            height: 250,
            type: 'donut',
            toolbar: {
                show: false
            }
        },
        plotOptions: {
            donut: {
                size: '80%',
                donut: {
                    size: '60%'
                }
            }
        },
        dataLabels: {
            enabled: true,
            formatter: function (val, opts) {
                return opts.w.config.series[opts.seriesIndex];
            }
        },
        series: [attendanceData.present, attendanceData.absent, attendanceData.late],
        labels: ['Present', 'Absent', 'Late'],
        colors: ['#28a745', '#dc3545', '#ffc107'],
        legend: {
            show: true,
            position: 'bottom',
            horizontalAlign: 'center',
            fontSize: '12px',
            markers: {
                width: 8,
                height: 8
            }
        },
        stroke: {
            width: 0
        },
        responsive: [{
            breakpoint: 480,
            options: {
                chart: {
                    height: 200
                },
                legend: {
                    position: 'bottom'
                }
            }
        }]
    };

    const attendancePercentage = Math.round((attendanceData.present / attendanceData.totalDays) * 100);

    return (
        <Card>
            <CardHeader className="d-flex align-items-center justify-content-between">
                <CardTitle as={'h4'}>Attendance Overview</CardTitle>
                <Dropdown>
                    <DropdownToggle as={'a'} className="btn btn-sm btn-outline-light rounded content-none icons-center" data-bs-toggle="dropdown" aria-expanded="false">
                        {timeRange} <IconifyIcon className="ms-1" width={16} height={16} icon="ri:arrow-down-s-line" />
                    </DropdownToggle>
                    <DropdownMenu className="dropdown-menu-end">
                        <DropdownItem onClick={() => setTimeRange('This Week')}>This Week</DropdownItem>
                        <DropdownItem onClick={() => setTimeRange('This Month')}>This Month</DropdownItem>
                        <DropdownItem onClick={() => setTimeRange('Last 3 Months')}>Last 3 Months</DropdownItem>
                        <DropdownItem onClick={() => setTimeRange('This Year')}>This Year</DropdownItem>
                    </DropdownMenu>
                </Dropdown>
            </CardHeader>
            <CardBody>
                <Row>
                    <Col xs={12}>
                        <ReactApexChart
                            options={AttendanceChartOptions}
                            series={AttendanceChartOptions.series}
                            height={250}
                            type="donut"
                            className="apex-charts"
                        />
                    </Col>
                </Row>

                {/* Attendance Stats */}
                <div className="mt-4">
                    <div className="d-flex justify-content-center mb-3">
                        <div className="text-center">
                            <h3 className="text-success mb-1">{attendancePercentage}%</h3>
                            <p className="text-muted mb-0">Attendance Rate</p>
                        </div>
                    </div>

                    <Row className="g-3">
                        <Col xs={4}>
                            <div className="text-center">
                                <div className="d-flex align-items-center justify-content-center gap-2 mb-1">
                                    <div className="bg-success rounded-circle" style={{
 width: '8px',
height: '8px' 
}}></div>
                                    <h6 className="mb-0">{attendanceData.present}</h6>
                                </div>
                                <p className="text-muted mb-0 fs-12">Present</p>
                            </div>
                        </Col>
                        <Col xs={4}>
                            <div className="text-center">
                                <div className="d-flex align-items-center justify-content-center gap-2 mb-1">
                                    <div className="bg-danger rounded-circle" style={{
 width: '8px',
height: '8px' 
}}></div>
                                    <h6 className="mb-0">{attendanceData.absent}</h6>
                                </div>
                                <p className="text-muted mb-0 fs-12">Absent</p>
                            </div>
                        </Col>
                        <Col xs={4}>
                            <div className="text-center">
                                <div className="d-flex align-items-center justify-content-center gap-2 mb-1">
                                    <div className="bg-warning rounded-circle" style={{
 width: '8px',
height: '8px' 
}}></div>
                                    <h6 className="mb-0">{attendanceData.late}</h6>
                                </div>
                                <p className="text-muted mb-0 fs-12">Late</p>
                            </div>
                        </Col>
                    </Row>
                </div>
            </CardBody>
            <CardFooter className="d-flex align-items-center justify-content-between border-top">
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:calendar-broken" className="text-muted" />
                    <span className="text-muted fs-13">{timeRange}</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-success" />
                    <span className="text-success fs-13 fw-semibold">On Time: 19 days</span>
                </div>
            </CardFooter>
        </Card>
    );
};

export default EmployeeAttendanceChart;