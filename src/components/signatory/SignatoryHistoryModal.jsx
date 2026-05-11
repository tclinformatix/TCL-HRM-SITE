import React, { useState } from 'react'
import { Modal, Button, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LayerCard from './LayerCard'

const SignatoryHistoryModal = ({ show, onHide, history = [] }) => {
  const [index, setIndex] = useState(0)

  React.useEffect(() => {
    if (show) setIndex(0)
  }, [show])
  
  if (!history || history.length === 0) return null

  const currentRound = history[index]
  const totalRounds = history.length

  const handleNext = () => {
    if (index < totalRounds - 1) setIndex(index + 1)
  }

  const handlePrev = () => {
    if (index > 0) setIndex(index - 1)
  }

  const layers = Object.entries(currentRound.layers || {}).sort(([a], [b]) => Number(a) - Number(b))

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <style>
        {`
          @keyframes fadeInSlide {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .history-animate-content {
            animation: fadeInSlide 0.5s ease-out forwards;
          }
        `}
      </style>
      <Modal.Header closeButton className="py-2 bg-light">
        <Modal.Title className="fs-16 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:history-broken" className="text-primary" />
          Signatory History — Round {currentRound.round}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-light bg-opacity-25">
        <div key={index} className="d-flex flex-column gap-2 history-animate-content">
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
      </Modal.Body>
      <Modal.Footer className="py-2 d-flex align-items-center justify-content-between">
        <div className="text-muted small">
          Round {totalRounds - index} of {totalRounds}
        </div>
        <div className="d-flex gap-2">
          <Button 
            variant="outline-primary" 
            size="sm" 
            onClick={handleNext} 
            disabled={index === totalRounds - 1}
            className="d-flex align-items-center gap-1"
          >
            <IconifyIcon icon="solar:alt-arrow-left-broken" />
            Previous Round
          </Button>
          <Button 
            variant="primary" 
            size="sm" 
            onClick={handlePrev} 
            disabled={index === 0}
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
