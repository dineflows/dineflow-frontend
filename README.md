# 🍽️ RestaurantOS Frontend

### Multi-Tenant Restaurant POS & Billing SaaS Web Application

RestaurantOS Frontend is the user-facing web application for RestaurantOS, a modern multi-tenant Restaurant Point of Sale (POS) and Billing SaaS platform.

Built with **Next.js and TypeScript**, the frontend provides intuitive interfaces for restaurant owners, managers, cashiers, waiters, kitchen staff, and delivery staff.

The application is designed to work across desktop POS terminals, tablets, and mobile devices.

## 🎯 Core Features

### 1. Authentication
- Login and logout.
- Secure session management.
- Access and refresh token handling.
- Role-based navigation.
- Protected routes.

### 2. SaaS Dashboard
- Platform overview.
- Restaurant onboarding.
- Tenant management interfaces.
- Subscription information.
- Usage and account status.

### 3. Restaurant & Branch Management
- Restaurant profile management.
- Multiple branch management.
- Branch settings.
- Currency and tax configuration.
- Staff management.

### 4. POS Interface
- Fast and intuitive point-of-sale interface.
- Menu item selection.
- Category-based browsing.
- Cart management.
- Quantity adjustments.
- Item variants and add-ons.
- Dine-in and delivery order creation.

### 5. Table Management
- Visual table layout.
- Real-time table status.
- Waiter assignment.
- Table transfers.
- Table merging.
- Split billing interface.

### 6. Billing & Payments
- Automatic bill summaries.
- Tax and service charge breakdown.
- Discounts.
- Cash, card, and bank transfer.
- Split and partial payments.
- Invoice previews.
- Printable receipts.
- Payment history.
- Refund interfaces.

### 7. Kitchen Display System
- Real-time kitchen order queue.
- Pending, preparing, and ready orders.
- Preparation timers.
- Order status updates.
- Kitchen workflow interface.

### 8. Inventory Management
- Ingredient management.
- Stock level monitoring.
- Recipe management.
- Stock adjustments.
- Low-stock notifications.
- Supplier and purchase interfaces.

### 9. Delivery Management
- Delivery order tracking.
- Customer and address information.
- Delivery staff assignment.
- Delivery status management.

### 10. Reports & Analytics
- Sales dashboard.
- Daily, weekly, and monthly reports.
- Branch-wise performance.
- Best-selling items.
- Payment breakdown.
- Inventory and wastage reports.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | React framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| shadcn/ui | UI components |
| Zustand | Client-side state management |
| TanStack Query | Server-state management |
| React Hook Form | Form management |
| Zod | Schema validation |
| WebSocket | Real-time updates |
| Vitest | Unit testing |
| Playwright | End-to-end testing |

## 🏗️ Frontend Architecture

The frontend follows a feature-based architecture using the Next.js App Router.

```text
restaurant-pos-frontend/
│
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   ├── pos/
│   │   ├── kitchen/
│   │   ├── delivery/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── shared/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── tenants/
│   │   ├── branches/
│   │   ├── users/
│   │   ├── menu/
│   │   ├── tables/
│   │   ├── pos/
│   │   ├── orders/
│   │   ├── billing/
│   │   ├── payments/
│   │   ├── kitchen/
│   │   ├── inventory/
│   │   ├── delivery/
│   │   ├── reports/
│   │   └── subscriptions/
│   │
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   └── types/
│
├── public/
├── tests/
├── Dockerfile
├── package.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

*Feature directories will be introduced as their respective modules are implemented.*

## 🎨 UI & User Experience

RestaurantOS focuses on usability and efficiency.

- Responsive layouts.
- Desktop-first POS experience.
- Tablet-friendly waiter and kitchen interfaces.
- Mobile-friendly management dashboard.
- Reusable UI components.
- Consistent design system.
- Loading, empty, and error states.
- Accessible interactions.

## 🔗 Backend Integration

The frontend communicates with RestaurantOS Backend through REST APIs.

**API Base URL (Development):**

```text
http://localhost:8080/api/v1
```

Key integration areas:

- Authentication and session management.
- Tenant and branch context.
- Menu and table data.
- Order creation and updates.
- Billing and payment operations.
- Real-time kitchen updates.
- Reports and analytics.

WebSocket connections are used for real-time functionality where required.

## 📱 Supported Platforms

| Platform | Use Case |
|---|---|
| Desktop | POS terminals and administration |
| Tablet | Waiter and kitchen interfaces |
| Mobile | Management and delivery operations |

The initial target is a responsive Progressive Web App (PWA).

## 🚀 Getting Started

### Prerequisites

- Node.js
- Yarn or npm
- Git
- RestaurantOS Backend running locally

### Clone the Repository

```bash
git clone <frontend-repository-url>
cd restaurant-pos-frontend
```

### Install Dependencies

```bash
yarn install
```

### Environment Configuration

Create a local environment file:

```bash
cp .env.example .env.local
```

Configure the backend API URL:

```env
NEXT_PUBLIC_APP_NAME=RestaurantOS
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
```

### Start Development Server

```bash
yarn dev
```

Open:

```text
http://localhost:3000
```

## 🧪 Testing & Quality

- Component testing with Vitest.
- End-to-end testing with Playwright.
- TypeScript strict mode.
- ESLint validation.
- Production build validation.

Common commands:

```bash
yarn lint
yarn type-check
yarn test
yarn build
```

*These scripts should be available in package.json as the project is configured.*

## 🔄 Git Workflow

- `main` – Stable releases.
- `develop` – Integration branch.
- `feat/*` – Feature development.
- `fix/*` – Bug fixes.
- `docs/*` – Documentation.

Development follows feature branches, Conventional Commits, and Pull Requests.

## 🗺️ Development Roadmap

| Phase | Description | Status |
|---|---|---|
| 1 | Frontend foundation and UI setup | 🚧 In Progress |
| 2 | Authentication and protected routes | ⏳ Planned |
| 3 | Tenant and branch interfaces | ⏳ Planned |
| 4 | Menu and table management | ⏳ Planned |
| 5 | POS and order interfaces | ⏳ Planned |
| 6 | Billing and payment interfaces | ⏳ Planned |
| 7 | Kitchen Display System | ⏳ Planned |
| 8 | Reports and analytics | ⏳ Planned |
| 9 | Inventory interfaces | ⏳ Planned |
| 10 | Delivery interfaces | ⏳ Planned |
| 11 | SaaS subscription dashboard | ⏳ Planned |
| 12 | Testing and production readiness | ⏳ Planned |

## 📌 Project Status

**Current Stage:** Frontend Foundation & UI Development.

RestaurantOS Frontend is actively under development.

---

**RestaurantOS — One Platform. Multiple Restaurants.**
