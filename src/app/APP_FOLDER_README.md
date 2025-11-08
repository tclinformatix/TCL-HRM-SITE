# App Folder Documentation

**Location:** `src/app`  
**Type:** Next.js 14 App Router  
**Purpose:** Main application structure with pages and API routes

---

## 📁 Folder Structure

```
src/app/
├── (admin)/              # Admin section (route group)
├── (other)/              # Other sections (route group)
├── api/                  # API routes
├── favicon.ico           # Favicon file
└── layout.jsx            # Root layout component
```

---

## 📄 Root Layout (layout.jsx)

**File:** `src/app/layout.jsx`  
**Type:** Root Layout Component  
**Purpose:** Wraps the entire application with global providers and styles

### Overview

The root layout is the top-level wrapper for all pages in the application. It provides:
- Global font configuration (Figtree)
- Splash screen on initial load
- Authentication session management
- Menu API initialization
- Global styling and providers

### Features

#### 1. Font Configuration
```javascript
const figtree = Figtree({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap'
});
```
- **Font Family:** Figtree (Google Font)
- **Weights:** 300-900
- **Display:** Swap (better performance)

#### 2. Metadata
```javascript
export const metadata = {
  title: {
    template: '%s | NEXORA',
    default: DEFAULT_PAGE_TITLE
  },
  description: 'A Fully Responsive HRM Dashboard.',
  icons: {
    icon: [{ url: '/favicon.ico' }]
  }
};
```
- **Title Template:** Dynamic page titles with " | NEXORA" suffix
- **Default Title:** From constants
- **Description:** SEO-friendly description
- **Favicon:** Static favicon support

#### 3. Splash Screen
```javascript
const splashScreenStyles = `
#splash-screen {
  position: fixed;
  top: 50%;
  left: 50%;
  background: white;
  display: flex;
  height: 100%;
  width: 100%;
  transform: translate(-50%, -50%);
  align-items: center;
  justify-content: center;
  z-index: 9999;
  opacity: 1;
  transition: all 15s linear;
  overflow: hidden;
}
...
`;
```
- **Display:** Full-screen centered logo
- **Animation:** Fade out after app loads
- **Duration:** 0.7s fade out
- **Z-index:** 9999 (above everything)

#### 4. Global Providers

**AppProvidersWrapper:**
- Wraps all context providers
- Manages global state
- Provides theme configuration

**SessionChecker:**
- Monitors authentication status
- Redirects unauthenticated users
- Maintains session validity
- Auto-refresh session tokens

**MenuAPIInitializer:**
- Initializes menu permissions on app startup
- Calls menu API endpoint
- Caches menu structure
- Loads user-specific menu items

#### 5. Top Loader
```javascript
<NextTopLoader color="#604ae3" showSpinner={false} />
```
- **Purpose:** Progress bar for page transitions
- **Color:** #604ae3 (brand color)
- **Spinner:** Disabled

### Component Structure

```
RootLayout
  └── <html>
      └── <head>
          ├── Splash screen styles
          └── DynamicFaviconLoader
      └── <body>
          ├── Splash screen (logo)
          ├── NextTopLoader
          └── Main content wrapper
              └── AppProvidersWrapper
                  ├── SessionChecker
                  ├── MenuAPIInitializer
                  └── {children} (page content)
```

### Styling

**Global Styles:**
- `@/assets/scss/app.scss` - Main stylesheet
- Figtree font applied to body
- Splash screen animations

### Props

| Prop | Type | Description |
|------|------|-------------|
| children | ReactNode | Page content to be rendered |

### Usage

This layout is automatically applied to all pages. No manual import needed.

```jsx
// Any page in app/
export default function MyPage() {
  return <div>Content</div>;
}
// Automatically wrapped by RootLayout
```

### Key Components

#### DynamicFaviconLoader
- **Purpose:** Load favicon dynamically
- **Location:** `@/components/DynamicFaviconLoader`
- **When:** Loaded in <head>

#### SessionChecker
- **Purpose:** Monitor and validate user session
- **Location:** `@/components/SessionChecker`
- **Features:**
  - Auto-redirect on session expiry
  - Silent token refresh
  - Session state monitoring

