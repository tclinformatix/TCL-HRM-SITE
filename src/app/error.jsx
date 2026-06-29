'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export default function Error({ error, reset }) {
  const router = useRouter()
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    // Log the error for tracking/debugging purposes
    console.error('System Error Captured:', error)
  }, [error])

  return (
    <div className="error-page-wrapper d-flex align-items-center justify-content-center bg-light-subtle py-5" style={{ minHeight: 'calc(100vh - 160px)' }}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-6 col-lg-8 col-md-10 text-center">
            <div className="error-card p-4 p-sm-5 border border-light-subtle rounded-4 bg-white shadow-lg position-relative overflow-hidden">
              {/* Decorative background glow */}
              <div className="glow-circle position-absolute top-0 start-50 translate-middle-x"></div>

              {/* Animated Icon Container */}
              <div className="illustration-wrapper mb-4 d-inline-flex align-items-center justify-content-center rounded-circle bg-danger bg-opacity-10">
                <IconifyIcon 
                  icon="solar:danger-triangle-broken" 
                  className="text-danger error-icon" 
                />
              </div>

              {/* Error Code */}
              <h1 className="error-code fw-black tracking-tight mb-2">500</h1>
              
              {/* Heading */}
              <h3 className="fw-bold text-dark mb-3">Something Went Wrong</h3>
              
              {/* Description */}
              <p className="text-muted fs-14 mb-4 mx-auto" style={{ maxWidth: '420px' }}>
                The server encountered an internal error or misconfiguration and was unable to complete your request.
              </p>

              {/* Action Buttons */}
              <div className="d-flex justify-content-center gap-3 flex-wrap mb-4">
                <AppButton 
                  variant="outline-secondary" 
                  onClick={() => router.back()}
                  className="px-4 py-2 fw-semibold d-inline-flex align-items-center gap-2 border-2"
                >
                  <IconifyIcon icon="solar:arrow-left-broken" className="fs-18" />
                  Go Back
                </AppButton>
                <AppButton 
                  variant="danger" 
                  onClick={() => reset()}
                  className="px-4 py-2 fw-semibold d-inline-flex align-items-center gap-2 shadow-sm text-white"
                >
                  <IconifyIcon icon="solar:refresh-broken" className="fs-18" />
                  Try Again
                </AppButton>
              </div>

              {/* Expandable Debug/Details Section */}
              {error && (
                <div className="border-top pt-3 text-start">
                  <button
                    onClick={() => setShowDetails(!showDetails)}
                    className="btn btn-link btn-sm text-decoration-none d-flex align-items-center gap-1 p-0 text-muted mx-auto"
                    type="button"
                  >
                    <span>{showDetails ? 'Hide Error Details' : 'Show Error Details'}</span>
                    <IconifyIcon 
                      icon={showDetails ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'} 
                      className="fs-14" 
                    />
                  </button>
                  {showDetails && (
                    <div className="mt-3 p-3 bg-light rounded border font-monospace fs-12 text-secondary text-break overflow-auto" style={{ maxHeight: '150px' }}>
                      <strong>Message:</strong> {error.message || 'Unknown internal system error'}
                      {error.digest && (
                        <div className="mt-1">
                          <strong>Digest:</strong> {error.digest}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .error-page-wrapper {
          background: radial-gradient(circle at 50% 50%, rgba(220, 53, 69, 0.02) 0%, rgba(248, 249, 250, 1) 100%);
        }
        
        .error-card {
          backdrop-filter: blur(8px);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        
        .error-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.08) !important;
        }

        .glow-circle {
          width: 250px;
          height: 120px;
          background: radial-gradient(circle, rgba(220, 53, 69, 0.12) 0%, transparent 70%);
          filter: blur(20px);
          pointer-events: none;
          z-index: 0;
        }

        .illustration-wrapper {
          width: 96px;
          height: 96px;
          position: relative;
          z-index: 1;
        }

        .error-icon {
          font-size: 48px;
          animation: danger-pulse 2s infinite ease-in-out;
        }

        .error-code {
          font-size: 7.5rem;
          font-weight: 900;
          line-height: 1;
          background: linear-gradient(135deg, #dc3545 0%, #f43f5e 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          letter-spacing: -0.05em;
          margin-top: 10px;
        }

        @keyframes danger-pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.05);
            opacity: 0.9;
          }
        }
        
        @media (max-width: 576px) {
          .error-code {
            font-size: 5.5rem;
          }
        }
      `}</style>
    </div>
  )
}
