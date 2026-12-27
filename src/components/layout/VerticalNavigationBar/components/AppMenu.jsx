'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import {
  findAllParent,
  resolveActiveModuleContext,
} from '@/helpers/Menu'
import { useLayoutContext } from '@/context/useLayoutContext'
import clsx from 'clsx'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Collapse } from 'react-bootstrap'
import ReactDOM from 'react-dom'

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
    const mid = Math.floor(label.length / 2)
    let splitIndex = label.indexOf(' ', mid)
    if (splitIndex === -1) splitIndex = label.lastIndexOf(' ', mid)
    if (splitIndex === -1) splitIndex = mid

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

/**
 * Expandable submenu item:
 * - Standard sidebar: Bootstrap Collapse accordion
 * - Condensed sidebar: portal-rendered flyout menu triggered on click
 */
const MenuItemWithChildren = ({
  item,
  className,
  linkClassName,
  subMenuClassName,
  activeMenuItems,
  openMenuItems,
  toggleMenu,
  isCondensed,
}) => {
  const [open, setOpen] = useState(openMenuItems?.includes(item.key) ?? false)
  const [isFlyoutOpen, setIsFlyoutOpen] = useState(false)
  const [flyoutStyle, setFlyoutStyle] = useState(null)
  const itemRef = useRef(null)
  const flyoutRef = useRef(null)
  const pathname = usePathname()

  useEffect(() => {
    setOpen(openMenuItems?.includes(item.key) ?? false)
  }, [openMenuItems, item.key])

  // Automatically close flyout on route navigation
  useEffect(() => {
    setIsFlyoutOpen(false)
  }, [pathname])

  // Close flyout when switching out of condensed mode
  useEffect(() => {
    if (!isCondensed) {
      setIsFlyoutOpen(false)
    }
  }, [isCondensed])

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
    (menuNode) => (activeMenuItems?.includes(menuNode.key) ? 'active' : ''),
    [activeMenuItems]
  )

  return (
    <li
      ref={itemRef}
      className={clsx(className, { 'flyout-active': isCondensed && isFlyoutOpen })}
    >
      <div
        onClick={toggleMenuItem}
        aria-expanded={open}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            toggleMenuItem(e)
          }
        }}
        className={clsx(linkClassName)}
        title={item.label}
      >
        {item.icon && (
          <span className="nav-icon">
            <IconifyIcon icon={item.icon} />
          </span>
        )}
        {renderNavText(item.label, item.key, item)}
        {!item.badge ? (
          <IconifyIcon icon="bx:chevron-down" className="menu-arrow ms-auto" />
        ) : (
          <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>
            {item.badge.text}
          </span>
        )}
      </div>

      {/* Standard sidebar collapse for normal full-width sidebar */}
      {!isCondensed && (
        <Collapse in={open}>
          <div>
            <ul className={clsx(subMenuClassName)}>
              <li className="menu-flyout-title d-none">{item.label}</li>
              {(item.children || []).map((child, idx) => (
                <Fragment key={child.key + idx}>
                  {child.children ? (
                    <MenuItemWithChildren
                      item={child}
                      linkClassName={clsx('nav-link', getActiveClass(child))}
                      activeMenuItems={activeMenuItems}
                      openMenuItems={openMenuItems}
                      className="sub-nav-item"
                      subMenuClassName="nav sub-navbar-nav"
                      toggleMenu={toggleMenu}
                      isCondensed={false}
                    />
                  ) : (
                    <MenuItem
                      item={child}
                      className="sub-nav-item"
                      linkClassName={clsx('sub-nav-link', getActiveClass(child))}
                      isCondensed={false}
                    />
                  )}
                </Fragment>
              ))}
            </ul>
          </div>
        </Collapse>
      )}

      {/* Portal-rendered Flyout for condensed sidebar (onClick triggered) */}
      {isCondensed &&
        isFlyoutOpen &&
        flyoutStyle &&
        typeof document !== 'undefined' &&
        ReactDOM.createPortal(
          <div
            ref={flyoutRef}
            style={flyoutStyle}
            className="condensed-flyout-portal"
            onClick={() => setIsFlyoutOpen(false)}
          >
            <ul
              className={clsx(subMenuClassName, 'condensed-flyout-menu flex-column')}
              onClick={(e) => e.stopPropagation()}
            >
              <li className="menu-flyout-title">{item.label}</li>
              {(item.children || []).map((child, idx) => (
                <Fragment key={child.key + idx}>
                  {child.children ? (
                    <MenuItemWithChildren
                      item={child}
                      linkClassName={clsx('nav-link', getActiveClass(child))}
                      activeMenuItems={activeMenuItems}
                      openMenuItems={openMenuItems}
                      className="sub-nav-item"
                      subMenuClassName="nav sub-navbar-nav"
                      toggleMenu={toggleMenu}
                      isCondensed={false}
                    />
                  ) : (
                    <MenuItem
                      item={child}
                      className="sub-nav-item"
                      linkClassName={clsx('sub-nav-link', getActiveClass(child))}
                      isCondensed={false}
                    />
                  )}
                </Fragment>
              ))}
            </ul>
          </div>,
          document.body
        )}
    </li>
  )
}

