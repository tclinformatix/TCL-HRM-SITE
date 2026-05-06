'use client'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import { Col, Row } from 'react-bootstrap'
import AssetReturnrequestFilters from './components/AssetReturnrequestFilters'
import { useCallback, useState } from 'react'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import { assetReturnRequestApi } from './utils/assetReturnRequest'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

function AssetReturnRequestPage() {
  const [disabled, setDisabled] = useState(false)
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [statuses, setStatuses] = useState([])

  const loadUtilsData = useCallback(async (companyId) => {
    if (!companyId) {
      setCategories([])
      setSubcategories([])
      setStatuses([])
      return
    }
    try {
      const data = await assetReturnRequestApi.getUtils(companyId)
      setCategories(data.categories || [])
      setSubcategories(data.subcategories || [])
      setStatuses(data.statuses || [])
    } catch (err) {
      setCategories([])
      setSubcategories([])
      setStatuses([])
      showToast(err.message || 'Failed to load filter options', 'error')
    }
  }, [])
  const {
    companies,
    companyId: company,
    handleCompanyChange,
    loading: companyLoading,
  } = useCompanyFilter(
    async () => {
      const data = await assetReturnRequestApi.getUtils()
      return data?.companies || []
    },
    {
      onCompanySelected: (id) => loadUtilsData(id),
    },
  )

  const companyOptions = useOpt(companies, 'id', 'company_name');
  return (
    <PageAccessGuard featureName="asset-return-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Return Request" title="Asset Return Request" />
        <Row>
          <Col md={12}>
            <AssetReturnrequestFilters companyOptions={companyOptions} company={company} onCompanyChange={handleCompanyChange} disabled={disabled} />
          </Col>

          <Col md={12}>
            <p>Asset Return Request Table Content</p>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AssetReturnRequestPage
