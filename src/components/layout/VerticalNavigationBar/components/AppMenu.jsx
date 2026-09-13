'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { findAllParent, findMenuItem, getMenuItemFromURL } from '@/helpers/Menu'
import clsx from 'clsx'
import { usePathname } from 'next/navigation'
import { Fragment, useCallback, useEffect, useState, useRef } from 'react'
import { Collapse } from 'react-bootstrap'

// Helper to render nav text. Global automatic split:
// - If `item.forceTwoLines === true` => force break
// - If `item.forceTwoLines === false` => don't break
// - Otherwise, if label length > threshold, auto split at nearest space
const renderNavText = (label, key, item = {}) => {
  if (!label) return null

  const shouldForce = item.forceTwoLines === true
  const shouldPrevent = item.forceTwoLines === false

  const THRESHOLD = 20 // characters; adjust as needed

  const needsAuto = !shouldPrevent && label.length > THRESHOLD

  if (shouldForce || needsAuto) {
    // split at nearest space around middle
    const mid = Math.floor(label.length / 2)
    let splitIndex = label.indexOf(' ', mid)
    if (splitIndex === -1) splitIndex = label.lastIndexOf(' ', mid)
    if (splitIndex === -1) splitIndex = mid // no space found

    const part1 = label.slice(0, splitIndex).trim()
    const part2 = label.slice(splitIndex).trim()

    if (part2.length === 0) return <span className="nav-text">{label}</span>

    return (
      <span className="nav-text">
        {part1}
        <br />
        {part2}
      </span>
    )
  }

  return <span className="nav-text">{label}</span>
}

import ReactDOM from 'react-dom'
import Link from 'next/link'