const MenuItem = ({ item, hrefOverride, className, linkClassName, isCondensed }) => {
  const [isHovered, setIsHovered] = useState(false)
  const [tooltipPos, setTooltipPos] = useState(null)
  const itemRef = useRef(null)

  const isSubNavItem = Boolean(className?.includes('sub-nav-item'))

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
      <MenuItemLink item={item} hrefOverride={hrefOverride} className={linkClassName} />
      {isCondensed &&
        !isSubNavItem &&
        isHovered &&
        tooltipPos &&
        typeof document !== 'undefined' &&
        ReactDOM.createPortal(
          <div style={tooltipPos} className="condensed-item-tooltip">
            {item.label}
          </div>,
          document.body
        )}
    </li>
  )
}

const MenuItemLink = ({ item, hrefOverride, className }) => {
  const isSubLink = Boolean(className?.includes('sub-nav-link'))
  const targetUrl = hrefOverride ?? item.url ?? '#'

  if (item.target === '_blank' || targetUrl.startsWith('http')) {
    return (
      <a
        href={targetUrl}
        target={item.target}
        className={clsx(className, { disabled: item.isDisabled })}
        rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
        title={isSubLink ? undefined : item.label}
      >
        {item.icon && (
          <span className="nav-icon">
            <IconifyIcon icon={item.icon} />
          </span>
        )}
        {renderNavText(item.label, item.key, item)}
        {item.badge && (
          <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>
            {item.badge.text}
          </span>
        )}
      </a>
    )
  }

  return (
    <Link
      href={targetUrl}
      className={clsx(className, { disabled: item.isDisabled })}
      role="menuitem"
      title={isSubLink ? undefined : item.label}
      prefetch={false}
    >
      {item.icon && (
        <span className="nav-icon">
          <IconifyIcon icon={item.icon} />
        </span>
      )}
      {renderNavText(item.label, item.key, item)}
      {item.badge && (
        <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>
          {item.badge.text}
        </span>
      )}
    </Link>
  )
}

