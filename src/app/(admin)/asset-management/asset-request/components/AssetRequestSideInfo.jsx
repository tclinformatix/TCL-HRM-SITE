import { Card, CardBody, CardHeader } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const AssetRequestSideInfo = ({ request }) => {
  return (
    <Card className="shadow-sm border-0 h-100">
      <CardHeader className="bg-transparent border-bottom py-3">
        <h6 className="card-title mb-0 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:info-circle-broken" className="text-primary" />
          Additional Information
        </h6>
      </CardHeader>
      <CardBody>
        <div className="mb-4">
          <label className="text-muted fs-12 text-uppercase fw-bold ls-1 mb-2 d-block">Timeline</label>
          <div className="timeline-thin ms-1">
            <div className="timeline-item pb-3 position-relative ps-4 ms-2 border-start">
              <div className="position-absolute start-0 top-0 translate-middle-x bg-white" style={{ marginTop: 4 }}>
                <div className="rounded-circle bg-success" style={{ width: 10, height: 10 }}></div>
              </div>
              <div className="fs-13 fw-medium">Request Created</div>
              <div className="fs-12 text-muted">{formatDate(request?.created_at)}</div>
            </div>
            <div className="timeline-item position-relative ps-4 ms-2 border-start border-transparent">
              <div className="position-absolute start-0 top-0 translate-middle-x bg-white" style={{ marginTop: 4 }}>
                <div className="rounded-circle bg-warning" style={{ width: 10, height: 10 }}></div>
              </div>
              <div className="fs-13 fw-medium">Currently: {request?.status_display}</div>
              <div className="fs-12 text-muted">Last updated {formatDate(request?.updated_at)}</div>
            </div>
          </div>
        </div>

        <hr className="my-4 opacity-10" />

        <div>
          <label className="text-muted fs-12 text-uppercase fw-bold ls-1 mb-2 d-block">Modification Requests</label>
          {request?.modification_request_comments && request.modification_request_comments.length > 0 ? (
            request.modification_request_comments.map((comment, idx) => (
              <div key={idx} className="alert alert-soft-warning fs-13 mb-2 p-2">
                <div className="d-flex align-items-start gap-2">
                  <IconifyIcon icon="solar:chat-line-broken" className="mt-1" />
                  <div>
                    <div className="fw-medium">{comment.comment}</div>
                    <div className="fs-11 opacity-75 mt-1">Requested at {formatDate(comment.created_at)}</div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-muted fs-13 mt-1 fst-italic">No modification requests yet.</div>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

export default AssetRequestSideInfo
