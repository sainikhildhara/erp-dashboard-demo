# Mock Mode

This project uses mock data for demonstration purposes.
All APIs are simulated to protect real business logic and client data.

## Overview

The application operates in **Mock Mode** by default, which means all API calls are intercepted and replaced with local mock data. This allows the application to function completely offline and provides a safe environment for demonstrations without connecting to real backend services.

## Techniques Used

### 1. Local Mock JSON Files
- All mock data is stored in `src/shared/mock-data/` directory
- JSON files maintain the same structure as real API responses
- Data includes: products, users, roles, privileges, indents, transfers, gate passes, categories, projects, and inventory

### 2. Fake REST Endpoints
- Mock API service (`src/shared/services/mockApiService.ts`) intercepts all fetch calls
- Simulates realistic API behavior including:
  - Network delays (300ms)
  - Success/error responses
  - Query parameter filtering
  - Pagination support
  - Authentication simulation

### 3. Environment-Based API Switching
- Controlled via environment variables
- Can switch between mock and real API by toggling `VITE_USE_MOCK_API`
- Mock mode is enabled by default for safety

## Mock Data Structure

```
src/shared/mock-data/
├── products.json          # Product catalog
├── users.json             # User accounts
├── roles.json             # User roles
├── privileges.json        # System privileges
├── indents.json           # Material indents
├── transfers.json         # Inventory transfers
├── gatePasses.json        # Gate pass documents
├── categories.json        # Product categories
├── projects.json          # Locations/warehouses
└── acceptInventory.json   # Pending inventory acceptances
```

## How It Works

1. **API Interception**: The `apiFetch` function in `src/shared/config/api.ts` automatically routes to `mockApiFetch` when mock mode is enabled

2. **Response Simulation**: Mock service returns responses matching the real API structure:
   ```json
   {
     "status": 0,
     "message": "Success",
     "data": [...],
     "TotalRecords": 0
   }
   ```

3. **Authentication**: Mock login accepts any username/password combination for demo purposes

## Benefits

- ✅ **Safe Demonstrations**: No risk of modifying real data
- ✅ **Offline Development**: Works without backend connection
- ✅ **Consistent Data**: Same data every time for reliable demos
- ✅ **Fast Testing**: No network latency for development
- ✅ **Data Privacy**: No exposure of real business data

## Switching to Real API

To use real API endpoints:

1. Set environment variable: `VITE_USE_MOCK_API=false`
2. Update API base URL in `src/shared/config/api.ts`
3. Ensure backend services are running and accessible

## Notes

- All mock data is static - changes made in the UI won't persist
- Authentication tokens are mock tokens stored in localStorage
- The mock service simulates realistic API behavior including delays and error handling
- All direct `fetch()` calls should use `apiFetch()` to utilize mock data

