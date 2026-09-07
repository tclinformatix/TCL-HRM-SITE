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
        isActive ? 'border-primary shadow-sm' : 'border-secondary-subtle'
      }`}
      style={{
        height: '110px',
        backgroundColor: isDark ? '#141a21' : '#f4f6f8',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Mini Topbar */}
      <div
        className="d-flex align-items-center justify-content-between px-2 border-bottom"
        style={{
          height: '22px',
          backgroundColor: isDark ? '#1c252e' : '#ffffff',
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
            backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : '#e2e8f0',
          }}
        />
        <div
          className="rounded-circle"
          style={{
            width: 10,
            height: 10,
            backgroundColor: isDark ? '#3b82f6' : '#2563eb',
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
            backgroundColor: isDark ? '#1c252e' : '#ffffff',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
          }}
        >
          <div
            className="rounded"
            style={{
              height: '6px',
              backgroundColor: isDark ? '#3b82f6' : '#2563eb',
              width: '80%',
            }}
          />
          <div
            className="rounded"
            style={{
              height: '5px',
              backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1',
              width: '60%',
            }}
          />
          <div
            className="rounded"
            style={{
              height: '5px',
              backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1',
              width: '70%',
            }}
          />
          <div
            className="rounded"
            style={{
              height: '5px',
              backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1',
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
                backgroundColor: isDark ? '#212b36' : '#ffffff',
                border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0',
              }}
            >
              <div
                className="rounded mb-1"
                style={{
                  height: '4px',
                  width: '40%',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.3)' : '#94a3b8',
                }}
              />
              <div
                className="rounded"
                style={{
                  height: '8px',
                  width: '65%',
                  backgroundColor: isDark ? '#3b82f6' : '#2563eb',
                }}
              />
            </div>
            <div
              className="flex-grow-1 rounded p-1"
              style={{
                height: '32px',
                backgroundColor: isDark ? '#212b36' : '#ffffff',
                border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0',
              }}
            >
              <div
                className="rounded mb-1"
                style={{
                  height: '4px',
                  width: '35%',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.3)' : '#94a3b8',
                }}
              />
              <div
                className="rounded"
                style={{
                  height: '8px',
                  width: '50%',
                  backgroundColor: isDark ? '#10b981' : '#059669',
                }}
              />
            </div>
          </div>
          <div
            className="rounded p-1"
            style={{
              height: '24px',
              backgroundColor: isDark ? '#212b36' : '#ffffff',
              border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0',
            }}
          >
            <div
              className="rounded"
              style={{
                height: '4px',
                width: '75%',
                backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1',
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
        isActive ? 'border-primary shadow-sm' : 'border-secondary-subtle'
      }`}
      style={{
        height: '95px',
        backgroundColor: isDarkMode ? '#141a21' : '#f8fafc',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Mini Topbar */}
      <div
        className="d-flex align-items-center justify-content-between px-2 border-bottom"
        style={{
          height: '20px',
          backgroundColor: isDarkMode ? '#1c252e' : '#ffffff',
          borderColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
        }}
      >
        <div className="d-flex align-items-center gap-1">
          <div
            className="rounded"
            style={{
              width: '10px',
              height: '6px',
              backgroundColor: isDarkMode ? '#3b82f6' : '#2563eb',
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
              backgroundColor: isDarkMode ? '#1c252e' : '#ffffff',
              borderColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
              transition: 'width 0.2s ease',
            }}
          >
            <div
              className="rounded"
              style={{
                height: '5px',
                backgroundColor: isDarkMode ? '#3b82f6' : '#2563eb',
                width: size === 'condensed' ? '8px' : '80%',
              }}
            />
            <div
              className="rounded"
              style={{
                height: '4px',
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1',
                width: size === 'condensed' ? '8px' : '65%',
              }}
            />
            <div
              className="rounded"
              style={{
                height: '4px',
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1',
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
                  backgroundColor: isDarkMode ? '#283442' : '#f1f5f9',
                  border: isDarkMode ? '1px dashed #3b82f6' : '1px dashed #2563eb',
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
                backgroundColor: isDarkMode ? '#212b36' : '#ffffff',
                border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0',
              }}
            />
            <div
              className="flex-grow-1 rounded"
              style={{
                height: '18px',
                backgroundColor: isDarkMode ? '#212b36' : '#ffffff',
                border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0',
              }}
            />
          </div>
          <div
            className="w-100 rounded"
            style={{
              height: '28px',
              backgroundColor: isDarkMode ? '#212b36' : '#ffffff',
              border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0',
            }}
          />
        </div>
      </div>
    </div>
  );
};