#### MenuAPIInitializer
- **Purpose:** Initialize menu permissions system
- **Location:** `@/components/MenuAPIInitializer`
- **Features:**
  - Fetch menu structure from API
  - Cache menu items
  - Filter based on permissions

### Initialization Flow

```
App Starts
    ↓
RootLayout Mounts
    ↓
Splash Screen Shows
    ↓
Providers Initialize
    ↓
SessionChecker Validates Auth
    ↓
MenuAPIInitializer Fetches Menu
    ↓
Page Content Renders
    ↓
Splash Screen Fades Out
```

### Performance

- **Font Loading:** Optimized with display:swap
- **Image:** Logo uses Next.js Image with priority
- **CSS-in-JS:** Inline critical splash styles
- **Lazy Loading:** Components load as needed

### Browser Support

- Modern browsers (ES6+)
- Next.js 14 compatible
- CSS animations support required

### Related Components

- [AppProvidersWrapper](../components/wrappers/AppProvidersWrapper.jsx)
- [SessionChecker](../components/SessionChecker.jsx)
- [MenuAPIInitializer](../components/MenuAPIInitializer.jsx)

### Code Example

```jsx
/**
 * Root Layout Component
 * 
 * Global layout wrapper for the entire NEXORA HRM application.
 * Provides authentication, theming, and global state management.
 * 
 * @component
 * @param {Object} props
 * @param {ReactNode} props.children - Page content
 * 
 * @example
 * // Automatically applied to all pages
 * // app/dashboard/page.jsx
 * export default function Dashboard() {
 *   return <div>Dashboard Content</div>;
 * }
 */
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <style suppressHydrationWarning>{splashScreenStyles}</style>
        <DynamicFaviconLoader />
      </head>
      <body className={figtree.className}>
        <div id="splash-screen">
          <Image alt="Logo" height={80} src={logoDark} priority />
        </div>
        <NextTopLoader color="#604ae3" showSpinner={false} />
        <div id="__next_splash">
          <AppProvidersWrapper>
            <SessionChecker />
            <MenuAPIInitializer />
            {children}
          </AppProvidersWrapper>
        </div>
      </body>
    </html>
  );
}
```

---

## 📂 Route Groups

### (admin) Folder

**Purpose:** Admin-protected routes  
**Structure:** Route group (not in URL)  
**Access:** Requires authentication

Contains:
- Dashboard pages
- Employee management
- Attendance tracking
- Leave management
- Payroll
- Salary

**Layout:** `src/app/(admin)/layout.jsx`  
**Features:**
- Sidebar navigation
- Top bar with user menu
- Footer
- Auth protection wrapper

### (other) Folder

**Purpose:** Other application sections  
**Structure:** Route group (not in URL)  
**Access:** Varies by page

Contains:
- Authentication pages (login, signup)
- Password reset
- Email verification
- Error pages

---

## 🎨 Styling

### Global Styles
- **File:** `@/assets/scss/app.scss`
- **Applied:** Root level
- **Scope:** Entire application

### Font Configuration
- **Family:** Figtree (Google Fonts)
- **Weights:** 300, 400, 500, 600, 700, 800, 900
- **Optimization:** font-display: swap

### CSS Variables
Available globally:
```css
--primary-color: #604ae3;
--font-family: 'Figtree', sans-serif;
```

---

## 🔧 Configuration

### Environment Variables
None required for layout itself.

### Constants
```javascript
import { DEFAULT_PAGE_TITLE } from '@/context/constants';
```

### Assets
```javascript
import logoDark from '@/assets/images/logo-dark.png';
import '@/assets/scss/app.scss';
```

---

## 🚨 Error Handling

### Missing Components
If any wrapper component fails:
- App may not initialize properly
- Check console for errors
- Verify all imports exist

### Session Issues
- Handled by SessionChecker
- Auto-redirect to login
- Error toasts for user feedback

### Menu API Failures
- Graceful degradation
- Default menu shown
- Retry mechanism in place

