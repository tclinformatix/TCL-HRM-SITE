# API Folder Documentation

**Location:** `src/app/api`  
**Type:** Next.js API Routes  
**Purpose:** Backend API endpoints for the HRM application

---

## 📁 Folder Structure

```
src/app/api/
├── auth/
│   └── [...nextauth]/
│       ├── options.js      # NextAuth configuration
│       └── route.js        # NextAuth handler
│
└── menu-initialize/
    └── route.js            # Menu initialization API
```

---

## 🔐 Authentication API

### Directory: `api/auth/[...nextauth]/`

NextAuth.js catch-all route for handling all authentication operations.

---

## 📄 options.js - Authentication Configuration

**File:** `src/app/api/auth/[...nextauth]/options.js`  
**Purpose:** NextAuth.js configuration and authentication logic

### Overview

Configures NextAuth.js for credential-based authentication with JWT strategy.
Currently uses fake users for demo purposes but can be extended to connect to a real database.

### Configuration

#### Fake Users (Demo Data)

```javascript
export const fakeUsers = [{
    id: '1',
    email: 'user@demo.com',
    username: 'demo_user',
    password: '123456',
    firstName: 'Demo',
    lastName: 'User',
    role: 'Admin',
    token: 'eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...'
}];
```

**Demo Credentials:**
- Email: `user@demo.com`
- Password: `123456`
- Role: `Admin`

**⚠️ Security Note:** This is for demo only. In production:
- Remove fake users
- Connect to real database
- Hash passwords (bcrypt)
- Validate against DB records

---

### Provider Configuration

#### Credentials Provider

```javascript
CredentialsProvider({
    name: 'credentials',
    credentials: {
        email: {
            label: 'Email:',
            type: 'text',
            placeholder: 'Enter your username'
        },
        password: {
            label: 'Password',
            type: 'password'
        }
    },
    async authorize(credentials, req) {
        // Validate credentials
        const filteredUser = fakeUsers.find(user => {
            return user.email === credentials?.email && 
                   user.password === credentials?.password;
        });
        
        if (filteredUser) {
            return filteredUser;
        } else {
            throw new Error('Email or Password is not valid');
        }
    }
})
```

**Features:**
- Email/password authentication
- Custom validation logic
- Error handling for invalid credentials

**Production Implementation:**
```javascript
async authorize(credentials, req) {
    // Connect to database
    const user = await db.user.findUnique({
        where: { email: credentials.email }
    });
    
    // Verify password
    const isValid = await bcrypt.compare(
        credentials.password,
        user.hashedPassword
    );
    
    if (isValid) {
        return {
            id: user.id,
            email: user.email,
            // ... other user data
        };
    }
    
    throw new Error('Invalid credentials');
}
```

---

### NextAuth Options

#### Secret Key

```javascript
secret: 'kvwLrfri/MBznUCofIoRH9+NvGu6GqvVdqO3mor1GuA='
```

**⚠️ Important:** 
- Change this in production
- Use environment variable: `process.env.NEXTAUTH_SECRET`
- Generate secure random string

**Generate New Secret:**
```bash
openssl rand -base64 32
```

---

#### Custom Pages

```javascript
pages: {
    signIn: '/auth/sign-in'
}
```

**Custom Pages Configured:**
- **Sign In:** `/auth/sign-in` (custom login page)

**Other Available Pages:**
- `signOut`: Custom sign out page
- `error`: Custom error page
- `verifyRequest`: Email verification page
- `newUser`: New user welcome page

---

### Callbacks

#### 1. signIn Callback

```javascript
async signIn({ user, account, profile, email, credentials }) {
    return true;
}
```

**Purpose:** Control who can sign in  
**Current:** Allows all authenticated users  
**Use Cases:**
- Email verification check
- Account status verification
- IP whitelist
- Two-factor authentication

**Example - Email Verification:**
```javascript
async signIn({ user }) {
    if (!user.emailVerified) {
        return '/auth/verify-email';
    }
    return true;
}
```

---

#### 2. JWT Callback

```javascript
async jwt({ token, user, account }) {
    if (user) {
        token.id = user.id;
        token.email = user.email;
        token.firstName = user.firstName;
        token.lastName = user.lastName;
        token.role = user.role;
        token.username = user.username;
    }
    return token;
}
```

**Purpose:** Add custom data to JWT token  
**When Called:** On sign in and token refresh  
**Data Added:**
- User ID
- Email
- First name
- Last name
- Role (for permissions)
- Username

