# CoreHR — Complete Project Deep Dive
> **Lyrcon HRMS Internship · Full-Stack HRMS built with the MERN stack + Docker**

---

## 📌 Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture — Is It Microservices?](#2-architecture--is-it-microservices)
3. [Tech Stack — Every Tool Explained](#3-tech-stack--every-tool-explained)
4. [System Architecture Diagram](#4-system-architecture-diagram)
5. [Backend — How It Works](#5-backend--how-it-works)
6. [Database Schema — All 11 Collections](#6-database-schema--all-11-collections)
7. [All Modules & Functionalities](#7-all-modules--functionalities)
8. [Security Implementation](#8-security-implementation)
9. [AI Integration](#9-ai-integration)
10. [Frontend Architecture](#10-frontend-architecture)
11. [Docker & Deployment](#11-docker--deployment)
12. [API Reference Summary](#12-api-reference-summary)
13. [Login Credentials](#13-login-credentials)
14. [Common Panel Questions & Answers](#14-common-panel-questions--answers)

---

## 1. Project Overview

**CoreHR** is a full-stack **Human Resource Management System (HRMS)** built as an internship project at Lyrcon. It digitizes and centralizes the core HR operations of an organization — covering everything from hiring a candidate, onboarding them as an employee, managing their attendance, leaves, payroll, tasks, and company assets.

**The system supports three user roles:**

| Role | Who they are | What they can do |
|------|-------------|-----------------|
| **Admin** | Super administrator | Full system control — all modules, payroll approval, role management |
| **HR** | HR Manager | Employee management, leaves, payroll, recruitment, announcements |
| **Employee** | Regular staff | View own profile, apply leave, check payslip, clock in/out |

---

## 2. Architecture — Is It Microservices?

> **Short answer: No. CoreHR uses a Monolithic architecture — but a well-structured one.**

### What it IS — Modular Monolith

```
Single Node.js/Express server
├── 11 route modules mounted independently
├── Each has its own controller, model, and business logic
└── All share one MongoDB instance
```

The backend is a **single Express application** where all routes, controllers, and models live in one process. This is called a **Modular Monolith** — it looks like microservices (separated concerns) but runs as one deployable unit.

### Why NOT Microservices?

| Microservices | CoreHR (Modular Monolith) |
|--------------|--------------------------|
| Separate processes/servers per domain | One Express server for all domains |
| Each service has its own DB | Single shared MongoDB instance |
| Services communicate over HTTP/gRPC | In-process function calls |
| Requires Kubernetes/service mesh | Simple Docker Compose with 3 containers |

### What HAS good separation of concerns:

- **Route Layer** → defines endpoints, applies middleware guards
- **Controller Layer** → handles HTTP logic, calls models
- **Model Layer** → Mongoose schemas, data validation, DB queries
- **Service Layer** → Reusable business logic (AI analysis, PDF generation)
- **Middleware Layer** → JWT verification, Role authorization

---

## 3. Tech Stack — Every Tool Explained

### Backend

| Technology | Version | Why It's Used |
|-----------|---------|--------------|
| **Node.js** | 20 (LTS) | JavaScript runtime — non-blocking I/O, perfect for API servers |
| **Express.js** | 5.x | Minimal web framework; handles routing, middleware, HTTP lifecycle |
| **MongoDB** | 7 | NoSQL document database; flexible schema suits HR data with varying fields |
| **Mongoose** | 9.x | ODM (Object Document Mapper) for MongoDB; schema definition, validation, population |
| **JWT (jsonwebtoken)** | 9.x | Stateless authentication tokens; signed with secret, expire after 7 days |
| **bcrypt** | 6.x | Password hashing; uses salt rounds to prevent rainbow-table attacks |
| **multer** | 2.x | Handles `multipart/form-data` — used for resume file uploads in recruitment |
| **mammoth** | 1.x | Converts `.docx` Word files to raw text; used to parse uploaded resumes |
| **pdf-parse** | 2.x | Extracts text from PDF resumes for AI analysis |
| **PDFKit** | 0.18 | Generates payslip PDFs programmatically and streams them to the browser |
| **nodemailer** | 8.x | Sends password-reset emails via SMTP |
| **OpenAI SDK** | 6.x | Calls GPT-4.1-mini API for AI recruitment analysis (optional, falls back to local) |
| **dotenv** | 17.x | Loads `.env` environment variables into `process.env` |
| **cors** | 2.x | Enables cross-origin requests; whitelists specific frontend origins |
| **nodemon** | 3.x | Dev-only; auto-restarts server on file changes |

### Frontend

| Technology | Version | Why It's Used |
|-----------|---------|--------------|
| **React** | 19 | Component-based UI library; state management with hooks |
| **Vite** | 8.x | Ultra-fast build tool; replaces Create React App; HMR in dev |
| **Axios** | 1.x | HTTP client; intercepts requests to auto-attach JWT Bearer token |
| **@react-oauth/google** | 0.13 | Google OAuth2 login via implicit flow (access token) |
| **@vladmandic/face-api** | 1.7 | Face recognition in browser using TensorFlow.js models |
| **@fingerprintjs/fingerprintjs** | 5.x | Generates a unique browser/device fingerprint for anti-buddy-punch |
| **recharts** | 2.x | Composable chart library for dashboard visualizations |
| **react-webcam** | 7.x | Webcam access in browser for biometric face capture |
| **jspdf** | 4.x | Client-side PDF generation (used for some report exports) |
| **react-icons** | 5.x | Icon library with 10,000+ SVG icons |
| **CSS Modules** | — | Scoped component-level CSS; prevents style leakage |

### DevOps / Infrastructure

| Technology | Why It's Used |
|-----------|--------------|
| **Docker** | Containerizes each service (backend, frontend, MongoDB) in an isolated environment |
| **Docker Compose** | Orchestrates all 3 containers; defines networking, volumes, dependencies, health checks |
| **Nginx** | Serves the built React app as static files; proxies `/api/` calls to the backend container |
| **Alpine Linux** | Base OS for Docker images; tiny (~5 MB) reduces image size |
| **Multi-stage Docker build** | Stage 1: Vite builds React → Stage 2: Nginx serves the built `dist/` folder |

---

## 4. System Architecture Diagram

```
Browser (User)
     │
     ▼
┌──────────────────────────────────────────────┐
│          Docker Network: corehr-net           │
│                                               │
│  ┌──────────────────────┐                     │
│  │  corehr-frontend     │  Port 3000 (host)   │
│  │  Nginx:stable-alpine │                     │
│  │                      │                     │
│  │  /               → React SPA (index.html)  │
│  │  /api/           → proxy_pass backend:5000 │
│  └──────────┬───────────┘                     │
│             │ HTTP proxy                       │
│  ┌──────────▼───────────┐                     │
│  │  corehr-backend      │  Port 5000 (host)   │
│  │  Node.js 20 Alpine   │                     │
│  │  Express.js App      │                     │
│  │                      │                     │
│  │  11 Route Modules    │                     │
│  │  JWT Auth Middleware │                     │
│  │  RBAC Guards         │                     │
│  └──────────┬───────────┘                     │
│             │ Mongoose ODM                     │
│  ┌──────────▼───────────┐                     │
│  │  corehr-mongo        │  Port 27017 (host)  │
│  │  MongoDB 7           │                     │
│  │  Volume: mongo_data  │                     │
│  │  11 Collections      │                     │
│  └──────────────────────┘                     │
│                                               │
└──────────────────────────────────────────────┘

External Services (optional):
  OpenAI API  ← AI recruitment analysis
  SMTP Server ← Password reset emails
  Google OAuth← Social login
```

---

## 5. Backend — How It Works

### Request Lifecycle (step by step)

```
Client sends HTTP Request
        │
        ▼
   CORS Middleware
   (checks if origin is whitelisted)
        │
        ▼
   express.json()
   (parses JSON request body)
        │
        ▼
   Route Module (e.g., /api/leaves)
        │
        ▼
   verifyToken Middleware
   (checks Authorization: Bearer <JWT>)
   (decodes token → attaches req.user)
        │
        ▼
   authorizeRoles Middleware (optional)
   (checks if req.user.roleName is allowed)
        │
        ▼
   checkPermission Middleware (optional)
   (checks granular permissions like 'employee.create')
        │
        ▼
   Controller Function
   (business logic: validate input, query DB, respond)
        │
        ▼
   Mongoose Model
   (executes MongoDB query)
        │
        ▼
   MongoDB (returns data)
        │
        ▼
   Controller sends JSON Response
```

### Authentication Flow

```
1. User submits email + password
2. Backend finds user in DB, compares bcrypt hash
3. If valid → signs a JWT with { userId, roleName, permissions }
4. JWT is returned and stored in browser's localStorage
5. All subsequent requests include: Authorization: Bearer <token>
6. verifyToken middleware verifies signature on every protected route
```

### Three Auth Guards

```javascript
// Guard 1: Is the user logged in?
verifyToken → checks JWT signature + expiry

// Guard 2: Does the user have the right ROLE?
authorizeRoles('hr', 'admin') → checks req.user.roleName

// Guard 3: Does the user have a specific PERMISSION?
checkPermission('employee.create') → checks req.user.permissions[]
// Admin has ['*'] (wildcard = all permissions)
```

---

## 6. Database Schema — All 11 Collections

### Collection 1: `users`
```
Stores login credentials and authentication state.

Fields:
  _id                   ObjectId       Primary key
  name                  String         Display name
  email                 String         Unique, lowercase (login key)
  password              String         bcrypt hashed (never stored plain)
  role                  ObjectId→Role  Foreign key to Role collection
  isActive              Boolean        Soft disable without deleting
  lastLogin             Date           Audit trail
  resetPasswordToken    String         SHA-256 hashed reset token
  resetPasswordExpires  Date           Token expiry (1 hour window)
  faceEmbedding         [Number]       128-dim face recognition vector
  trustedDeviceId       String         Locks biometric login to one device
  mustChangePassword    Boolean        Forces password change on first login

Indexes: email (unique)
```

### Collection 2: `employees`
```
Core employee records (uses Mongoose Discriminator pattern).

Base Schema Fields:
  employeeCode    String    Unique ID like "EMP-001"
  firstName       String
  lastName        String
  email           String    Unique (can differ from login email)
  phoneNumber     String
  gender          Enum      [Male, Female, Other]
  dateOfBirth     Date
  joiningDate     Date
  department      String
  designation     String
  managerId       ObjectId→Employee  (self-referencing, org hierarchy)
  userId          ObjectId→User      (links to login account)
  workLocation    String
  emergencyContact  { name, phone }
  address         { street, city, state, country, postalCode }
  status          Enum      [active, inactive, terminated]
  isDeleted       Boolean   Soft delete flag
  probationStatus Enum      [Under Probation, Confirmed, Extended]
  performanceRating Number  Default 5/10
  baseCTC         Number    Annual CTC for payroll calculation
  registeredDeviceFingerprint  String  Anti-buddy-punch security

Discriminators (sub-types stored in same collection):
  HR Employee:    adds hrSpecialization, assignedDepartments[]
  Admin Employee: adds adminLevel, systemAccessFlags[]
  roleType field tells MongoDB which discriminator was used.
```

### Collection 3: `roles`
```
Defines permission sets assigned to users.

Fields:
  name         String    [Admin, HR, Employee]
  description  String
  permissions  [String]  e.g. ['employee.view', 'employee.create', '*']
  isDefault    Boolean   Employee role is default
  isActive     Boolean

Admin gets ['*'] — wildcard passes ALL permission checks.
```

### Collection 4: `attendance`
```
One record per employee per working day.

Fields:
  employeeId            ObjectId→Employee
  date                  String    "YYYY-MM-DD" (string for fast regex queries)
  clockIn               Date      Exact timestamp
  clockOut              Date      null until employee clocks out
  status                Enum      [Present, Absent, Late, Half-Day]
                                  Late if clockIn hour >= 10:00 AM
  deviceFingerprintUsed String    Records which device was used
  ipAddressUsed         String    Records network IP

Compound unique index: { employeeId, date }
→ Prevents duplicate entries for same employee same day
```

### Collection 5: `leaves`
```
Leave requests submitted by employees.

Fields:
  userId      ObjectId→User
  leaveType   Enum  [Casual, Sick, Maternity, Paternity, Unpaid,
                     Casual Leave (CL), Sick Leave (SL), Earned Leave (EL)]
  startDate   Date
  endDate     Date
  reason      String
  status      Enum   [Pending, Approved, Rejected]  default: Pending
  reviewedBy  ObjectId→User   (the HR/Admin who processed it)
  comments    String          (HR's review note)
```

### Collection 6: `payrolls`
```
Monthly payslip records per employee. Immutable historical snapshot.

Fields:
  employeeId        ObjectId→Employee
  employeeSnapshot  { employeeCode, firstName, lastName, designation, department }
                    ← Snapshot so payslip is correct even if employee data changes later

  payrollMonth      String  "YYYY-MM" e.g. "2026-11"

  attendance:
    totalDays       Number  (days in month)
    paidDays        Number
    lopDays         Number  (Loss of Pay days)

  basicSalary       Number  = 50% of monthly gross CTC
  allowances[]      [{ name, amount, isTaxable }]
                    HRA = 40% of basicSalary
                    Special Allowance = remainder

  lopDeduction      Number  = (monthlyCTC / totalDays) × lopDays
  deductions[]      [{ name, amount }]  Professional Tax = Rs.200
  providentFund:
    employeeContribution  Number  = 12% of basicSalary
    employerContribution  Number  = 12% of basicSalary

  grossSalary       Number  = basic + HRA + specialAllowance
  netSalary         Number  = gross - PT - employeePF - lopDeduction

  paymentStatus     Enum  [Draft, Pending Approval, Approved, Paid, Failed]
  paymentMethod     Enum  [Bank Transfer, Cheque, Cash, UPI]
  bankDetailsSnapshot  { bankName, accountNumber, ifscCode }
  transactionReferenceId  String
  paymentDate       Date
  generatedBy       ObjectId→Employee
  approvedBy        ObjectId→Employee

Compound unique index: { employeeId, payrollMonth }
→ Only one payslip per employee per month
```

### Collection 7: `recruitments`
```
Candidate pipeline and AI screening data.

Fields:
  name             String  Candidate name
  position         String  Job role applied for
  email, phone     String
  experience       String  "3 Years"
  skills           [String]  Candidate skills array
  resumeText       String  Extracted text from uploaded resume
  jobRequirements  String  What HR entered as JD requirements

  AI Analysis Fields (populated by aiRecruitmentService):
  matchScore       Number  0-100  How well candidate fits
  matchedSkills    [String]  Skills candidate HAS from JD
  missingSkills    [String]  Skills candidate lacks
  aiSummary        String  Human-readable fit explanation
  aiRecommendation Enum  [Strong Fit, Good Fit, Average Fit, Weak Fit, Manual Review]

  status           Enum  [Pending, Review, Shortlisted, Interview, Onboarded, Rejected]
  interviewDate    Date
  notes            String  HR notes
  createdBy        ObjectId→User
```

### Collection 8: `assets`
```
Company equipment and resource inventory.

Fields:
  _id           String   Custom ID (not ObjectId — manually set)
  name          String   e.g., "MacBook Pro 14"
  code          String   Asset code
  floor         String   Physical location
  category      String   e.g., "Laptop", "Chair"
  count         Number
  status        String   e.g., "Active", "In Repair"
  damaged       Boolean
  damagedBy     ObjectId→User
  assignedTo    String
  comments      [String]  Comment thread
  modelNumber, brand, manufactureYear
  department    String
  issueDate, returnDate, condition, assetValue
```

### Collection 9: `tasks`
```
Work assignments from HR/Admin to employees.

Fields:
  title        String
  description  String
  assignedTo   ObjectId→Employee  (who must complete it)
  assignedBy   ObjectId→User      (who created it)
  priority     Enum  [urgent, important, normal]
  deadline     Date
  status       Enum  [pending, in-progress, completed]
  completedAt  Date
  comments     String  Progress notes
```

### Collection 10: `announcements`
```
Targeted broadcast messaging system.

Fields:
  sender           ObjectId→User
  title            String
  category         String  e.g., "Policy", "Event", "General"
  description      String
  priority         Enum  [High, Medium, Low]
  targetAudience   Enum  [all, hr, employee, group, individual]
  targetGroup      String  Department name (when audience = 'group')
  targetRecipient  ObjectId→User  (when audience = 'individual')
  readBy           [ObjectId→User]  Tracks who has read it
```

### Collection 11: `tickets`
```
Support ticket / IT helpdesk issue tracking.
Controller and routes exist — extends the system for internal issue management.
```

---

## 7. All Modules & Functionalities

### Module 1: Authentication (`/api/auth`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/login` | POST | Email + password login → returns JWT |
| `/google-login` | POST | Google OAuth access token → validates → returns JWT |
| `/forgot-password` | POST | Generates reset token, sends email (falls back to console log) |
| `/reset-password` | POST | Validates token, updates hashed password |
| `/change-password` | PUT | Authenticated user changes their own password |

**Security features:**
- Passwords hashed with bcrypt (10 salt rounds)
- Reset tokens are SHA-256 hashed before DB storage (raw token only in email)
- Reset token expires in 1 hour
- JWT signed with secret, expires in 7 days

---

### Module 2: Employee Management (`/api/employees`)

Full CRUD for employee records. Supports:
- Create employee with all profile fields
- Soft delete (`isDeleted: true`) — employee never actually removed from DB
- Filter by department, status, name search
- Self-service endpoint: `GET /me` → employee views their own profile
- Directory view: public-safe employee listing

**Discriminator pattern** means HR-type employees have extra fields (specialization, departments managed) and Admin-type employees have system access flags — all stored in one `employees` collection with a `roleType` field.

---

### Module 3: Attendance (`/api/attendance`)

**Three-layer security system:**

1. **IP Whitelist Guard** (production only)
   - Clock-in is only allowed from the office's registered public IP
   - Prevents remote attendance fraud

2. **Device Fingerprint Lock**
   - First clock-in registers the browser/device fingerprint permanently to that employee
   - Subsequent clock-ins must match the registered fingerprint
   - If a different employee's device is detected → blocked ("buddy punch" prevention)
   - `@fingerprintjs/fingerprintjs` generates the fingerprint on the frontend

3. **Duplicate Prevention**
   - MongoDB compound unique index on `{employeeId, date}` prevents double clock-in

**Late detection:** If clockIn hour >= 10:00 AM → status = `'Late'`

**Endpoints:**
- `POST /clock-in` — employee clocks in with device fingerprint
- `POST /clock-out` — employee clocks out
- `GET /my-logs` — employee's last 30 attendance records
- `GET /live-roster` — HR/Admin sees who is present today in real time
- `GET /employee/:id` — HR views any employee's attendance history

---

### Module 4: Leave Management (`/api/leaves`)

**Flow:**
```
Employee applies → status: 'Pending'
HR/Admin reviews → status: 'Approved' or 'Rejected' (with comments)
```

**Leave types supported:**
Casual Leave (CL), Sick Leave (SL), Earned Leave (EL), Maternity, Paternity, Unpaid Leave

**Integration with Payroll:** The payroll calculator queries the leave collection to find rejected or unpaid approved leaves for a month → calculates Loss of Pay (LOP) days automatically.

---

### Module 5: Payroll Engine (`/api/payroll`)

**Indian Salary Structure calculation (automated):**

```
Input: Employee baseCTC (annual, e.g., Rs.600,000)

monthlyGross  = baseCTC / 12  =  Rs.50,000
basicSalary   = monthlyGross x 50%  =  Rs.25,000
HRA           = basicSalary x 40%  =  Rs.10,000
specialAllow  = monthlyGross - basic - HRA  =  Rs.15,000

Deductions:
  Professional Tax = Rs.200 (if gross > Rs.12,000)
  Employee PF      = basicSalary x 12% = Rs.3,000
  LOP Deduction    = (monthlyGross / daysInMonth) x lopDays

Net Salary = Gross - PT - EmpPF - LOP
```

**Payroll Workflow states:**
```
Draft → Pending Approval → Approved → Paid
```

**Features:**
- `upsert` logic → recalculate doesn't create duplicates
- Employee snapshot stored at calculation time → payslip stays accurate even if designation changes later
- PDF payslip generation on-demand using PDFKit (streamed directly)
- Employee can only download their own Approved/Paid payslips

---

### Module 6: Recruitment + AI Screening (`/api/recruitment`)

**How it works:**

```
HR uploads:
  - Candidate name, position, skills, experience
  - Resume file (PDF or DOCX)
  - Job description / requirements text

Backend:
  1. mammoth/pdf-parse extracts text from resume
  2. aiRecruitmentService.analyzeCandidate() runs:

     If OPENAI_API_KEY set + USE_OPENAI_RECRUITMENT=true:
       Calls GPT-4.1-mini with structured JSON schema output
       Returns matchScore, matchedSkills, missingSkills, aiSummary, aiRecommendation

     Else (fallback / free mode):
       Keyword matching between resume text and JD
       Score = (matched skills / required skills) x 100

  3. Result saved to Recruitment collection
  4. If matchScore >= 70 → auto-status: 'Review'
     Otherwise → 'Pending'

AI recommendation bands:
  85-100 → Strong Fit
  70-84  → Good Fit
  45-69  → Average Fit
  0-44   → Weak Fit
```

**Pipeline statuses:** Pending → Review → Shortlisted → Interview → Onboarded / Rejected

---

### Module 7: Asset Management (`/api/assets`)

- Full CRUD for company assets
- Comment thread on each asset (issue reports, notes)
- Mark asset as damaged (logs which user reported it)
- Track assigned employee, issue/return dates, condition
- Custom string `_id` for assets (not MongoDB ObjectId)

---

### Module 8: Task Management (`/api/tasks`)

- HR/Admin assigns tasks to employees
- Priority levels: urgent, important, normal
- Status flow: pending → in-progress → completed
- `completedAt` timestamp logged when status set to completed
- Employees can update status of their own assigned tasks

---

### Module 9: Announcements (`/api/announcements`)

- Targeted broadcasts: all users, only HR, only employees, specific department, or one specific person
- Priority levels (High / Medium / Low)
- Read tracking: `readBy[]` array stores user IDs who opened the announcement
- `POST /:id/read` marks an announcement as read by the calling user

---

### Module 10: Biometric Face Login (`/api/biometrics`)

**Technology used: `@vladmandic/face-api` (TensorFlow.js in browser)**

```
Registration flow:
  1. Employee opens webcam via react-webcam
  2. face-api.js detects face in frame
  3. Generates 128-dimension float array (face embedding / descriptor)
  4. Embedding sent to backend → saved to user.faceEmbedding[]
  5. Device fingerprint optionally locked to user.trustedDeviceId

Verification flow:
  1. Employee types email, opens webcam
  2. face-api.js captures live face embedding
  3. Backend fetches user by email → retrieves stored embedding
  4. Euclidean distance computed between live vs stored vector:
     distance = sqrt(sum of (a_i - b_i)^2)
  5. If distance < 0.55 threshold → MATCH → JWT issued
  6. If distance >= 0.55 → REJECTED ("face signature does not match")
```

---

### Module 11: Dashboard (`/api/dashboard`)

- Aggregated KPI metrics for the HR/Admin dashboard
- Employee summary counts (active, inactive, by department)
- Charts data for recharts visualizations on frontend

---

## 8. Security Implementation

| Threat | Protection |
|--------|-----------|
| Unauthorized access | JWT Bearer token on every protected route |
| Wrong role accessing data | `authorizeRoles()` middleware checks roleName |
| Insufficient permissions | `checkPermission()` checks granular permission strings |
| Password theft | bcrypt hash with 10 salt rounds (never stored plain) |
| Token forgery | JWT signed with server-side `JWT_SECRET` |
| Buddy-punch (fake attendance) | Device fingerprint lock + office IP whitelist |
| Cross-origin attacks | CORS whitelist — only allowed origins accepted |
| Sensitive data exposure | `x-powered-by` header disabled (hides Express fingerprint) |
| Token interception | 7-day expiry; password reset tokens expire in 1 hour |
| Mass assignment | Mongoose schema validation rejects unknown fields |
| Employee data isolation | Employees can only access own records; role-gated routes |
| Payslip access | Employees can only download their own Approved/Paid payslips |

---

## 9. AI Integration

**Where AI is used: Recruitment Module**

- **Library:** OpenAI Node.js SDK v6
- **Model:** `gpt-4.1-mini` (configurable via `OPENAI_MODEL` env var)
- **API style:** Structured JSON output with strict schema enforcement (not free-text parsing)
- **Bias prevention:** System prompt explicitly instructs AI to ignore age, gender, religion, caste, marital status, disability, nationality
- **Graceful fallback:** If `OPENAI_API_KEY` is not set, falls back to local keyword-matching algorithm — no crash, fully functional without AI
- **Cost optimization:** `gpt-4.1-mini` is the cheapest GPT-4 class model (~10x cheaper than GPT-4o)

---

## 10. Frontend Architecture

### Role-Based Routing (no React Router used!)

```jsx
// App.jsx uses conditional rendering instead of a router library

if (session.role === 'hr')       → <HRDashboardLayout />
if (session.role === 'employee') → <EmployeeDashboardLayout />
if (session.role === 'admin')    → <AdminDashboardLayout />
```

This avoids URL-based routing (no `/dashboard/hr`) — the app is a true SPA where the URL stays `/` throughout.

### Session Management

- JWT and user data stored in `localStorage` under keys:
  - `corehr_token`
  - `corehr_user`
  - `corehr_role`
- Axios interceptor automatically adds `Authorization: Bearer <token>` to every request
- 401 response from backend → automatically clears session and redirects to login

### CSS Architecture

- **Global styles:** `src/assets/css/style.css` — shared variables, resets
- **CSS Modules:** Each component has its own `.module.css` file — styles are scoped and cannot bleed into other components
- **Fully responsive:** Works on mobile, tablet, and desktop

### Component Tree

```
main.jsx
└── GoogleOAuthProvider (wraps entire app)
    └── App.jsx (session state manager + role router)
        ├── LoginPage.jsx (email/password + Google SSO + forgot password)
        ├── ResetPasswordPage.jsx (?token= URL intercept)
        ├── HRDashboardLayout.jsx (HR role)
        ├── AdminDashboardLayout.jsx (Admin role)
        └── EmployeeDashboardLayout.jsx (Employee role)
            └── Common/
                ├── ChangePasswordModal.jsx
                └── PasswordChangeBanner.jsx
```

---

## 11. Docker & Deployment

### Container Setup

```yaml
Services:
  corehr-mongo:     MongoDB 7 — persistent volume mount
  corehr-backend:   Node.js 20 Alpine — built from ./backend/Dockerfile
  corehr-frontend:  Nginx Alpine — multi-stage build from ./Frontend/Dockerfile

Networks: corehr-net (bridge) — all containers communicate by service name
Volumes:  mongo_data — persists MongoDB data across container restarts
```

### Multi-Stage Frontend Build

```dockerfile
# Stage 1: BUILD
FROM node:20-alpine AS builder
COPY package*.json ./ && npm install
COPY . .
ARG VITE_API_BASE_URL=http://localhost:5000
RUN npm run build  # outputs to /app/dist

# Stage 2: SERVE
FROM nginx:stable-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

**Why multi-stage?** The final image contains ONLY nginx + built static files. Node.js and all dev dependencies are discarded → final image is ~25 MB instead of ~1 GB.

### Nginx Configuration

```nginx
# React SPA support (all routes → index.html)
location / {
    try_files $uri $uri/ /index.html;
}

# Backend API proxy
location /api/ {
    proxy_pass http://backend:5000;
}
```

### Health Checks

- MongoDB: `mongosh --eval "db.adminCommand('ping')"`
- Backend starts ONLY after Mongo is `healthy` (`depends_on: condition: service_healthy`)
- Frontend starts after backend is up

---

## 12. API Reference Summary

```
POST   /api/auth/login                   Public
POST   /api/auth/google-login            Public
POST   /api/auth/forgot-password         Public
POST   /api/auth/reset-password          Public
PUT    /api/auth/change-password         Auth required

GET    /api/employees                    HR / Admin
POST   /api/employees                    HR / Admin
GET    /api/employees/me                 Employee (self)
GET    /api/employees/directory          All roles
PUT    /api/employees/:id                HR / Admin
DELETE /api/employees/:id                Admin only

POST   /api/attendance/clock-in          Employee
POST   /api/attendance/clock-out         Employee
GET    /api/attendance/my-logs           Employee
GET    /api/attendance/live-roster       HR / Admin
GET    /api/attendance/employee/:id      HR / Admin

GET    /api/leaves                       HR / Admin
GET    /api/leaves/my-requests           Employee
POST   /api/leaves/apply                 Employee
PUT    /api/leaves/:id/review            HR / Admin

POST   /api/payroll/calculate            HR / Admin
GET    /api/payroll/dashboard            HR
GET    /api/payroll/yearly               Admin
GET    /api/payroll/self-history         Employee
GET    /api/payroll/download/:id         All (role-filtered)
PUT    /api/payroll/:id/status           HR / Admin

GET    /api/recruitment                  HR / Admin
POST   /api/recruitment                  HR / Admin
PUT    /api/recruitment/:id/status       HR / Admin

GET    /api/assets                       All
POST   /api/assets                       HR / Admin
POST   /api/assets/:id/comment           All
PUT    /api/assets/:id/damage            All

GET    /api/tasks                        All
POST   /api/tasks                        HR / Admin
PUT    /api/tasks/:id                    HR / Admin
PUT    /api/tasks/:id/status             Employee

GET    /api/announcements                All (filtered by role)
POST   /api/announcements                HR / Admin
POST   /api/announcements/:id/read       All

POST   /api/biometrics/register-face     Auth required
POST   /api/biometrics/verify-face       Public (pre-auth)

GET    /api/dashboard/employee/summary   HR / Admin
```

---

## 13. Login Credentials

> These are seeded automatically by running `seed-admin.js` inside the backend container.

| Role | Email | Password | Notes |
|------|-------|----------|-------|
| **Admin** | `admin@lyrcon.com` | `password123` | Full system access |
| **HR** | `hr@lyrcon.com` | `password123` | HR module access |
| **Employee** | `employee@lyrcon.com` | `password123` | Self-service access |

**To access:** Open [http://localhost:3000](http://localhost:3000)

---

## 14. Common Panel Questions & Answers

**Q: Why did you choose MongoDB over a relational database like PostgreSQL?**

HR data is highly varied — an employee has dozens of optional fields (emergency contacts, addresses, different role-specific fields). MongoDB's flexible schema is ideal. Also, Mongoose discriminators let us store different employee types (Admin, HR, Employee) in one collection using an inheritance-like pattern. For joins, Mongoose's `populate()` works like a SQL JOIN.

---

**Q: What is JWT and how is it secure?**

JWT (JSON Web Token) is a base64-encoded JSON payload signed with HMAC-SHA256 using a server secret. The client stores it; the server verifies the signature on each request without touching the database. It's stateless — the server doesn't store sessions. It's secure because: (1) signature can't be forged without the secret, (2) it expires in 7 days, (3) it's validated on every request.

---

**Q: What is bcrypt and why is it better than MD5/SHA?**

bcrypt is a password hashing function with a built-in work factor (salt rounds). With 10 rounds, hashing takes ~100ms — fast for humans, but impossibly slow for brute-force attacks. MD5/SHA are fast hash functions designed for data integrity, not password security — an attacker can test billions/second. bcrypt also generates a unique random salt per password, making rainbow tables useless.

---

**Q: What is a Mongoose Discriminator? Why is it used here?**

A discriminator is Mongoose's implementation of single-table inheritance. The base `Employee` schema is shared. HR employees get extra fields (`hrSpecialization`, `assignedDepartments`). Admin employees get extra fields (`adminLevel`, `systemAccessFlags`). All stored in one `employees` MongoDB collection with a `roleType` field indicating the sub-type. Benefits: single collection to query, shared base fields, no data duplication.

---

**Q: What is device fingerprinting and how does it prevent buddy punching?**

`@fingerprintjs/fingerprintjs` generates a unique hash from browser and hardware signals (canvas rendering, WebGL renderer, audio context, fonts, screen resolution, timezone, etc.). This fingerprint is consistent for the same device but unique across devices. When an employee first clocks in, their fingerprint is permanently associated with their account. If someone else tries to clock in on their behalf from a different device, the fingerprints don't match → access denied.

---

**Q: Explain the face recognition implementation.**

We use `@vladmandic/face-api` — a TensorFlow.js port of the Python face_recognition library. During registration, the library's neural network analyzes a webcam frame and generates a 128-dimensional embedding (a vector of 128 floats). This vector is a mathematical encoding of the face's unique geometric features. At login, a new embedding is computed and compared against the stored one using Euclidean distance (straight-line distance in 128D space). If distance < 0.55, it's a match. The 0.55 threshold balances security vs. usability.

---

**Q: How does the payroll system work? What is CTC?**

CTC (Cost to Company) is the total annual salary package. The payroll engine: (1) takes `baseCTC` from the employee record, (2) divides by 12 for monthly gross, (3) calculates Basic = 50%, HRA = 40% of Basic, Special Allowance = remainder, (4) queries the leave module for Loss-of-Pay days that month, (5) deducts Provident Fund (12% of Basic) and Professional Tax (Rs.200), (6) computes Net Salary. The payslip is then generated as a PDF using PDFKit and streamed directly to the browser.

---

**Q: Why is there no React Router in the frontend?**

This is a deliberate architectural choice for an HRMS — users shouldn't be able to manually navigate to HR-only URLs. By using conditional rendering based on role in `App.jsx`, the routing is fully server-controlled and role-enforced. There's no way for an employee to visit `/admin/payroll` by typing it in the address bar.

---

**Q: Does this project have microservices?**

No. It is a Modular Monolith. It has the code organization of microservices (separate concerns per module), but runs as a single deployable Express server. Full microservices would require: separate Node.js servers per domain, independent databases, inter-service HTTP/gRPC communication, and an API gateway — complexity that is overkill for an internship HRMS with 3 user roles.

---

**Q: Why Docker? What problem does it solve?**

Docker solves the "works on my machine" problem. The entire application — MongoDB, the Node.js API, and the Nginx-served React app — are packaged as containers with all their dependencies. Anyone with Docker installed can run `docker compose up` and have the entire system running in minutes, regardless of their OS, Node version, or whether MongoDB is installed.

---

**Q: What is Nginx doing in this project?**

Two roles: (1) Static file server — serves the compiled React app (`dist/`) as static HTML/CSS/JS, which is much more efficient than running a Node.js dev server in production. (2) Reverse proxy — requests to `/api/*` are forwarded to the backend container. This means the browser only talks to one port (3000), eliminating CORS complexity.

---

**Q: What design pattern does the backend follow?**

It follows the MVC (Model-View-Controller) pattern adapted for REST APIs — there are no Views (HTML templates) since the frontend is a separate React SPA. The layers are: Routes (URL mapping), Controllers (request/response handling, business logic), Models (Mongoose schemas, DB queries). Additionally, a Services layer handles reusable business logic (AI analysis, PDF generation) that multiple controllers might need.

---

**Q: How is RBAC (Role-Based Access Control) implemented?**

Three levels: (1) Authentication — verifyToken checks JWT is valid. (2) Role authorization — authorizeRoles('hr', 'admin') checks the roleName in the JWT payload against allowed roles for that endpoint. (3) Permission-based — checkPermission('employee.create') checks if the user's permissions array includes that string. Admin users have ['*'] (wildcard) which bypasses all permission checks.

---

*Built during the Lyrcon Internship Program · CoreHR HRMS · 2026*
