'use client'

import { Badge, Card, CardBody, CardHeader, Table } from 'react-bootstrap'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import VoucherLink from '@/components/accounting/VoucherLink'

/**
 * What payroll actually withheld against this mess fooding header, and where it went.
 *
 * The mess fooding pages used to learn exactly one thing from payroll: the header's status
 * became "Collected". That says nothing about how much was taken, from how many people, or
 * whether the money ever reached the ledger — so the money left the salaries and reappeared
 * in accounting with nothing in between that the canteen could read.
 *
 * Two amounts, and they are not the same number. **Charged** is what the sheet asked for;
 * **collected** is what payroll could actually withhold, and it is what the accrual voucher
 * credits. They differ whenever a salary would not cover the deduction and the remainder
 * went to arrears, so showing only one of them next to a voucher would not tie out.
 *
 * The voucher's status is read live on every request, not stored beside the collection — a
 * voucher posted, reversed or cancelled after the fact reports its current state here with
 * nothing to refresh.
 */

const money = (value) => {
  const amount = Number(value || 0)
  return amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const PayrollCollectionCard = ({ collections = [], companyId = null }) => {
  const totalCollected = collections.reduce((sum, c) => sum + Number(c.amount || 0), 0)
  const totalShortfall = collections.reduce((sum, c) => sum + Number(c.shortfall || 0), 0)

  return (
    <Card className="border-0 shadow-sm h-100">
      <CardHeader className="bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
        <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-success">
          <IconifyIcon icon="solar:wallet-money-bold-duotone" />
          Collected by Payroll
        </h6>
        {collections.length > 0 && (
          <span className="fw-bold">{money(totalCollected)}</span>
        )}
      </CardHeader>
      <CardBody className="p-4">
        {collections.length === 0 ? (
          // Not an error and not an empty state to apologise for: a header is normally
          // charged long before the payroll run that collects it is approved.
          <div className="text-muted small d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:info-circle-broken" />
            No payroll run has collected against this header yet.
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <Table className="table-sm align-middle mb-0">
                <thead>
                  <tr className="text-muted text-uppercase" style={{ fontSize: '11px' }}>
                    <th>Payroll Run</th>
                    <th className="text-center">Employees</th>
                    <th className="text-end">Charged</th>
                    <th className="text-end">Collected</th>
                    <th>Voucher</th>
                  </tr>
                </thead>
                <tbody>
                  {collections.map((collection) => (
                    <tr key={collection.collection_id}>
                      <td>
                        <div className="fw-semibold">{collection.payroll_run_name || `Run #${collection.payroll_run_id}`}</div>
                        <small className="text-muted">{collection.pay_period}</small>
                      </td>
                      <td className="text-center">{collection.employee_count}</td>
                      <td className="text-end">{money(collection.debited_amount)}</td>
                      <td className="text-end fw-semibold">
                        {money(collection.amount)}
                        {Number(collection.shortfall || 0) > 0 && (
                          <div>
                            <Badge bg="warning-subtle" className="text-warning fw-semibold"
                              title="The sheet charged more than the salaries could cover. The remainder is carried as an outstanding deduction.">
                              {money(collection.shortfall)} short
                            </Badge>
                          </div>
                        )}
                      </td>
                      <td>
                        {/* No voucher yet is a real state — the salary was withheld and the
                            accrual has not posted — so it is said rather than left blank. */}
                        {collection.voucher_no || collection.voucher_status ? (
                          <VoucherLink
                            voucher={{
                              voucher_no: collection.voucher_no,
                              status: collection.voucher_status,
                              journal_entry_id: collection.journal_entry_id,
                            }}
                            companyId={companyId}
                          />
                        ) : (
                          <Badge bg="secondary-subtle" className="text-secondary fw-semibold">
                            Not posted yet
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            {totalShortfall > 0 && (
              <div className="text-muted small mt-3 d-flex align-items-start gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="text-warning mt-1" />
                <span>
                  {money(totalShortfall)} of what was charged could not be withheld from
                  salaries and is carried forward as an outstanding deduction.
                </span>
              </div>
            )}
          </>
        )}
      </CardBody>
    </Card>
  )
}

export default PayrollCollectionCard
