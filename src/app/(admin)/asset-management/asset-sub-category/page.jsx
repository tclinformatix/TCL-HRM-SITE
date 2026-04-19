import { use } from 'react'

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

  const companyName = useMemo(() => companies.find((c) => c.id === company), [companies, company])

  useEffect(() => {
    document.title = companyName ? `Asset Sub Categories - ${companyName} - NEXORA` : 'Asset Sub Categories - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  return <div></div>
}

export default AssetSubCategoryPage
