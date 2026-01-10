# Mock Data Setup

This application now uses mock data from local JSON files instead of making real API calls. All API endpoints have been replaced with mock implementations that return sample data.

## Structure

### Mock Data Files
All mock data files are located in `src/mock-data/`:
- `products.json` - Product catalog data
- `users.json` - User accounts
- `roles.json` - User roles
- `privileges.json` - System privileges
- `indents.json` - Material indents
- `transfers.json` - Inventory transfers
- `gatePasses.json` - Gate pass documents
- `categories.json` - Product categories
- `projects.json` - Location/project data
- `acceptInventory.json` - Pending inventory acceptances

### Mock API Service
The mock API service (`src/services/mockApiService.ts`) intercepts all API calls and returns data from the JSON files. It:
- Maintains the same response structure as the real API
- Simulates network delays (300ms)
- Supports query parameters for filtering
- Handles authentication (accepts any username/password for demo)

## How It Works

1. **API Fetch Replacement**: The `apiFetch` function in `src/config/api.ts` now calls `mockApiFetch` instead of making real HTTP requests.

2. **Auth Service**: The login function in `src/lib/auth.ts` uses `mockLogin` which accepts any username/password combination.

3. **Response Format**: All mock responses maintain the same structure as the real API:
   ```json
   {
     "status": 0,
     "message": "Success",
     "data": [...],
     "TotalRecords": 0
   }
   ```

## Switching Back to Real API

To switch back to real API calls:

1. In `src/config/api.ts`, replace the `apiFetch` function with the original implementation (commented code available).

2. In `src/lib/auth.ts`, replace the `login` method with the original fetch-based implementation.

3. Remove or comment out the mock data imports in `src/services/mockApiService.ts`.

## Notes

- All direct `fetch()` calls should be replaced with `apiFetch()` to use mock data
- Mock data is static - changes made in the UI won't persist
- Authentication tokens are still stored in localStorage but are mock tokens
- The mock service simulates realistic API behavior including delays and error handling