**Token Structure:**
```javascript
{
  id: '1',
  email: 'user@demo.com',
  firstName: 'Demo',
  lastName: 'User',
  role: 'Admin',
  username: 'demo_user',
  iat: 1704567890,
  exp: 1704740690
}
```

---

#### 3. Session Callback

```javascript
async session({ session, token }) {
    if (token) {
        session.user = {
            id: token.id,
            email: token.email,
            name: `${token.firstName} ${token.lastName}`,
            firstName: token.firstName,
            lastName: token.lastName,
            role: token.role,
            username: token.username
        };
    }
    return session;
}
```

**Purpose:** Pass token data to client-side session  
**When Called:** On every session check  
**Session Object:**
```javascript
{
  user: {
    id: '1',
    email: 'user@demo.com',
    name: 'Demo User',
    firstName: 'Demo',
    lastName: 'User',
    role: 'Admin',
    username: 'demo_user'
  },
  expires: '2025-01-17T00:00:00.000Z'
}
```

**Client Usage:**
```javascript
import { useSession } from 'next-auth/react';

function Component() {
  const { data: session } = useSession();
  
  console.log(session.user.name);    // "Demo User"
  console.log(session.user.role);     // "Admin"
  console.log(session.user.email);    // "user@demo.com"
}
```

---

### Session Configuration

```javascript
session: {
    strategy: 'jwt',
    maxAge: 2 * 24 * 60 * 60 * 1000,  // 2 days
    updateAge: 60 * 60 * 1000,         // 1 hour
}
```

**Strategy:** JWT (stateless)  
**Max Age:** 2 days (48 hours)  
**Update Age:** Session refreshes every 1 hour

**Session Lifecycle:**
```
Login
  ↓
JWT Created (expires in 2 days)
  ↓
After 1 hour → Auto refresh
  ↓
After 2 days → Must login again
```

---

### JWT Configuration

```javascript
jwt: {
    maxAge: 2 * 24 * 60 * 60 * 1000,  // 2 days
}
```

**Must Match:** Session maxAge  
**Encryption:** Automatic (NextAuth.js)  
**Storage:** HTTP-only cookie

---

### Security Features

#### Built-in Protections
- ✅ CSRF tokens
- ✅ HTTP-only cookies
- ✅ Secure flag in production
- ✅ Same-site cookie policy
- ✅ JWT encryption

#### Recommendations
- ✅ Use HTTPS in production
- ✅ Implement rate limiting
- ✅ Add 2FA for admin accounts
- ✅ Enable email verification
- ✅ Hash passwords with bcrypt
- ✅ Implement account lockout

## 🎯 Menu Initialization API

**File:** `src/app/api/menu-initialize/route.js`  
**Purpose:** Initialize and sync menu structure with permissions system

### Overview

This API endpoint extracts the menu structure from the application and posts it to an external permissions service. It handles caching and filters out public menu items that don't need permission checks.

### Features

1. **Menu Extraction** - Extracts menu structure from MENU_ITEMS
2. **Public Items Filtering** - Excludes public pages from permission checks
3. **Server-side Caching** - Caches results for 5 minutes
4. **External API Integration** - Posts to permissions service
5. **Hierarchical Structure** - Maintains parent-child relationships

---

### Configuration

#### Public Menu Items

```javascript
const PUBLIC_MENU_ITEMS = [
    'analytics',  // Dashboard analytics
    'settings'    // Settings page
];
```

**Purpose:** Define which menu items are accessible to everyone  
**Usage:** These items skip permission API calls  
**Customization:** Add more public pages as needed

---

#### Cache Configuration

```javascript
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

let serverCache = {
    isInitialized: false,
    lastInitTime: null,
    result: null
};
```

**Duration:** 5 minutes  
**Type:** Server-side in-memory cache  
**Purpose:** Reduce redundant API calls  

---

#### API Configuration

```javascript
const API_BASE_URL = BaseURL;
```

**Endpoint:** `${API_BASE_URL}/api/service_permission/feature/bulk-create/`  
**Method:** POST  
**Purpose:** Sync menu with permissions service

---

### Functions

#### isPublicMenuItem()

```javascript
/**
 * Check if a menu item is public (accessible to everyone)
 * 
 * @param {string} menuKey - Menu item key
 * @returns {boolean} True if public
 */
const isPublicMenuItem = (menuKey) => {
    return PUBLIC_MENU_ITEMS.includes(menuKey);
};
```

