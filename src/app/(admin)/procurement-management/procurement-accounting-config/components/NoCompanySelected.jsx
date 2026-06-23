import React from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const NoCompanySelected = () => {
  return (
    <div className="text-center py-5 bg-white rounded shadow-sm border mt-4">
      <IconifyIcon icon="solar:info-circle-broken" className="fs-48 text-muted mb-3" />
      <h5 className="text-muted">No Company Selected</h5>
      <p className="text-muted mb-0">Select a company from the filters above to configure settings.</p>
    </div>
  )
}

export default NoCompanySelected
