import React, { useState } from 'react'
import { Modal, Button } from 'react-bootstrap'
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
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <style>
        {`
          @keyframes softSlideForward {
            0% { opacity: 0; transform: translateX(30px) scale(0.99); }
            100% { opacity: 1; transform: translateX(0) scale(1); }
          }
          @keyframes softSlideBackward {
            0% { opacity: 0; transform: translateX(-30px) scale(0.99); }
            100% { opacity: 1; transform: translateX(0) scale(1); }
          }
          .history-animate-forward {
            animation: softSlideForward 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          }
          .history-animate-backward {
            animation: softSlideBackward 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          }
          .history-container {
            overflow: hidden;
            position: relative;
          }
        `}
      </style>
      <Modal.Header closeButton className="py-2 bg-light">
        <Modal.Title className="fs-16 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:history-broken" className="text-primary" />
          Signatory History {currentRound ? `— Round ${currentRound.round}` : ''}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-light bg-opacity-25 history-container">
        {totalRounds === 0 ? (
          <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
            <IconifyIcon icon="solar:document-text-broken" width={48} className="mb-2 opacity-50" />
            <h6 className="fw-medium">No history data available</h6>
            <p className="small mb-0">This record has no previous approval rounds.</p>
          </div>
        ) : (
          <div 
            key={index} 
            className={`sig-timeline d-flex flex-column gap-2 ${direction === 'forward' ? 'history-animate-forward' : direction === 'backward' ? 'history-animate-backward' : ''}`}
          >
            {layers.map(([seq, employees]) => (
              <LayerCard
                key={seq}
                seq={seq}
                employees={employees}
                uiPermissions={{}} // History is read-only
                onAction={() => {}}
                isActive={false}
              />
            ))}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="py-2 d-flex align-items-center justify-content-between">
        <div className="text-muted small">
          {totalRounds > 0 ? `Round ${totalRounds - index} of ${totalRounds}` : '0 rounds found'}
        </div>
        <div className="d-flex gap-2">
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
      </Modal.Footer>
    </Modal>
  )
}

export default SignatoryHistoryModal
