import React, { useState } from 'react'
import { Badge, Button } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LayerCard from './LayerCard'

const SignatoryHistoryModal = ({ show, onHide, history = [] }) => {
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState('none')

  React.useEffect(() => {
    if (show) {
      setIndex(0)
      setDirection('none')
    }
  }, [show])
  
  const totalRounds = history?.length || 0
  const currentRound = totalRounds > 0 ? history[index] : null

  const handleNext = () => {
    if (index < totalRounds - 1) {
      setDirection('backward')
      setIndex(index + 1)
    }
  }

  const handlePrev = () => {
    if (index > 0) {
      setDirection('forward')
      setIndex(index - 1)
    }
  }

  const layers = currentRound ? Object.entries(currentRound.layers || {}).sort(([a], [b]) => Number(a) - Number(b)) : []

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      backdrop={true}
      headerClassName="py-2 bg-light"
      bodyClassName="bg-light bg-opacity-25 history-container"
      footerClassName="py-2 d-flex flex-wrap align-items-center justify-content-between gap-2"
      title={
        <>
          <IconifyIcon icon="solar:history-broken" className="text-primary" />
          Signatory History {currentRound ? `— Round ${currentRound.round}` : ''}
        </>
      }
      footer={
        <>
          <div className="text-muted small">
            {totalRounds > 0 ? `Round ${totalRounds - index} of ${totalRounds}` : '0 rounds found'}
          </div>
          <div className="d-flex gap-2 w-100 w-sm-auto justify-content-between justify-content-sm-end">
            <Button
              variant="outline-primary"
              size="sm"
              onClick={handleNext}
              disabled={totalRounds === 0 || index === totalRounds - 1}
              className="d-flex align-items-center gap-1"
            >
              <IconifyIcon icon="solar:alt-arrow-left-broken" />
              Previous Round
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrev}
              disabled={totalRounds === 0 || index === 0}
              className="d-flex align-items-center gap-1"
            >
              Next Round
              <IconifyIcon icon="solar:alt-arrow-right-broken" />
            </Button>
          </div>
        </>
      }
    >
      {totalRounds === 0 ? (
          <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
            <IconifyIcon icon="solar:document-text-broken" width={48} className="mb-2 opacity-50" />
            <h6 className="fw-medium">No history data available</h6>
            <p className="small mb-0">This record has no previous approval rounds.</p>
          </div>
        ) : (
          <div 
            key={index} 
            className={`d-flex flex-column gap-2 ${direction === 'forward' ? 'history-animate-forward' : direction === 'backward' ? 'history-animate-backward' : ''}`}
          >
            {layers.map(([seq, employees]) => (
              <LayerCard
                key={seq}
                seq={seq}
                employees={employees}
                uiPermissions={{}} // History is read-only
                onAction={() => {}}
              />
            ))}
          </div>
        )}
    </AppModal>
  )
}

export default SignatoryHistoryModal
