'use client';

import React, { useState } from 'react';
import { Card, Col, Container, Row, Badge, Modal } from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import { useLayoutContext } from '@/context/useLayoutContext';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import toast from 'react-hot-toast';

/* =========================================================================
   MINIATURE WIREFRAME PREVIEWS (CSS/SVG Based)
   ========================================================================= */

// Color Scheme Mini Wireframe Mockup
const ThemeWireframe = ({ mode, isActive }) => {
  const isDark = mode === 'dark';
  return (
    <div
      className={`wireframe-box mb-3 rounded-3 overflow-hidden position-relative border ${
        isActive ? 'border-primary shadow-sm' : ''
      }`}
      style={{
        height: '110px',
        backgroundColor: isDark ? '#0f172a' : '#f8fafc',
        borderColor: isActive ? 'var(--bs-primary)' : isDark ? '#334155' : '#e2e8f0',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Mini Topbar */}
      <div
        className="d-flex align-items-center justify-content-between px-2 border-bottom"
        style={{
          height: '22px',
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
          borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
        }}
      >
        <div className="d-flex align-items-center gap-1">
          <div className="rounded-circle bg-danger" style={{ width: 6, height: 6 }} />
          <div className="rounded-circle bg-warning" style={{ width: 6, height: 6 }} />
          <div className="rounded-circle bg-success" style={{ width: 6, height: 6 }} />
        </div>
        <div
          className="rounded-pill"
          style={{
            width: '40px',
            height: '6px',
            backgroundColor: isDark ? 'rgba(255,255,255,0.18)' : '#e2e8f0',
          }}
        />
        <div
          className="rounded-circle"
          style={{
            width: 10,
            height: 10,
            backgroundColor: '#3b82f6',
          }}
        />
      </div>

      {/* Mini Body */}
      <div className="d-flex h-100">
        {/* Mini Sidebar */}
        <div
          className="p-1 d-flex flex-column gap-1 border-end"
          style={{
            width: '42px',
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
          }}
        >
          <div
            className="rounded"
            style={{
              height: '6px',
              backgroundColor: '#3b82f6',
              width: '80%',
            }}
          />
          <div
            className="rounded"
            style={{
              height: '5px',
              backgroundColor: isDark ? 'rgba(255,255,255,0.25)' : '#cbd5e1',
              width: '60%',
            }}
          />
          <div
            className="rounded"
            style={{
              height: '5px',
              backgroundColor: isDark ? 'rgba(255,255,255,0.25)' : '#cbd5e1',
              width: '70%',
            }}
          />
          <div
            className="rounded"
            style={{
              height: '5px',
              backgroundColor: isDark ? 'rgba(255,255,255,0.25)' : '#cbd5e1',
              width: '50%',
            }}
          />
        </div>

        {/* Mini Content */}
        <div className="flex-grow-1 p-2 d-flex flex-column gap-2">
          <div className="d-flex gap-2">
            <div
              className="flex-grow-1 rounded p-1"
              style={{
                height: '32px',
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
              }}
            >
              <div
                className="rounded mb-1"
                style={{
                  height: '4px',
                  width: '40%',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.35)' : '#94a3b8',
                }}
              />
              <div
                className="rounded"
                style={{
                  height: '8px',
                  width: '65%',
                  backgroundColor: '#3b82f6',
                }}
              />
            </div>
            <div
              className="flex-grow-1 rounded p-1"
              style={{
                height: '32px',
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
              }}
            >
              <div
                className="rounded mb-1"
                style={{
                  height: '4px',
                  width: '35%',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.35)' : '#94a3b8',
                }}
              />
              <div
                className="rounded"
                style={{
                  height: '8px',
                  width: '50%',
                  backgroundColor: '#10b981',
                }}
              />
            </div>
          </div>
          <div
            className="rounded p-1"
            style={{
              height: '24px',
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
            }}
          >
            <div
              className="rounded"
              style={{
                height: '4px',
                width: '75%',
                backgroundColor: isDark ? 'rgba(255,255,255,0.25)' : '#cbd5e1',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Sidebar Layout Mini Wireframe Mockup
const SidebarWireframe = ({ size, isDarkMode, isActive }) => {
  const getSidebarWidth = () => {
    switch (size) {
      case 'hidden':
        return '0px';
      case 'condensed':
        return '18px';
      case 'sm-hover':
      case 'sm-hover-active':
        return '22px';
      case 'default':
      default:
        return '46px';
    }
  };

  const sbWidth = getSidebarWidth();
  const isHidden = size === 'hidden';

  return (
    <div
      className={`wireframe-box mb-3 rounded-3 overflow-hidden position-relative border ${
        isActive ? 'border-primary shadow-sm' : ''
      }`}
      style={{
        height: '95px',
        backgroundColor: isDarkMode ? '#0f172a' : '#f8fafc',
        borderColor: isActive ? 'var(--bs-primary)' : isDarkMode ? '#334155' : '#e2e8f0',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Mini Topbar */}
      <div
        className="d-flex align-items-center justify-content-between px-2 border-bottom"
        style={{
          height: '20px',
          backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
          borderColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
        }}
      >
        <div className="d-flex align-items-center gap-1">
          <div
            className="rounded"
            style={{
              width: '10px',
              height: '6px',
              backgroundColor: '#3b82f6',
            }}
          />
          {isHidden && (
            <div
              className="rounded"
              style={{
                width: '6px',
                height: '6px',
                backgroundColor: '#f59e0b',
              }}
            />
          )}
        </div>
        <div
          className="rounded-pill"
          style={{
            width: '32px',
            height: '4px',
            backgroundColor: isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1',
          }}
        />
        <div
          className="rounded-circle"
          style={{
            width: 8,
            height: 8,
            backgroundColor: isDarkMode ? 'rgba(255,255,255,0.3)' : '#94a3b8',
          }}
        />
      </div>

      {/* Mini Body */}
      <div className="d-flex h-100">
        {/* Sidebar Mini Column */}
        {!isHidden && (
          <div
            className="p-1 d-flex flex-column gap-1 border-end position-relative"
            style={{
              width: sbWidth,
              backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
              borderColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
              transition: 'width 0.2s ease',
            }}
          >
            <div
              className="rounded"
              style={{
                height: '5px',
                backgroundColor: '#3b82f6',
                width: size === 'condensed' ? '8px' : '80%',
              }}
            />
            <div
              className="rounded"
              style={{
                height: '4px',
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.25)' : '#cbd5e1',
                width: size === 'condensed' ? '8px' : '65%',
              }}
            />
            <div
              className="rounded"
              style={{
                height: '4px',
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.25)' : '#cbd5e1',
                width: size === 'condensed' ? '8px' : '75%',
              }}
            />
            {size.includes('hover') && (
              <div
                className="position-absolute rounded shadow-sm"
                style={{
                  top: '12px',
                  left: '100%',
                  width: '28px',
                  height: '35px',
                  backgroundColor: isDarkMode ? '#334155' : '#f1f5f9',
                  border: isDarkMode ? '1px dashed #60a5fa' : '1px dashed #2563eb',
                  zIndex: 2,
                  marginLeft: '2px',
                }}
              />
            )}
          </div>
        )}

        {/* Content Area */}
        <div className="flex-grow-1 p-2 d-flex flex-column gap-1">
          <div className="d-flex gap-1">
            <div
              className="flex-grow-1 rounded"
              style={{
                height: '18px',
                backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
                border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              }}
            />
            <div
              className="flex-grow-1 rounded"
              style={{
                height: '18px',
                backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
                border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              }}
            />
          </div>
          <div
            className="w-100 rounded"
            style={{
              height: '28px',
              backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
              border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
            }}
          />
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   MAIN SETTINGS PAGE COMPONENT
   ========================================================================= */

const SettingsPage = () => {
  const {
    theme,
    changeTheme,
    menu: { size: menuSize },
    changeMenu: { size: changeMenuSize },
    resetSettings,
  } = useLayoutContext();

  const [showResetModal, setShowResetModal] = useState(false);

  const handleReset = () => {
    resetSettings();
    setShowResetModal(false);
    toast.success('Layout settings have been reset to defaults.', {
      duration: 3000,
      icon: '🔄',
    });
  };

  const handleThemeChange = (newTheme) => {
    changeTheme(newTheme);
    toast.success(`Theme switched to ${newTheme === 'dark' ? 'Dark' : 'Light'} Mode`, {
      duration: 2000,
      icon: newTheme === 'dark' ? '🌙' : '☀️',
    });
  };

  const handleSidebarChange = (newSize, label) => {
    changeMenuSize(newSize);
    toast.success(`Sidebar layout set to ${label}`, {
      duration: 2000,
      icon: '📐',
    });
  };

  const colorSchemes = [
    {
      id: 'light',
      title: 'Light Mode',
      badge: 'Daytime',
      badgeVariant: 'secondary-subtle',
      icon: 'ri:sun-line',
      iconColor: 'text-warning',
      description: 'Clean, high-clarity interface with bright backgrounds tailored for well-lit environments.',
    },
    {
      id: 'dark',
      title: 'Dark Mode',
      badge: 'Recommended',
      badgeVariant: 'primary-subtle',
      icon: 'ri:moon-fill',
      iconColor: 'text-primary',
      description: 'High-contrast slate tones designed to reduce eye strain in low-light workspaces.',
    },
  ];

  const sidebarOptions = [
    {
      id: 'default',
      name: 'Default Expanded',
      badge: 'Standard',
      badgeVariant: 'primary-subtle',
      icon: 'ri:side-bar-line',
      description: 'Full 260px wide sidebar with visible labels and expandable menu trees.',
    },
    {
      id: 'condensed',
      name: 'Condensed',
      badge: 'Compact',
      badgeVariant: 'info-subtle',
      icon: 'ri:layout-left-line',
      description: 'Icon-only 75px mini bar maximizing canvas width for charts and tables.',
    },
    {
      id: 'hidden',
      name: 'Hidden',
      badge: 'Full Canvas',
      badgeVariant: 'warning-subtle',
      icon: 'ri:fullscreen-line',
      description: 'Sidebar is hidden completely. Toggled anytime via the top navigation icon.',
    },
    {
      id: 'sm-hover-active',
      name: 'Small Hover Active',
      badge: 'Smart Flyout',
      badgeVariant: 'success-subtle',
      icon: 'ri:layout-grid-line',
      description: 'Compact icon menu that automatically expands overlay when you hover.',
    },
    {
      id: 'sm-hover',
      name: 'Small Hover',
      badge: 'Dynamic',
      badgeVariant: 'secondary-subtle',
      icon: 'ri:layout-masonry-line',
      description: 'Minimalist compact menu with smooth instant hover expansion.',
    },
  ];

  return (
    <Container fluid className="px-3 px-md-4 py-4">
      {/* =========================================================================
          PAGE HEADER
          ========================================================================= */}
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4 pb-3 border-bottom">
        <div>
          <div className="d-flex align-items-center mb-1" style={{ gap: '8px' }}>
            <div
              className="d-flex align-items-center justify-content-center rounded-3 bg-primary-subtle text-primary border border-primary-subtle flex-shrink-0"
              style={{ width: '38px', height: '38px' }}
            >
              <IconifyIcon icon="ri:settings-5-fill" className="fs-20" />
            </div>
            <h2 className="h4 fw-bold mb-0">Settings & Appearance</h2>
            <Badge bg="success-subtle" className="text-success border border-success-subtle px-2 py-1 ms-1 d-none d-sm-inline-flex align-items-center gap-1">
              <span className="rounded-circle bg-success" style={{ width: 6, height: 6 }} />
              Auto-Saved
            </Badge>
          </div>
          <p className="text-muted mb-0 font-14">
            Customize your application theme, navigation layout, and visual preferences.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <Button
            variant="outline-danger"
            onClick={() => setShowResetModal(true)}
            className="d-inline-flex align-items-center gap-2"
          >
            <IconifyIcon icon="ri:refresh-line" className="fs-16" />
            <span>Reset to Default</span>
          </Button>
        </div>
      </div>

      {/* =========================================================================
          SECTION 1: COLOR SCHEME
          ========================================================================= */}
      <div className="mb-5">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div className="d-flex align-items-center" style={{ gap: '8px' }}>
            <div
              className="d-flex align-items-center justify-content-center rounded-3 bg-primary-subtle text-primary flex-shrink-0"
              style={{ width: '38px', height: '38px' }}
            >
              <IconifyIcon icon="ri:palette-fill" className="fs-18" />
            </div>
            <div className="d-flex flex-column justify-content-center">
              <h5 className="mb-0 fw-semibold font-16 text-body lh-sm">Color Scheme</h5>
              <span className="text-muted font-13 lh-sm mt-0.5">Select your preferred visual mode for the entire application</span>
            </div>
          </div>
          <Badge
            bg={theme === 'dark' ? 'primary-subtle' : 'secondary-subtle'}
            className="font-12 px-2.5 py-1"
          >
            Active: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
          </Badge>
        </div>

        <Row className="g-3">
          {colorSchemes.map((item) => {
            const isSelected = theme === item.id;
            return (
              <Col md={6} key={item.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleThemeChange(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleThemeChange(item.id);
                    }
                  }}
                  className={`card h-100 position-relative cursor-pointer transition-all border-2 ${
                    isSelected
                      ? 'border-primary shadow-sm'
                      : 'border-secondary-subtle'
                  }`}
                  style={{
                    cursor: 'pointer',
                    transition: 'all 0.2s ease-in-out',
                    transform: isSelected ? 'translateY(-2px)' : 'none',
                    backgroundColor: isSelected
                      ? theme === 'dark'
                        ? 'rgba(59, 130, 246, 0.08)'
                        : 'rgba(59, 130, 246, 0.04)'
                      : undefined,
                    borderColor: isSelected
                      ? 'var(--bs-primary)'
                      : theme === 'dark'
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(0, 0, 0, 0.08)',
                  }}
                >
                  <div className="card-body p-3 p-xl-4">
                    {/* Header inside card */}
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <div className="d-flex align-items-center" style={{ gap: '4px' }}>
                        <IconifyIcon icon={item.icon} className={`fs-18 ${item.iconColor} flex-shrink-0`} />
                        <span className="fw-bold font-15">{item.title}</span>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <Badge bg={item.badgeVariant} className="font-11 px-2 py-0.5">
                          {item.badge}
                        </Badge>
                        <div
                          className={`rounded-circle d-flex align-items-center justify-content-center ${
                            isSelected
                              ? 'bg-primary text-white shadow-sm'
                              : 'border text-transparent'
                          }`}
                          style={{
                            width: '22px',
                            height: '22px',
                            borderColor: theme === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)',
                          }}
                        >
                          <IconifyIcon icon="ri:check-line" className="fs-14 fw-bold" />
                        </div>
                      </div>
                    </div>

                    {/* Miniature Wireframe */}
                    <ThemeWireframe mode={item.id} isActive={isSelected} />

                    {/* Description */}
                    <p className="text-muted font-13 mb-0">{item.description}</p>
                  </div>
                </div>
              </Col>
            );
          })}
        </Row>
      </div>

      {/* =========================================================================
          SECTION 2: SIDEBAR SIZE & NAVIGATION MODE
          ========================================================================= */}
      <div className="mb-5">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div className="d-flex align-items-center" style={{ gap: '8px' }}>
            <div
              className="d-flex align-items-center justify-content-center rounded-3 bg-info-subtle text-info flex-shrink-0"
              style={{ width: '38px', height: '38px' }}
            >
              <IconifyIcon icon="ri:layout-grid-fill" className="fs-18" />
            </div>
            <div className="d-flex flex-column justify-content-center">
              <h5 className="mb-0 fw-semibold font-16 text-body lh-sm">Sidebar & Navigation Layout</h5>
              <span className="text-muted font-13 lh-sm mt-0.5">Choose how navigation items and menu trees are displayed</span>
            </div>
          </div>
          <Badge bg="info-subtle" className="font-12 px-2.5 py-1">
            Current: {sidebarOptions.find((o) => o.id === menuSize)?.name || menuSize}
          </Badge>
        </div>

        <Row className="g-3">
          {sidebarOptions.map((opt) => {
            const isSelected = menuSize === opt.id;
            return (
              <Col lg={4} md={6} key={opt.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSidebarChange(opt.id, opt.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSidebarChange(opt.id, opt.name);
                    }
                  }}
                  className={`card h-100 position-relative transition-all border-2 ${
                    isSelected
                      ? 'border-primary shadow-sm'
                      : 'border-secondary-subtle'
                  }`}
                  style={{
                    cursor: 'pointer',
                    transition: 'all 0.2s ease-in-out',
                    transform: isSelected ? 'translateY(-2px)' : 'none',
                    backgroundColor: isSelected
                      ? theme === 'dark'
                        ? 'rgba(59, 130, 246, 0.08)'
                        : 'rgba(59, 130, 246, 0.04)'
                      : undefined,
                    borderColor: isSelected
                      ? 'var(--bs-primary)'
                      : theme === 'dark'
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(0, 0, 0, 0.08)',
                  }}
                >
                  <div className="card-body p-3">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <div className="d-flex align-items-center" style={{ gap: '4px' }}>
                        <IconifyIcon icon={opt.icon} className="fs-18 text-primary flex-shrink-0" />
                        <span className="fw-semibold font-14 text-truncate">{opt.name}</span>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <Badge bg={opt.badgeVariant} className="font-10 px-1.5 py-0.5">
                          {opt.badge}
                        </Badge>
                        <div
                          className={`rounded-circle d-flex align-items-center justify-content-center ${
                            isSelected
                              ? 'bg-primary text-white shadow-sm'
                              : 'border text-transparent'
                          }`}
                          style={{
                            width: '20px',
                            height: '20px',
                            borderColor: theme === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)',
                          }}
                        >
                          <IconifyIcon icon="ri:check-line" className="fs-12 fw-bold" />
                        </div>
                      </div>
                    </div>

                    {/* Miniature Sidebar Wireframe */}
                    <SidebarWireframe size={opt.id} isDarkMode={theme === 'dark'} isActive={isSelected} />

                    <p className="text-muted font-12 mb-0 line-clamp-2" style={{ minHeight: '34px' }}>
                      {opt.description}
                    </p>
                  </div>
                </div>
              </Col>
            );
          })}
        </Row>
      </div>





      {/* =========================================================================
          RESET CONFIRMATION MODAL
          ========================================================================= */}
      <Modal show={showResetModal} onHide={() => setShowResetModal(false)} centered size="sm">
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="font-16 fw-bold">Reset Settings</Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3 text-center">
          <div className="p-3 rounded-circle bg-danger-subtle text-danger d-inline-flex mb-3">
            <IconifyIcon icon="ri:alert-line" className="fs-32" />
          </div>
          <h6 className="fw-semibold mb-2">Restore Default Layout?</h6>
          <p className="text-muted font-13 mb-0">
            This will reset your theme, sidebar layout, and navigation colors back to default system settings.
          </p>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0 d-flex justify-content-center gap-2">
          <Button variant="light" onClick={() => setShowResetModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleReset}>
            Confirm Reset
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default SettingsPage;