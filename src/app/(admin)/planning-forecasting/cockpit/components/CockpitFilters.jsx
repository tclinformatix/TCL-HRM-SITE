import React from 'react'
import CompanySelector from '@/components/ui/CompanySelector'

const CockpitFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
}) => {
  return (
    <CompanySelector
      options={companyOptions}
      value={company}
      onChange={(e) => onCompanyChange(e.target.value)}
    />
  )
}

export default CockpitFilters