const MenuItemWithChildren = ({ item, className, linkClassName, subMenuClassName, activeMenuItems, toggleMenu }) => {
  const [open, setOpen] = useState(activeMenuItems.includes(item.key))
  const [isFlyoutOpen, setIsFlyoutOpen] = useState(false)
  const [flyoutStyle, setFlyoutStyle] = useState(null)
  const itemRef = useRef(null)
  const flyoutRef = useRef(null)
  const pathname = usePathname()

  const isCondensed = typeof document !== 'undefined' && document.documentElement.getAttribute('data-menu-size') === 'condensed'

  useEffect(() => {
    setOpen(activeMenuItems.includes(item.key))
  }, [activeMenuItems, item.key])

  // Automatically close flyout on route navigation
  useEffect(() => {
    setIsFlyoutOpen(false)
  }, [pathname])

  // Close flyout when clicking outside
  useEffect(() => {
    if (!isCondensed || !isFlyoutOpen) return

    const handleOutsideClick = (e) => {
      if (
        itemRef.current &&
        !itemRef.current.contains(e.target) &&
        flyoutRef.current &&
        !flyoutRef.current.contains(e.target)
      ) {
        setIsFlyoutOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [isCondensed, isFlyoutOpen])

  const updateFlyoutPosition = () => {
    if (!itemRef.current) return

    const rect = itemRef.current.getBoundingClientRect()
    const navEl = itemRef.current.closest('.main-nav')
    const navRect = navEl ? navEl.getBoundingClientRect() : null
    const leftPos = navRect ? navRect.right : rect.right

    const PADDING = 12
    const itemCount = item.children?.length || 1
    const estimatedHeight = itemCount * 38 + 52
    const windowHeight = window.innerHeight

    let topPos = rect.top
    if (rect.top + estimatedHeight + PADDING > windowHeight) {
      topPos = Math.max(PADDING, windowHeight - estimatedHeight - PADDING)
    }

    const availableHeight = windowHeight - topPos - PADDING

    setFlyoutStyle({
      position: 'fixed',
      left: `${leftPos + 2}px`,
      top: `${topPos}px`,
      maxHeight: `${availableHeight}px`,
      zIndex: 9999,
      minWidth: '240px',
      maxWidth: '290px',
      display: 'flex',
      flexDirection: 'column',
    })
  }

  const toggleMenuItem = (e) => {
    e.preventDefault()
    if (isCondensed) {
      if (!isFlyoutOpen) {
        updateFlyoutPosition()
        setIsFlyoutOpen(true)
      } else {
        setIsFlyoutOpen(false)
      }
      return false
    }

    const status = !open
    setOpen(status)
    if (toggleMenu) toggleMenu(item, status)
    return false
  }

  const getActiveClass = useCallback(
    (item) => {
      return activeMenuItems?.includes(item.key) ? 'active' : ''
    },
    [activeMenuItems],
  )

  return (
    <li
      ref={itemRef}
      className={clsx(className, { 'flyout-active': isCondensed && isFlyoutOpen })}
    >
      <div onClick={toggleMenuItem} aria-expanded={open} role="button" className={clsx(linkClassName)} title={item.label}>
        {item.icon && (
          <span className="nav-icon">
            <IconifyIcon icon={item.icon} />
          </span>
        )}
        {renderNavText(item.label, item.key, item)}
        {!item.badge ? (
          <IconifyIcon icon="bx:chevron-down" className="menu-arrow ms-auto" />
        ) : (
          <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>{item.badge.text}</span>
        )}
      </div>

      {/* Standard sidebar collapse for normal full-width sidebar */}
      {!isCondensed && (
        <Collapse in={open}>
          <div>
            <ul className={clsx(subMenuClassName)}>
              <li className="menu-flyout-title d-none">{item.label}</li>
              {(item.children || []).map((child, idx) => {
                return (
                  <Fragment key={child.key + idx}>
                    {child.children ? (
                      <MenuItemWithChildren
                        item={child}
                        linkClassName={clsx('nav-link', getActiveClass(child))}
                        activeMenuItems={activeMenuItems}
                        className="sub-nav-item"
                        subMenuClassName="nav sub-navbar-nav"
                        toggleMenu={toggleMenu}
                      />
                    ) : (
                      <MenuItem item={child} className="sub-nav-item" linkClassName={clsx('sub-nav-link', getActiveClass(child))} />
                    )}
                  </Fragment>
                )
              })}
            </ul>
          </div>
        </Collapse>
      )}

      {/* Portal-rendered Flyout for condensed sidebar (onClick triggered) */}
      {isCondensed && isFlyoutOpen && flyoutStyle && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div
          ref={flyoutRef}
          style={flyoutStyle}
          className="condensed-flyout-portal"
          onClick={() => setIsFlyoutOpen(false)}
        >
          <ul className={clsx(subMenuClassName, 'condensed-flyout-menu flex-column')} onClick={(e) => e.stopPropagation()}>
            <li className="menu-flyout-title">{item.label}</li>
            {(item.children || []).map((child, idx) => {
              return (
                <Fragment key={child.key + idx}>
                  {child.children ? (
                    <MenuItemWithChildren
                      item={child}
                      linkClassName={clsx('nav-link', getActiveClass(child))}
                      activeMenuItems={activeMenuItems}
                      className="sub-nav-item"
                      subMenuClassName="nav sub-navbar-nav"
                      toggleMenu={toggleMenu}
                    />
                  ) : (
                    <MenuItem item={child} className="sub-nav-item" linkClassName={clsx('sub-nav-link', getActiveClass(child))} />
                  )}
                </Fragment>
              )
            })}
          </ul>
        </div>,
        document.body,
      )}
    </li>
  )
}

const MenuItem = ({ item, className, linkClassName }) => {
  const [isHovered, setIsHovered] = useState(false)
  const [tooltipPos, setTooltipPos] = useState(null)
  const itemRef = useRef(null)

  const isSubNavItem = Boolean(className?.includes('sub-nav-item'))
  const isCondensed = typeof document !== 'undefined' && document.documentElement.getAttribute('data-menu-size') === 'condensed'

  const handleMouseEnter = () => {
    if (isCondensed && !isSubNavItem && itemRef.current) {
      const rect = itemRef.current.getBoundingClientRect()
      setTooltipPos({
        position: 'fixed',
        left: `${rect.right + 10}px`,
        top: `${rect.top + rect.height / 2}px`,
        transform: 'translateY(-50%)',
        zIndex: 9999,
        background: '#1e293b',
        color: '#ffffff',
        padding: '6px 12px',
        borderRadius: '6px',
        fontSize: '12px',
        fontWeight: 500,
        whiteSpace: 'nowrap',
        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.22)',
        pointerEvents: 'none',
      })
      setIsHovered(true)
    }
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    setTooltipPos(null)
  }

  return (
    <li
      ref={itemRef}
      className={className}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <MenuItemLink item={item} className={linkClassName} />
      {isCondensed && !isSubNavItem && isHovered && tooltipPos && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div style={tooltipPos} className="condensed-item-tooltip">
          {item.label}
        </div>,
        document.body,
      )}
    </li>
  )
}

const MenuItemLink = ({ item, className }) => {
  const isSubLink = Boolean(className?.includes('sub-nav-link'))

  // For external links, use default anchor tag behavior
  if (item.target === '_blank' || item.url?.startsWith('http')) {
    return (
      <a
        href={item.url ?? ''}
        target={item.target}
        className={clsx(className, { disabled: item.isDisabled })}
        rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
        title={isSubLink ? undefined : item.label}>
        {item.icon && (
          <span className="nav-icon">
            <IconifyIcon icon={item.icon} />
          </span>
        )}
        {renderNavText(item.label, item.key, item)}
        {item.badge && <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>{item.badge.text}</span>}
      </a>
    )
  }

  // For internal navigation, use Next.js Link component to enable fast SPA client-side navigation without full-page reloads.
  // We set prefetch={false} to avoid excessive _rsc fetches for all links in the viewport.
  return (
    <Link
      href={item.url ?? '#'}
      className={clsx(className, { disabled: item.isDisabled })}
      role="menuitem"
      title={isSubLink ? undefined : item.label}
      prefetch={false}>
      {item.icon && (
        <span className="nav-icon">
          <IconifyIcon icon={item.icon} />
        </span>
      )}
      {renderNavText(item.label, item.key, item)}
      {item.badge && <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>{item.badge.text}</span>}
    </Link>
  )
}

