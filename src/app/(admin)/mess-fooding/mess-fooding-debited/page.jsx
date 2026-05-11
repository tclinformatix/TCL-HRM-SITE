'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'

import { usePagePermissions } from '@/hooks/usePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { messFoodingDebitedApi } from './utils/messFoodingDebitedApi'

// Components
import MessFoodingDebitedFilters from './components/MessFoodingDebitedFilters'
import MessFoodingDebitedSummary from './components/MessFoodingDebitedSummary'

function MessFoodingDebitedPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [payPeriods, setPayPeriods] = useState([])
  const [headers, setHeaders] = useState([])
  const [employees, setEmployees] = useState([])

  const [company, setCompany] = useState('')
  const [payPeriod, setPayPeriod] = useState('')
  const [header, setHeader] = useState('')
  const [employee, setEmployee] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [initLoading, setInitLoading] = useState(true)
  const [searchText, setSearchText] = useState('')
  const [grandTotalCredited, setGrandTotalCredited] = useState(0)
  const [grandTotalDebited, setGrandTotalDebited] = useState(0)
  const [tableLoading, setTableLoading] = useState(false)

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-settings', [
    'view',
    'create',
    'update',
    'delete',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      view: hasPermission('view'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
    }),
    [hasPermission],
  )

  const companyOptions = useOpt(companies, 'id', 'name')
  const payPeriodOptions = useOpt(payPeriods, 'id', 'period_name')
  const headerOptions = useOpt(headers, 'pk', (h) => `${h.mess_fooding_location} - ${h.pay_period_name}`)
  const employeeOptions = useOpt(employees, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)

  const fetchSummary = useCallback(async (compId, filters) => {
    if (!compId || !filters.mess_fooding_header_id) {
      setGrandTotalCredited(0)
      setGrandTotalDebited(0)
      return
    }
    setTableLoading(true)
    try {
      const data = await messFoodingDebitedApi.list(1, 1, {
        company_id: compId,
        ...filters,
      })
      setGrandTotalCredited(data.grand_total_credited || 0)
      setGrandTotalDebited(data.grand_total_debited || 0)
    } catch (err) {
      showToast(err.message || 'Failed to fetch summary data.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadUtils = useCallback(async (compId = null, payPeriodId = null) => {
    try {
      const params = {}
      if (compId) params.company_id = compId
      if (payPeriodId) params.pay_period_id = payPeriodId
      
      const data = await messFoodingDebitedApi.getUtils(params)
      if (!compId) {
        setCompanies(data.companies || [])
      } else {
        if (data.pay_periods) {
          setPayPeriods(data.pay_periods)
        }
        setHeaders(data.mess_fooding_header || [])
        setEmployees(data.employees || [])
      }
      return data
    } catch (err) {
      showToast(err.message || 'Failed to load metadata.', 'danger')
      return {}
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await loadUtils()
        const companyList = data.companies || []
        
        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          const urlPayPeriodId = searchParams.get('pay_period_id') || ''
          setPayPeriod(urlPayPeriodId)
          setHeader(searchParams.get('mess_fooding_header_id') || '')
          setEmployee(searchParams.get('employee_id') || '')
          setStartDate(searchParams.get('start_date') || '')
          setEndDate(searchParams.get('end_date') || '')
          setSearchText(searchParams.get('search') || '')

          await loadUtils(targetCompanyId, urlPayPeriodId)

          if (!urlCompanyId) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('company', targetCompanyId)
            router.replace(`${pathname}?${params.toString()}`)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize page.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const activeFilters = useMemo(() => {
    const filters = {}
    if (payPeriod) filters.pay_period_id = payPeriod
    if (header) filters.mess_fooding_header_id = header
    if (employee) filters.employee_id = employee
    if (startDate) filters.start_date = startDate
    if (endDate) filters.end_date = endDate
    if (searchParams.get('search')) filters.search = searchParams.get('search')
    return filters
  }, [payPeriod, header, employee, startDate, endDate, searchParams])

  useEffect(() => {
    if (!company || !header || initLoading) {
      setGrandTotalCredited(0)
      setGrandTotalDebited(0)
      return
    }
    const debounce = setTimeout(() => {
      fetchSummary(company, activeFilters)
    }, 350)
    return () => clearTimeout(debounce)
  }, [company, header, activeFilters, fetchSummary, initLoading])

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handleCompanyChange = (value) => {
    setCompany(value)
    setPayPeriod('')
    setHeader('')
    setEmployee('')
    setStartDate('')
    setEndDate('')
    patchUrl({ company: value }, ['pay_period_id', 'mess_fooding_header_id', 'employee_id', 'start_date', 'end_date', 'page'])
    loadUtils(value)
  }

  const handlePayPeriodChange = (v) => {
    setPayPeriod(v)
    setHeader('')
    
    const selectedPeriod = payPeriods.find(p => String(p.id) === String(v))
    const sDate = selectedPeriod?.start_date || ''
    const eDate = selectedPeriod?.end_date || ''
    
    setStartDate(sDate)
    setEndDate(eDate)

    patchUrl({
      pay_period_id: v,
      mess_fooding_header_id: '',
      start_date: sDate,
      end_date: eDate,
      page: '1'
    })
    
    loadUtils(company, v)
  }

  const handleHeaderChange = (v) => patchUrl('mess_fooding_header_id', v, setHeader)
  const handleEmployeeChange = (v) => patchUrl('employee_id', v, setEmployee)
  const handleStartDateChange = (v) => patchUrl('start_date', v, setStartDate)
  const handleEndDateChange = (v) => {
    if (startDate && v && v < startDate) {
      showToast('End date cannot be before start date.', 'warning')
      return
    }
    patchUrl('end_date', v, setEndDate)
  }

  const handleResetFilter = () => {
    setPayPeriod('')
    setHeader('')
    setEmployee('')
    setStartDate('')
    setEndDate('')
    setSearchText('')
    patchUrl({}, ['pay_period_id', 'mess_fooding_header_id', 'employee_id', 'start_date', 'end_date', 'search', 'page'])
  }

  const handleCreateRecord = () => {
    // Placeholder for create record action
    showToast('Create Debit modal will be implemented soon.', 'info')
  }

  const searchTextFromUrl = searchParams.get('search') || ''

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Mess Fooding" title="Mess Fooding Debited" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="mess-fooding-settings" requiredAction="view">
      <>
        <PageTitle subName="Mess Fooding" title="Mess Fooding Debited" />

        <div className="alert alert-info">
          <p><strong>Note:</strong> To view the list of Mess fooding Debits, please select a <strong>Pay Period</strong>.</p>
        </div>

        <Row>
          <Col xl={12}>
            <MessFoodingDebitedFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              payPeriodOptions={payPeriodOptions}
              payPeriod={payPeriod}
              onPayPeriodChange={handlePayPeriodChange}
              headerOptions={headerOptions}
              header={header}
              onHeaderChange={handleHeaderChange}
              employeeOptions={employeeOptions}
              employee={employee}
              onEmployeeChange={handleEmployeeChange}
              startDate={startDate}
              onStartDateChange={handleStartDateChange}
              endDate={endDate}
              onEndDateChange={handleEndDateChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(payPeriod || header || employee || startDate || endDate || searchTextFromUrl)}
              canCreate={can.create}
              onCreateRecord={handleCreateRecord}
              employeeOptions={employeeOptions}
            />

            {header && (
              <MessFoodingDebitedSummary 
                credited={grandTotalCredited} 
                debited={grandTotalDebited} 
              />
            )}

            <div className="text-center py-5">
              <p className="text-muted">Table section will be implemented in the next step.</p>
            </div>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default MessFoodingDebitedPage
