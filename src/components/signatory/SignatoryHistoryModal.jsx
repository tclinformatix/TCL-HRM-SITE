import React, { useState } from 'react'
import { Modal, Button, Badge } from 'react-bootstrap'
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
  
  if (!history || history.length === 0) return null

  const currentRound = history[index]
  const totalRounds = history.length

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

  const layers = Object.entries(currentRound.layers || {}).sort(([a], [b]) => Number(a) - Number(b))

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
          Signatory History — Round {currentRound.round}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-light bg-opacity-25 history-container">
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