const AppMenu = ({ menuItems }) => {
  const pathname = usePathname()

  // Initialize from sessionStorage to maintain state across full reloads
  const [activeMenuItems, setActiveMenuItems] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem('activeMenuItems')
        return saved ? JSON.parse(saved) : []
      } catch (e) {
        return []
      }
    }
    return []
  })

  // Sync activeMenuItems to sessionStorage whenever it changes
  useEffect(() => {
    try {
      sessionStorage.setItem('activeMenuItems', JSON.stringify(activeMenuItems))
    } catch (e) {}
  }, [activeMenuItems])

  const toggleMenu = useCallback(
    (menuItem, show) => {
      if (menuItems) {
        let newActiveItems
        if (show) {
          newActiveItems = [menuItem.key, ...findAllParent(menuItems, menuItem)]
        } else {
          newActiveItems = activeMenuItems.filter((key) => key !== menuItem.key)
        }
        setActiveMenuItems(newActiveItems)
      }
    },
    [menuItems, activeMenuItems],
  )

  const getActiveClass = useCallback(
    (item) => {
      return activeMenuItems?.includes(item.key) ? 'active' : ''
    },
    [activeMenuItems],
  )

  // Smooth scroll utility function
  const scrollToActiveItem = useCallback((trimmedURL) => {
    setTimeout(() => {
      const activatedItem = document.querySelector(`#leftside-menu-container .simplebar-content a[href="${trimmedURL}"]`)
      if (activatedItem) {
        const simplebarContent = document.querySelector('#leftside-menu-container .simplebar-content-wrapper')
        if (simplebarContent) {
          const offset = activatedItem.offsetTop - window.innerHeight * 0.4

          // Simple scroll animation
          const easeInOutQuad = (t, b, c, d) => {
            t /= d / 2
            if (t < 1) return (c / 2) * t * t + b
            t--
            return (-c / 2) * (t * (t - 2) - 1) + b
          }

          const start = simplebarContent.scrollTop
          const change = offset - start
          const duration = 600
          const increment = 20
          let currentTime = 0

          const animateScroll = function () {
            currentTime += increment
            const val = easeInOutQuad(currentTime, start, change, duration)
            simplebarContent.scrollTop = val
            if (currentTime < duration) {
              setTimeout(animateScroll, increment)
            }
          }
          animateScroll()
        }
      }
    }, 400)
  }, [])

  // Update active menu items when URL path changes
  useEffect(() => {
    // Skip if no menu items
    if (!menuItems || menuItems.length === 0) {
      return
    }

    // Clean the pathname for comparison
    const trimmedURL = pathname?.replace(/\/+$/, '') || '/'

    try {
      const matchingMenuItem = getMenuItemFromURL(menuItems, trimmedURL)

      if (matchingMenuItem) {
        const activeMt = findMenuItem(menuItems, matchingMenuItem.key)
        if (activeMt) {
          const newActiveItems = [activeMt.key, ...findAllParent(menuItems, activeMt)]
          setActiveMenuItems(newActiveItems)

          // Scroll to active item
          scrollToActiveItem(trimmedURL)
        }
      } else {
        // Fallback: if it doesn't match any menu prefix, keep last active selection from sessionStorage
        try {
          const saved = sessionStorage.getItem('activeMenuItems')
          if (saved) {
            const parsed = JSON.parse(saved)
            if (parsed && parsed.length > 0) {
              setActiveMenuItems(parsed)
            }
          }
        } catch (e) {}
      }
    } catch (error) {
      // Restore on error as well
      try {
        const saved = sessionStorage.getItem('activeMenuItems')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed && parsed.length > 0) {
            setActiveMenuItems(parsed)
          }
        }
      } catch (e) {}
    }
  }, [pathname, menuItems, scrollToActiveItem])

  return (
    <ul className="navbar-nav" id="navbar-nav">
      {(menuItems || []).map((item, idx) => {
        return (
          <Fragment key={item.key + idx}>
            {item.isTitle ? (
              <li className={clsx('menu-title')}>{item.label}</li>
            ) : (
              <>
                {item.children ? (
                  <MenuItemWithChildren
                    item={item}
                    toggleMenu={toggleMenu}
                    className="nav-item"
                    linkClassName={clsx('nav-link menu-arrow', getActiveClass(item))}
                    subMenuClassName="nav sub-navbar-nav"
                    activeMenuItems={activeMenuItems}
                  />
                ) : (
                  <MenuItem item={item} linkClassName={clsx('nav-link', getActiveClass(item))} className="nav-item" />
                )}
              </>
            )}
          </Fragment>
        )
      })}
    </ul>
  )
}

export default AppMenu