const AppMenu = ({ menuItems }) => {
  const pathname = usePathname()
  const { activeMenuSize } = useLayoutContext()

  const isCondensed = activeMenuSize === 'condensed'

  // Resolve active module + leaf item deterministically from pathname
  const activeContext = useMemo(
    () => resolveActiveModuleContext(menuItems, pathname),
    [menuItems, pathname]
  )

  const activeMenuItems = useMemo(() => {
    const keys = []
    if (activeContext.activeItem?.key) {
      keys.push(activeContext.activeItem.key)
      keys.push(...findAllParent(menuItems, activeContext.activeItem))
    }
    if (activeContext.activeGroup?.key && !keys.includes(activeContext.activeGroup.key)) {
      keys.push(activeContext.activeGroup.key)
    }
    return Array.from(new Set(keys))
  }, [menuItems, activeContext])

  // Track expanded accordion keys independently from active route state
  const [openMenuItems, setOpenMenuItems] = useState([])

  useEffect(() => {
    try {
      const saved =
        sessionStorage.getItem('openMenuItems') ||
        sessionStorage.getItem('activeMenuItems')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setOpenMenuItems((prev) => Array.from(new Set([...parsed, ...prev])))
        }
      }
    } catch {
      // Ignore storage failures in private browsing
    }
  }, [])

  // Sync openMenuItems and activeMenuItems to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem('openMenuItems', JSON.stringify(openMenuItems))
      sessionStorage.setItem('activeMenuItems', JSON.stringify(activeMenuItems))
    } catch {
      // Ignore storage failures in private browsing
    }
  }, [openMenuItems, activeMenuItems])

  // Smooth scroll active item into view in sidebar
  const scrollToActiveItem = useCallback((trimmedURL) => {
    setTimeout(() => {
      const activatedItem =
        document.querySelector(
          `#leftside-menu-container .simplebar-content a[href="${trimmedURL}"]`
        ) ||
        document.querySelector(
          '#leftside-menu-container .simplebar-content a.sub-nav-link.active, #leftside-menu-container .simplebar-content a.nav-link.active'
        )
      if (activatedItem) {
        const simplebarContent = document.querySelector(
          '#leftside-menu-container .simplebar-content-wrapper'
        )
        if (simplebarContent) {
          const offset = Math.max(0, activatedItem.offsetTop - window.innerHeight * 0.4)
          const easeInOutQuad = (t, b, c, d) => {
            t /= d / 2
            if (t < 1) return (c / 2) * t * t + b
            t--
            return (-c / 2) * (t * (t - 2) - 1) + b
          }

          const start = simplebarContent.scrollTop
          const change = offset - start
          if (Math.abs(change) < 24) return
          const duration = 600
          const increment = 20
          let currentTime = 0

          const animateScroll = function () {
            currentTime += increment
            simplebarContent.scrollTop = easeInOutQuad(currentTime, start, change, duration)
            if (currentTime < duration) {
              setTimeout(animateScroll, increment)
            }
          }
          animateScroll()
        }
      }
    }, 400)
  }, [])

  // Whenever the active route changes, ensure its parent accordions are opened
  useEffect(() => {
    if (activeMenuItems.length > 0) {
      setOpenMenuItems((prevOpen) => Array.from(new Set([...prevOpen, ...activeMenuItems])))
      const trimmedURL = pathname?.replace(/\/+$/, '') || '/'
      scrollToActiveItem(trimmedURL)
    }
  }, [activeMenuItems, pathname, scrollToActiveItem])

  // Toggle accordion open/closed state independently without erasing active route keys
  const toggleMenu = useCallback(
    (menuItem, show) => {
      setOpenMenuItems((prevOpen) => {
        if (show) {
          const toAdd = [menuItem.key, ...findAllParent(menuItems, menuItem)]
          return Array.from(new Set([...prevOpen, ...toAdd]))
        }
        return prevOpen.filter((key) => key !== menuItem.key)
      })
    },
    [menuItems]
  )

  const getActiveClass = useCallback(
    (item) => (activeMenuItems?.includes(item.key) ? 'active' : ''),
    [activeMenuItems]
  )

  return (
    <ul className="navbar-nav" id="navbar-nav">
      {(menuItems || []).map((item, idx) => (
        <Fragment key={item.key + idx}>
          {item.isTitle ? (
            <li className={clsx('menu-title')}>{item.label}</li>
          ) : item.children && item.children.length > 0 ? (
            <MenuItemWithChildren
              item={item}
              toggleMenu={toggleMenu}
              className="nav-item"
              linkClassName={clsx('nav-link menu-arrow', getActiveClass(item))}
              subMenuClassName="nav sub-navbar-nav"
              activeMenuItems={activeMenuItems}
              openMenuItems={openMenuItems}
              isCondensed={isCondensed}
            />
          ) : (
            <MenuItem
              item={item}
              linkClassName={clsx('nav-link', getActiveClass(item))}
              className="nav-item"
              isCondensed={isCondensed}
            />
          )}
        </Fragment>
      ))}
    </ul>
  )
}

export default AppMenu