**Usage:**
```javascript
isPublicMenuItem('analytics');  // true
isPublicMenuItem('employees');  // false
```

---

#### extractMenuKeys()

```javascript
/**
 * Extract menu structure excluding public items
 * 
 * @param {Array} menuItems - Menu items array
 * @param {Object} result - Accumulated result
 * @returns {Object} Menu dictionary
 */
const extractMenuKeys = (menuItems, result = {}) => {
    menuItems.forEach((item) => {
        if (item.isTitle) return;

        if (item.children && item.children.length > 0) {
            const childrenNeedingPermissions = item.children
                .filter(child => !child.isTitle && !isPublicMenuItem(child.key))
                .map(child => ({
                    key: child.key,
                    label: child.label,
                    ...(child.children && child.children.length > 0 ? {
                        children: child.children
                            .filter(grandchild => !grandchild.isTitle && !isPublicMenuItem(grandchild.key))
                            .map(grandchild => ({
                                key: grandchild.key,
                                label: grandchild.label
                            }))
                    } : {})
                }));

            if (childrenNeedingPermissions.length > 0) {
                result[item.key] = {
                    label: item.label,
                    children: childrenNeedingPermissions
                };
            }
        }
    });

    return result;
};
```

**Input:** MENU_ITEMS array  
**Output:** Hierarchical dictionary

**Example Output:**
```javascript
{
  "hr-management": {
    "label": "HR Management",
    "children": [
      {
        "key": "employees",
        "label": "Employees"
      },
      {
        "key": "departments",
        "label": "Departments"
      }
    ]
  }
}
```

---

#### postMenuToExternalAPI()

```javascript
/**
 * Post menu dictionary to external permissions API
 * 
 * @param {Object} menuDictionary - Menu structure
 * @returns {Promise<Object>} API response
 */
const postMenuToExternalAPI = async (menuDictionary) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_permission/feature/bulk-create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(menuDictionary)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        return { success: true, data: result };

    } catch (error) {
        return { success: false, error: error.message };
    }
};
```

**Request:**
```json
POST /api/service_permission/feature/bulk-create/
Content-Type: application/json

{
  "hr-management": {
    "label": "HR Management",
    "children": [...]
  }
}
```

**Success Response:**
```json
{
  "success": true,
  "data": {
    "created": 15,
    "updated": 3,
    "total": 18
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Connection refused"
}
```

---

### Endpoints

#### POST /api/menu-initialize

Initialize menu structure and post to permissions service.

**Request:**
```bash
POST /api/menu-initialize
```

**Response - Success:**
```json
{
  "success": true,
  "data": {
    "created": 15,
    "updated": 3
  },
  "message": "Menu dictionary posted successfully (excluding public items)",
  "publicItems": ["analytics", "settings"],
  "permissionItemsCount": 18
}
```

**Response - All Public:**
```json
{
  "success": true,
  "data": {
    "message": "All menu items are public, no permission checks needed"
  },
  "message": "Menu dictionary processed successfully (all public items)"
}
```

**Response - Error:**
```json
{
  "success": false,
  "error": "Failed to connect to external API",
  "message": "Failed to initialize menu API"
}
```

**Status Codes:**
- `200` - Success
- `500` - Server error

---

#### GET /api/menu-initialize

Get cache status and debugging information.

**Request:**
```bash
GET /api/menu-initialize
```

**Response:**
```json
{
  "cacheStatus": {
    "isInitialized": true,
    "lastInitTime": 1704567890000,
    "result": { ... },
    "cacheAge": 125000,
    "isExpired": false,
    "publicItems": ["analytics", "settings"],
    "publicItemsCount": 2
  }
}
```

**Cache Age:** Time since last initialization (ms)  
**Is Expired:** Whether cache is older than 5 minutes

---

### Workflow

```
App Starts
    ↓
MenuAPIInitializer Component Calls API
    ↓
POST /api/menu-initialize
    ↓
Check Cache (5 min)
    ├─ Cached → Return cached result
    └─ Not cached ↓
         ↓
    Extract Menu Structure
         ↓
    Filter Public Items
         ↓
    Post to External API
         ↓
    Cache Result
         ↓
    Return Success
```

---

### Caching Strategy

**Cache Duration:** 5 minutes  
**Cache Location:** Server memory  
**Cache Key:** N/A (single cache)

**Cache Invalidation:**
- Time-based (5 minutes)
- Server restart
- Manual clear (restart server)

**Benefits:**
- Reduces API calls
- Faster subsequent requests
- Prevents rate limiting
