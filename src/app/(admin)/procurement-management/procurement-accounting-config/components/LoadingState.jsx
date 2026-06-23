import React from 'react'

const LoadingState = () => {
  return (
    <div className="text-center py-5 bg-white rounded shadow-sm border mt-4">
      <div className="spinner-border spinner-border-md text-primary mb-2" role="status"></div>
      <p className="text-muted mb-0">Loading configuration details...</p>
    </div>
  )
}

export default LoadingState
