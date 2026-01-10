# ERP Dashboard Demo (Frontend)

A production-grade ERP frontend demo built using React 18 + TypeScript, showcasing scalable UI architecture, role-based access control, and complex enterprise workflows.

This repository is a **sanitized demo version** of a real-world ERP system, using mock data to protect business logic and client confidentiality.

---

## 🔧 Tech Stack

- **React 18** - Modern UI library with hooks and context API
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **TanStack Query (React Query)** - Server state management
- **React Router v6** - Client-side routing
- **React Hook Form + Zod** - Form validation and management
- **Radix UI** - Accessible component primitives
- **Capacitor** - Hybrid mobile app support (Android)
- **jsPDF + AutoTable** - PDF generation for reports
- **Recharts** - Data visualization

---

## ✨ Key Features

- **Role-Based Access Control (RBAC)** - Granular privilege-based permissions
- **Product & Inventory Management** - Complete CRUD operations with import/export
- **Indent Management** - Material requisition workflow with serial tracking
- **Inventory Transfers** - Multi-location transfer system with acceptance workflow
- **Gate Pass System** - External and internal gate pass generation with PDF export
- **User & Role Management** - Complete RBAC administration interface
- **Reports & Analytics** - Data visualization and export capabilities
- **Responsive Design** - Mobile-ready UI with Capacitor support
- **Mock API System** - Offline-capable demo using a service abstraction layer with realistic API simulation
---

## 🧠 Engineering Highlights
- **Scalable UI Patterns** – Designed to handle large datasets (1k+ rows) with filters, pagination, and export workflows


- **Feature-Based Architecture** - Modular organization by domain (products, indents, transfers, etc.)
- **Reusable Component Library** - Built on Radix UI primitives with consistent design system
- **Centralized API Abstraction** - Mock/real API switching via environment variables
- **Type-Safe Development** - Full TypeScript coverage with proper interfaces
- **Protected Routes** - Privilege-based route guards with dynamic navigation
- **Form Validation** - Schema-based validation using Zod and React Hook Form
- **State Management** - React Query for server state, Context API for auth
- **Performance Optimized** - Code splitting, lazy loading, and efficient re-renders
- **PDF Generation** - Client-side PDF creation for gate passes and reports
- **Import/Export Utilities** - CSV/Excel file handling for bulk operations

---

## 🗂️ Project Structure

```
src/
├── features/              # Feature modules (domain-specific code)
│   ├── auth/             # Authentication & authorization
│   ├── products/          # Product catalog management
│   ├── indents/           # Material indent workflow
│   ├── transfers/         # Inventory transfer system
│   ├── gate-pass/         # Gate pass generation
│   ├── rbac/              # User & role management
│   └── reports/           # Analytics & reporting
│
└── shared/                # Shared/common code
    ├── components/        # Reusable UI components
    │   └── ui/            # shadcn/ui component library
    ├── hooks/             # Custom React hooks
    ├── services/          # API services & mock data
    ├── config/            # App configuration
    ├── utils/             # Helper functions
    └── mock-data/         # JSON mock data files
```

Each feature follows a consistent structure:
- `pages/` - Route components
- `services/` - API and business logic
- `components/` - Feature-specific components
- `utils/` - Feature-specific utilities

---

## 🧪 Mock Data Mode

This project uses **mock APIs and sample data** for demonstration purposes. All sensitive endpoints and client data have been removed or anonymized.

### How It Works

- **API Interception** - All fetch calls are routed through a mock service layer
- **Realistic Simulation** - Includes network delays, error handling, and pagination
- **Offline Capable** - Works completely without backend connection
- **Environment Toggle** - Switch between mock and real API via `VITE_USE_MOCK_API`

### Mock Data Includes

- Products, categories, and inventory
- Users, roles, and privileges
- Indents, transfers, and gate passes
- Projects and locations

See `MOCK_MODE.md` for detailed documentation.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- (Optional) Android Studio for mobile builds

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The app will be available at `http://localhost:8080`

### Environment Variables

Create a `.env` file in the root directory:

```env
VITE_USE_MOCK_API=true
VITE_API_BASE_URL=http://localhost:3000/api
```

---

## 📌 Notes

- This repository is intended for **portfolio and evaluation purposes**
- Real business deployments and secrets are intentionally excluded
- All API endpoints use mock data by default
- Authentication accepts any credentials in mock mode
- Data changes in mock mode are not persisted

---

## 👤 Author

**Sai Nikhil**  
Frontend Engineer – React & TypeScript

---

## 📄 License

This project is a demo/portfolio piece. All rights reserved.

