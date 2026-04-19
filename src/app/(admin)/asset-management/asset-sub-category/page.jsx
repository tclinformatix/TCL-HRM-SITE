import { use } from 'react'
import { set } from 'react-hook-form'

function AssetSubCategoryPage() {
  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-sub-category', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(() => {
    return {
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }
  }, [hasPermission])

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [categories, setCategories] = useState([])
  const [tableLoading, setTableLoading] = useState(false)

  const companyName = useMemo(() => companies.find((c) => c.id === company), [companies, company])

  useEffect(() => {
    document.title = companyName ? `Asset Sub Categories - ${companyName} - NEXORA` : 'Asset Sub Categories - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  const loadCategories = useCallback(
    async (companyId) => {
      if (!companyId) {
        setCategories([])
        return
      }
      try {
        const data = await assetSubCategoryApi.getCategories(companyId)
        setCategories(data.results || [])
      } catch (error) {
        setCategories([])
        showAlert(error.message || 'Failed to load categories. Please try again.', 'error')
      }
    },
    [showAlert],
  )

  const fetchSubcategories = useCallback(async (companyId, page, size, search) => {
    if (!companyId) return
    setTableLoading(true)
  }, [])

  useEffect(() => {
    ;async () => {
      try {
        const data = await assetSubCategoryApi.getUtils(null)
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const firstCompanyId = companyList[0].id
          setCompany(firstCompanyId)
          await Promise.all(loadCategories(firstCompanyId))
        }
      } catch (error) {}
    }
  }, [])

  return <div></div>
}

export default AssetSubCategoryPage
