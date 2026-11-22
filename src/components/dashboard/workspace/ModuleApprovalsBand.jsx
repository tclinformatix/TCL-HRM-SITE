'use client'

import { Col, Row } from 'react-bootstrap'
import ApprovalCenterPanel from './ApprovalCenterPanel'

const ERP_ONLY = ['erp']

/**
 * Group filters by Approval Center module. Module scope so each filter's
 * identity is stable -- it is a `useMemo` dependency inside the panel. The
 * module labels are ERP's (`analytics/approvals/service.py` MODULE_BY_MODEL,
 * filled by `register_approval_handler` for Sales and Production).
 */
export const MODULE_GROUP_FILTERS = {
  Sales: (group) => group.module === 'Sales',
  Production: (group) => group.module === 'Production',
}

/**
 * One module's approvals, approvable in place, for a tab that has no work queue
 * beside them (Inventory and Procurement have their own action bands).
 * Renders nothing when the page keeps the Approval Center at the top.
 */
const ModuleApprovalsBand = ({ approvals, filters, module, title }) => {
  if (!approvals || !MODULE_GROUP_FILTERS[module]) return null
  return (
    <Row className="g-3 mb-3">
      <Col xs={12}>
        <ApprovalCenterPanel approvals={approvals} filters={filters} allowActions services={ERP_ONLY}
                             groupFilter={MODULE_GROUP_FILTERS[module]} title={title} />
      </Col>
    </Row>
  )
}

export default ModuleApprovalsBand
