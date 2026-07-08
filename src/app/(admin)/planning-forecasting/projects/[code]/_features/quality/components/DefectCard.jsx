import React from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'

const DefectCard = ({ defect, sevColor }) => {
  return (
    <>
      <div className="d-flex justify-content-between align-items-start gap-1">
        <span className="fw-semibold fs-13">{defect.title}</span>
        <Badge bg={sevColor(defect.severity)} className="text-capitalize" style={{ fontSize: 9 }}>
          {defect.severity}
        </Badge>
      </div>
      <div className="text-muted font-monospace" style={{ fontSize: 10 }}>{defect.defect_ref}</div>
      {defect.due_date && <div className="text-muted" style={{ fontSize: 10 }}>Due {formatDate(defect.due_date)}</div>}
    </>
  )
}

export default DefectCard
