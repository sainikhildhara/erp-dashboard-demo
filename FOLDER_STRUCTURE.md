# Feature-Based Folder Structure

This project has been refactored to follow a feature-based folder structure for better organization and maintainability.

## Structure Overview

```
src/
├── features/              # Feature modules (domain-specific code)
│   ├── auth/             # Authentication feature
│   │   ├── components/   # Auth-specific components
│   │   ├── contexts/      # AuthContext
│   │   ├── pages/         # Login page
│   │   └── services/      # Auth service (login, token management)
│   │
│   ├── products/         # Products/Inventory feature
│   │   ├── components/   # Product-specific components
│   │   ├── pages/        # Products, CreateProduct, EditProduct, ProductLogs
│   │   ├── services/     # ProductsService, ProjectsService
│   │   └── types/        # Product-related types
│   │
│   ├── indents/          # Indent management feature
│   │   ├── components/
│   │   ├── pages/        # RaiseIndent, CreateIndent, UpdateSerial
│   │   ├── services/
│   │   └── types/
│   │
│   ├── transfers/        # Inventory transfer feature
│   │   ├── components/
│   │   ├── pages/          # TransferInventory, NewTransfer, AcceptInventory
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/        # Transfer validation utilities
│   │
│   ├── gate-pass/        # Gate pass feature
│   │   ├── components/   # GatePassPreview
│   │   ├── pages/        # GatePass, GenerateGatePass, GenerateInternalGatePass
│   │   ├── services/     # GatePassService
│   │   ├── types/
│   │   └── utils/        # Gate pass number generator
│   │
│   ├── rbac/             # Role-Based Access Control feature
│   │   ├── components/
│   │   ├── pages/        # UserManagement, AddUser, UpdateUser, RoleManagement
│   │   ├── services/     # UsersService, RolesService, PrivilegesService
│   │   └── types/
│   │
│   └── reports/          # Reports feature
│       ├── components/
│       ├── pages/        # Reports page
│       ├── services/
│       └── types/
│
└── shared/                # Shared/common code used across features
    ├── components/       # Reusable components (AppBar, NavigationDrawer, etc.)
    │   └── ui/           # UI component library (shadcn/ui)
    ├── hooks/            # Shared React hooks
    ├── contexts/         # Shared contexts (if any)
    ├── lib/              # Shared libraries (utils, validation)
    ├── utils/            # Shared utilities (export, import, etc.)
    ├── config/           # Configuration (API config)
    ├── services/         # Shared services (mockApiService)
    ├── mock-data/        # Mock JSON data files
    └── pages/            # Shared pages (Index, Settings, NotFound)
```

## Feature Organization

Each feature folder contains:
- **components/**: Feature-specific React components
- **pages/**: Page components (routes)
- **services/**: API services and business logic
- **types/**: TypeScript interfaces and types
- **utils/**: Feature-specific utility functions

## Shared Code

The `shared/` folder contains code used across multiple features:
- **components/**: Reusable UI components
- **hooks/**: Shared React hooks
- **lib/**: Utility functions and helpers
- **utils/**: Cross-feature utilities
- **config/**: Application configuration
- **services/**: Shared services (like mock API service)

## Import Paths

All imports use the `@/` alias which points to `src/`:
- Feature imports: `@/features/{feature-name}/...`
- Shared imports: `@/shared/...`

## Benefits

1. **Better Organization**: Related code is grouped together
2. **Easier Navigation**: Find feature code in one place
3. **Scalability**: Easy to add new features
4. **Maintainability**: Changes to a feature are isolated
5. **Team Collaboration**: Different teams can work on different features

## Migration Notes

- All old `pages/`, `components/`, `services/` imports have been updated
- Backup files remain in old locations for reference
- The `@/` path alias works with the new structure
- No functionality has changed - only file organization