// Topbar/Menu Mini Wireframe
const ColorThemeWireframe = ({ type, color, isActive }) => {
  const isDark = color === 'dark';
  const isTopbar = type === 'topbar';

  return (
    <div
      className={`wireframe-box mb-3 rounded-3 overflow-hidden position-relative border ${
        isActive ? 'border-primary shadow-sm' : 'border-secondary-subtle'
      }`}
      style={{
        height: '80px',
        backgroundColor: '#f8fafc',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Topbar */}
      <div
        className="d-flex align-items-center justify-content-between px-2 border-bottom"
        style={{
          height: '22px',
          backgroundColor: isTopbar ? (isDark ? '#141a21' : '#ffffff') : '#ffffff',
          color: isTopbar && isDark ? '#ffffff' : '#334155',
          borderColor: isTopbar && isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
        }}
      >
        <div
          className="rounded"
          style={{
            width: '12px',
            height: '6px',
            backgroundColor: isTopbar && isDark ? '#60a5fa' : '#2563eb',
          }}
        />
        <div
          className="rounded-pill"
          style={{
            width: '36px',
            height: '4px',
            backgroundColor: isTopbar && isDark ? 'rgba(255,255,255,0.3)' : '#cbd5e1',
          }}
        />
        <div
          className="rounded-circle"
          style={{
            width: 8,
            height: 8,
            backgroundColor: isTopbar && isDark ? '#60a5fa' : '#94a3b8',
          }}
        />
      </div>

      {/* Body */}
      <div className="d-flex h-100">
        <div
          className="p-1 d-flex flex-column gap-1 border-end"
          style={{
            width: '38px',
            backgroundColor: !isTopbar ? (isDark ? '#1c252e' : '#eeeef3') : '#ffffff',
            borderColor: !isTopbar && isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
          }}
        >
          <div
            className="rounded"
            style={{
              height: '5px',
              backgroundColor: !isTopbar && isDark ? '#60a5fa' : '#2563eb',
              width: '80%',
            }}
          />
          <div
            className="rounded"
            style={{
              height: '4px',
              backgroundColor: !isTopbar && isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1',
              width: '60%',
            }}
          />
        </div>
        <div className="flex-grow-1 p-2">
          <div
            className="rounded w-100 h-100"
            style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0' }}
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
    topbarTheme,
    changeTopbarTheme,
    menu: { theme: menuTheme, size: menuSize },
    changeMenu: { theme: changeMenuTheme, size: changeMenuSize },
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
      badgeVariant: 'secondary',
      icon: 'ri:sun-line',
      iconColor: 'text-warning',
      description: 'Clean, high-clarity interface with bright backgrounds tailored for well-lit environments.',
    },
    {
      id: 'dark',
      title: 'Dark Mode',
      badge: 'Recommended',
      badgeVariant: 'primary',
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
      badgeVariant: 'primary',
      icon: 'ri:layout-left-line',
      description: 'Full 260px wide sidebar with visible labels and expandable menu trees.',
    },
    {
      id: 'condensed',
      name: 'Condensed',
      badge: 'Compact',
      badgeVariant: 'info',
      icon: 'ri:layout-left-2-line',
      description: 'Icon-only 75px mini bar maximizing canvas width for charts and tables.',
    },
    {
      id: 'hidden',
      name: 'Hidden',
      badge: 'Full Canvas',
      badgeVariant: 'warning',
      icon: 'ri:layout-line',
      description: 'Sidebar is hidden completely. Toggled anytime via the top navigation icon.',
    },
    {
      id: 'sm-hover-active',
      name: 'Small Hover Active',
      badge: 'Smart Flyout',
      badgeVariant: 'success',
      icon: 'ri:layout-3-line',
      description: 'Compact icon menu that automatically expands overlay when you hover.',
    },
    {
      id: 'sm-hover',
      name: 'Small Hover',
      badge: 'Dynamic',
      badgeVariant: 'secondary',
      icon: 'ri:layout-4-line',
      description: 'Minimalist compact menu with smooth instant hover expansion.',
    },
  ];

  const topbarOptions = [
    {
      id: 'light',
      title: 'Light Topbar',
      badge: 'Clean',
      description: 'Crisp white top navigation bar matching the content canvas.',
    },
    {
      id: 'dark',
      title: 'Dark Topbar',
      badge: 'Contrast',
      description: 'Sleek dark navigation bar creating top-level visual distinction.',
    },
  ];

  const menuThemeOptions = [
    {
      id: 'light',
      title: 'Light Sidebar',
      badge: 'Subtle',
      description: 'Soft gray navigation background with dark text and active indicators.',
    },
    {
      id: 'dark',
      title: 'Dark Sidebar',
      badge: 'High Contrast',
      description: 'Deep navy/slate sidebar with crisp contrasting menu items.',
    },
  ];

  return (
    <Container fluid className="px-3 px-md-4 py-4">
      {/* =========================================================================
          PAGE HEADER
          ========================================================================= */}
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4 pb-3 border-bottom">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <div
              className="d-flex align-items-center justify-content-center rounded-3 bg-primary text-white shadow-sm"
              style={{ width: '38px', height: '38px' }}
            >
              <IconifyIcon icon="ri:settings-5-fill" className="fs-20" />
            </div>
            <h2 className="h4 fw-bold mb-0">Settings & Appearance</h2>
            <Badge bg="success-subtle" className="text-success border border-success-subtle px-2 py-1 ms-2 d-none d-sm-inline-flex align-items-center gap-1">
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
          <div className="d-flex align-items-center gap-2">
            <div className="p-1 rounded-2 bg-primary-subtle text-primary">
              <IconifyIcon icon="ri:palette-line" className="fs-18" />
            </div>
            <div>
              <h5 className="mb-0 fw-semibold font-16">Color Scheme</h5>
              <span className="text-muted font-13">Select your preferred visual mode for the entire application</span>
            </div>
          </div>
          <Badge bg={theme === 'dark' ? 'dark' : 'light'} className={`border font-12 px-2.5 py-1 ${theme === 'dark' ? 'text-light' : 'text-dark'}`}>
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
                      ? 'border-primary shadow-sm bg-primary-subtle bg-opacity-10'
                      : 'border-light-subtle hover-border-primary'
                  }`}
                  style={{
                    cursor: 'pointer',
                    transition: 'all 0.2s ease-in-out',
                    transform: isSelected ? 'translateY(-2px)' : 'none',
                  }}
                >
                  <div className="card-body p-3 p-xl-4">
                    {/* Header inside card */}
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <IconifyIcon icon={item.icon} className={`fs-22 ${item.iconColor}`} />
                        <span className="fw-bold font-16">{item.title}</span>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <Badge bg={item.badgeVariant} className="font-11 px-2 py-0.5">
                          {item.badge}
                        </Badge>
                        <div
                          className={`rounded-circle d-flex align-items-center justify-content-center ${
                            isSelected ? 'bg-primary text-white' : 'border text-transparent'
                          }`}
                          style={{ width: '20px', height: '20px' }}
                        >
                          <IconifyIcon icon="ri:check-line" className="fs-14" />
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
          <div className="d-flex align-items-center gap-2">
            <div className="p-1 rounded-2 bg-info-subtle text-info">
              <IconifyIcon icon="ri:sidebar-unfold-line" className="fs-18" />
            </div>
            <div>
              <h5 className="mb-0 fw-semibold font-16">Sidebar & Navigation Layout</h5>
              <span className="text-muted font-13">Choose how navigation items and menu trees are displayed</span>
            </div>
          </div>
          <Badge bg="info-subtle" className="text-info border border-info-subtle font-12 px-2.5 py-1">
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
                      ? 'border-primary shadow-sm bg-primary-subtle bg-opacity-10'
                      : 'border-light-subtle'
                  }`}
                  style={{
                    cursor: 'pointer',
                    transition: 'all 0.2s ease-in-out',
                    transform: isSelected ? 'translateY(-2px)' : 'none',
                  }}
                >
                  <div className="card-body p-3">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <div className="d-flex align-items-center gap-1.5">
                        <IconifyIcon icon={opt.icon} className="fs-18 text-primary" />
                        <span className="fw-semibold font-14 text-truncate">{opt.name}</span>
                      </div>
                      <div className="d-flex align-items-center gap-1.5">
                        <Badge bg={opt.badgeVariant} className="font-10 px-1.5 py-0.5">
                          {opt.badge}
                        </Badge>
                        <div
                          className={`rounded-circle d-flex align-items-center justify-content-center ${
                            isSelected ? 'bg-primary text-white' : 'border text-transparent'
                          }`}
                          style={{ width: '18px', height: '18px' }}
                        >
                          <IconifyIcon icon="ri:check-line" className="fs-12" />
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
          SECTION 3: ACCENT COLOR PREFERENCES (Available in Light Mode)
          ========================================================================= */}
      {theme === 'light' ? (
        <div className="mb-5">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <div className="d-flex align-items-center gap-2">
              <div className="p-1 rounded-2 bg-success-subtle text-success">
                <IconifyIcon icon="ri:paint-brush-line" className="fs-18" />
              </div>
              <div>
                <h5 className="mb-0 fw-semibold font-16">Topbar & Menu Color Customization</h5>
                <span className="text-muted font-13">Fine-tune individual header and sidebar tones in light mode</span>
              </div>
            </div>
            <Badge bg="success-subtle" className="text-success border border-success-subtle font-12 px-2.5 py-1">
              Light Mode Features
            </Badge>
          </div>

          <Row className="g-4">
            {/* Topbar Color Card */}
            <Col xl={6}>
              <Card className="h-100 border">
                <Card.Header className="d-flex align-items-center justify-content-between bg-transparent border-bottom py-3">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="ri:navigation-line" className="fs-18 text-primary" />
                    <h6 className="mb-0 fw-semibold font-15">Topbar Color</h6>
                  </div>
                  <Badge bg="secondary" className="font-11">
                    Selected: {topbarTheme === 'dark' ? 'Dark' : 'Light'}
                  </Badge>
                </Card.Header>
                <Card.Body className="p-3">
                  <Row className="g-3">
                    {topbarOptions.map((opt) => {
                      const isSelected = topbarTheme === opt.id;
                      return (
                        <Col sm={6} key={opt.id}>
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              changeTopbarTheme(opt.id);
                              toast.success(`Topbar theme set to ${opt.title}`);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                changeTopbarTheme(opt.id);
                              }
                            }}
                            className={`p-2.5 rounded-3 border-2 transition-all ${
                              isSelected ? 'border-primary bg-primary-subtle bg-opacity-10 shadow-sm' : 'border-light-subtle'
                            }`}
                            style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                          >
                            <div className="d-flex align-items-center justify-content-between mb-2">
                              <span className="fw-semibold font-13">{opt.title}</span>
                              <div
                                className={`rounded-circle d-flex align-items-center justify-content-center ${
                                  isSelected ? 'bg-primary text-white' : 'border text-transparent'
                                }`}
                                style={{ width: '16px', height: '16px' }}
                              >
                                <IconifyIcon icon="ri:check-line" className="fs-10" />
                              </div>
                            </div>
                            <ColorThemeWireframe type="topbar" color={opt.id} isActive={isSelected} />
                            <p className="text-muted font-11 mb-0">{opt.description}</p>
                          </div>
                        </Col>
                      );
                    })}
                  </Row>
                </Card.Body>
              </Card>
            </Col>

            {/* Menu Color Card */}
            <Col xl={6}>
              <Card className="h-100 border">
                <Card.Header className="d-flex align-items-center justify-content-between bg-transparent border-bottom py-3">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="ri:menu-line" className="fs-18 text-primary" />
                    <h6 className="mb-0 fw-semibold font-15">Menu Color</h6>
                  </div>
                  <Badge bg="secondary" className="font-11">
                    Selected: {menuTheme === 'dark' ? 'Dark' : 'Light'}
                  </Badge>
                </Card.Header>
                <Card.Body className="p-3">
                  <Row className="g-3">
                    {menuThemeOptions.map((opt) => {
                      const isSelected = menuTheme === opt.id;
                      return (
                        <Col sm={6} key={opt.id}>
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              changeMenuTheme(opt.id);
                              toast.success(`Menu theme set to ${opt.title}`);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                changeMenuTheme(opt.id);
                              }
                            }}
                            className={`p-2.5 rounded-3 border-2 transition-all ${
                              isSelected ? 'border-primary bg-primary-subtle bg-opacity-10 shadow-sm' : 'border-light-subtle'
                            }`}
                            style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                          >
                            <div className="d-flex align-items-center justify-content-between mb-2">
                              <span className="fw-semibold font-13">{opt.title}</span>
                              <div
                                className={`rounded-circle d-flex align-items-center justify-content-center ${
                                  isSelected ? 'bg-primary text-white' : 'border text-transparent'
                                }`}
                                style={{ width: '16px', height: '16px' }}
                              >
                                <IconifyIcon icon="ri:check-line" className="fs-10" />
                              </div>
                            </div>
                            <ColorThemeWireframe type="menu" color={opt.id} isActive={isSelected} />
                            <p className="text-muted font-11 mb-0">{opt.description}</p>
                          </div>
                        </Col>
                      );
                    })}
                  </Row>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </div>
      ) : (
        <div className="mb-5">
          <Card className="border bg-body-tertiary">
            <Card.Body className="p-3 d-flex align-items-center gap-3">
              <div className="p-2 rounded-3 bg-primary-subtle text-primary">
                <IconifyIcon icon="ri:moon-clear-line" className="fs-22" />
              </div>
              <div className="flex-grow-1">
                <h6 className="mb-0 fw-semibold font-14">Dark Mode Unified Contrast Active</h6>
                <p className="text-muted font-12 mb-0">
                  Topbar and menu colors are automatically harmonized in Dark Mode for optimal contrast and eye comfort. Switch to Light Mode to customize individual topbar/sidebar tones.
                </p>
              </div>
            </Card.Body>
          </Card>
        </div>
      )}

      {/* =========================================================================
          SECTION 4: ACTIVE STATUS & PERSISTENCE INFO
          ========================================================================= */}
      <Card className="border shadow-none">
        <Card.Body className="p-4">
          <Row className="align-items-center g-3">
            <Col lg={4} md={6}>
              <div className="d-flex align-items-center gap-3">
                <div className="p-3 rounded-circle bg-primary-subtle text-primary">
                  <IconifyIcon icon="ri:shield-check-line" className="fs-24" />
                </div>
                <div>
                  <h6 className="mb-1 fw-bold font-15">Persistent Storage</h6>
                  <p className="text-muted font-12 mb-0">
                    Preferences are securely saved in browser LocalStorage and restored on every session.
                  </p>
                </div>
              </div>
            </Col>

            <Col lg={4} md={6}>
              <div className="d-flex align-items-center gap-3">
                <div className="p-3 rounded-circle bg-info-subtle text-info">
                  <IconifyIcon icon="ri:device-line" className="fs-24" />
                </div>
                <div>
                  <h6 className="mb-1 fw-bold font-15">Responsive Adaptation</h6>
                  <p className="text-muted font-12 mb-0">
                    On screens under 1140px, the navigation bar auto-collapses for an optimized mobile experience.
                  </p>
                </div>
              </div>
            </Col>

            <Col lg={4} md={12}>
              <div className="p-3 rounded-3 bg-body-tertiary border d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-muted font-11 text-uppercase fw-semibold d-block">Current Configuration</span>
                  <div className="d-flex align-items-center gap-2 mt-1">
                    <Badge bg="primary" className="font-11">{theme.toUpperCase()}</Badge>
                    <Badge bg="secondary" className="font-11">{menuSize.toUpperCase()}</Badge>
                  </div>
                </div>
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => setShowResetModal(true)}
                  className="font-12"
                >
                  <IconifyIcon icon="ri:restart-line" className="me-1" />
                  Restore
                </Button>
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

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