import React from 'react'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import AssignmentComparisonCard from '@/components/salary-appraisal/AssignmentComparisonCard'

describe('Shared AssignmentComparisonCard', () => {
  it('renders current vs proposed assignment rows and Changed badges', () => {
    const html = renderToStaticMarkup(
      <AssignmentComparisonCard
        details={{
          current_designation_details: { id: 1, title: 'Junior Engineer' },
          final_designation: 2,
          final_designation_details: { id: 2, title: 'Senior Engineer' },
          current_department_details: { id: 4, name: 'Civil' },
          final_department: 4,
          final_department_details: { id: 4, name: 'Civil' },
        }}
        title="Assignment Comparison"
        attributeLabel="Parameter"
      />
    )

    expect(html).toContain('Assignment Comparison')
    expect(html).toContain('Parameter')
    expect(html).toContain('Junior Engineer')
    expect(html).toContain('Senior Engineer')
    expect(html).toContain('Changed')
    expect(html).toContain('Unchanged')
  })
})
