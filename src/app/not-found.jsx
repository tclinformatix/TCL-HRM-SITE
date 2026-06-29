'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export default function NotFound() {
  const router = useRouter()

  return (
    <div className="error-page-wrapper d-flex align-items-center justify-content-center bg-light-subtle py-5" style={{ minHeight: 'calc(100vh - 160px)' }}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-6 col-lg-8 col-md-10 text-center">
            <div className="error-card p-4 p-sm-5 border border-light-subtle rounded-4 bg-white shadow-lg position-relative overflow-hidden">
              {/* Decorative background glow */}
              <div className="glow-circle position-absolute top-0 start-50 translate-middle-x"></div>

              {/* Animated Icon Container */}
              <div className="illustration-wrapper mb-4 d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10">
                <IconifyIcon 
                  icon="solar:compass-square-broken" 
                  className="text-primary error-icon" 
                />
              </div>

              {/* Error Code */}
              <h1 className="error-code fw-black tracking-tight mb-2">404</h1>
              
              {/* Heading */}
              <h3 className="fw-bold text-dark mb-3">Page Not Found</h3>
              
              {/* Description */}
              <p className="text-muted fs-14 mb-4 mx-auto" style={{ maxWidth: '420px' }}>
                We couldn&apos;t find the page you were looking for. The link might be broken, or the resource may have been permanently deleted from our system.
              </p>

              {/* Action Buttons */}
              <div className="d-flex justify-content-center gap-3 flex-wrap">
                <AppButton 
                  variant="outline-secondary" 
                  onClick={() => router.back()}
                  className="px-4 py-2 fw-semibold d-inline-flex align-items-center gap-2 border-2"
                >
                  <IconifyIcon icon="solar:arrow-left-broken" className="fs-18" />
                  Go Back
                </AppButton>
                <AppButton 
                  variant="primary" 
                  onClick={() => router.push('/')}
                  className="px-4 py-2 fw-semibold d-inline-flex align-items-center gap-2 shadow-sm"
                >
                  <IconifyIcon icon="solar:home-2-broken" className="fs-18" />
                  Return Home
                </AppButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .error-page-wrapper {
          background: radial-gradient(circle at 50% 50%, rgba(96, 74, 227, 0.03) 0%, rgba(248, 249, 250, 1) 100%);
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
          background: radial-gradient(circle, rgba(96, 74, 227, 0.15) 0%, transparent 70%);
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
          animation: compass-swivel 6s ease-in-out infinite;
        }

        .error-code {
          font-size: 7.5rem;
          font-weight: 900;
          line-height: 1;
          background: linear-gradient(135deg, #604ae3 0%, #818cf8 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          letter-spacing: -0.05em;
          margin-top: 10px;
        }

        @keyframes compass-swivel {
          0%, 100% {
            transform: rotate(-10deg);
          }
          50% {
            transform: rotate(10deg);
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
