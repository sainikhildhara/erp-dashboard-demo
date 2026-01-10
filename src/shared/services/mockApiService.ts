/**
 * Mock API Service
 * 
 * This service replaces all API calls with mock data from local JSON files.
 * It maintains the same response structure as the real API.
 */

// Import mock data
import productsData from '../mock-data/products.json';
import usersData from '../mock-data/users.json';
import rolesData from '../mock-data/roles.json';
import privilegesData from '../mock-data/privileges.json';
import indentsData from '../mock-data/indents.json';
import transfersData from '../mock-data/transfers.json';
import gatePassesData from '../mock-data/gatePasses.json';
import categoriesData from '../mock-data/categories.json';
import projectsData from '../mock-data/projects.json';
import acceptInventoryData from '../mock-data/acceptInventory.json';

// Helper to simulate network delay
const delay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to create a mock Response object
const createMockResponse = (data: any, status: number = 200): Response => {
  const response = new Response(JSON.stringify(data), {
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  // Add json method for compatibility
  (response as any).json = async () => data;
  (response as any).ok = status >= 200 && status < 300;
  (response as any).status = status;
  
  return response;
};

// Helper to filter data based on query parameters
const filterByQuery = (data: any[], searchQuery: string, fields: string[]): any[] => {
  if (!searchQuery) return data;
  const query = searchQuery.toLowerCase();
  return data.filter(item => 
    fields.some(field => {
      const value = item[field];
      return value && String(value).toLowerCase().includes(query);
    })
  );
};

/**
 * Mock API Fetch function that replaces the real apiFetch
 */
export const mockApiFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  await delay(300); // Simulate network delay

  const urlObj = new URL(url, 'http://localhost');
  const pathname = urlObj.pathname;
  const searchParams = urlObj.searchParams;

  console.log('Mock API Call:', pathname, searchParams.toString());

  // Login endpoint
  if (pathname.includes('/Token')) {
    const formData = new URLSearchParams(options.body as string);
    const username = formData.get('username');
    const password = formData.get('password');
    
    if (username && password) {
      return createMockResponse({
        access_token: 'mock_token_' + Date.now(),
        token_type: 'Bearer',
        expires_in: 3600,
      });
    } else {
      return createMockResponse({
        error: 'invalid_grant',
        error_description: 'Invalid User ID or password.',
      }, 400);
    }
  }

  // Products endpoints
  if (pathname.includes('/api/ShowProducts')) {
    let filtered = [...productsData.data];
    const search = searchParams.get('search') || '';
    const projectId = searchParams.get('ProjectId') || '0';
    
    if (search) {
      filtered = filterByQuery(filtered, search, ['ProductName', 'PartNumber', 'Barcode']);
    }
    
    if (projectId !== '0') {
      filtered = filtered.filter(p => p.ProjectId === parseInt(projectId));
    }
    
    return createMockResponse({
      ...productsData,
      data: filtered,
      TotalRecords: filtered.length,
    });
  }

  if (pathname.includes('/api/AddProduct') || pathname.includes('/api/UpdateProduct')) {
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: {},
    });
  }

  if (pathname.includes('/api/DeleteProduct')) {
    return createMockResponse({
      status: 0,
      message: 'Product deleted successfully',
      data: {},
    });
  }

  if (pathname.includes('/api/OPUpdateQty')) {
    return createMockResponse({
      status: 0,
      message: 'Quantity updated successfully',
      data: {},
    });
  }

  // Users endpoints
  if (pathname.includes('/api/GetUsers')) {
    let filtered = [...usersData.data];
    const search = searchParams.get('search') || '';
    
    if (search) {
      filtered = filterByQuery(filtered, search, ['UserId', 'UserName']);
    }
    
    return createMockResponse({
      ...usersData,
      data: filtered,
      TotalRecords: filtered.length,
    });
  }

  if (pathname.includes('/api/AddUser') || pathname.includes('/api/UpdateUser')) {
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: {},
    });
  }

  if (pathname.includes('/api/DeleteUser')) {
    return createMockResponse({
      status: 0,
      message: 'User deleted successfully',
      data: {},
    });
  }

  // Roles endpoints
  if (pathname.includes('/api/GetRoles')) {
    return createMockResponse(rolesData);
  }

  if (pathname.includes('/api/AddRole') || pathname.includes('/api/DeleteRole')) {
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: {},
    });
  }

  // Privileges endpoints
  if (pathname.includes('/api/GetAllPrevilagesInList')) {
    return createMockResponse(privilegesData);
  }

  if (pathname.includes('/api/GetUserPrivileges')) {
    const userId = searchParams.get('userId') || '';
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: privilegesData.data.slice(0, 10), // Return subset for user
    });
  }

  if (pathname.includes('/api/GetRolePrevilagesById')) {
    const roleId = searchParams.get('roleId') || '';
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: privilegesData.data.slice(0, 5), // Return subset for role
    });
  }

  // Indents endpoints
  if (pathname.includes('/api/GetIndentList')) {
    let filtered = [...indentsData.data];
    const startDate = searchParams.get('StartDate');
    const endDate = searchParams.get('EndDate');
    const projectId = searchParams.get('ProjectId') || '0';
    
    if (projectId !== '0') {
      filtered = filtered.filter(i => i.LocationID === parseInt(projectId));
    }
    
    return createMockResponse({
      ...indentsData,
      data: filtered,
      TotalRecords: filtered.length,
    });
  }

  if (pathname.includes('/api/getIndentByNumber')) {
    const indentNo = searchParams.get('IndentNo') || '';
    const found = indentsData.data.find(i => i.IndentNo === indentNo);
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: found || null,
    });
  }

  if (pathname.includes('/api/DeleteIndent')) {
    return createMockResponse({
      status: 0,
      message: 'Indent deleted successfully',
      data: {},
    });
  }

  // Transfers endpoints
  if (pathname.includes('/api/GetTransfers')) {
    return createMockResponse(transfersData);
  }

  if (pathname.includes('/api/insertTransitTableLog')) {
    return createMockResponse({
      status: 0,
      message: 'Transfer created successfully',
      data: {},
    });
  }

  if (pathname.includes('/api/deleteTransitTableLog')) {
    return createMockResponse({
      status: 0,
      message: 'Transfer deleted successfully',
      data: {},
    });
  }

  // Accept Inventory endpoints
  if (pathname.includes('/api/ShowAcceptInventory')) {
    return createMockResponse(acceptInventoryData);
  }

  if (pathname.includes('/api/AcceptTransferInventory')) {
    return createMockResponse({
      status: 0,
      message: 'Inventory accepted successfully',
      data: {},
    });
  }

  if (pathname.includes('/api/RejectTransitInventory')) {
    return createMockResponse({
      status: 0,
      message: 'Inventory rejected successfully',
      data: {},
    });
  }

  // Gate Pass endpoints
  if (pathname.includes('/api/GetGatePasses')) {
    let filtered = [...gatePassesData.data];
    const gatePassNo = searchParams.get('gatePassNo') || '';
    
    if (gatePassNo) {
      filtered = filtered.filter(gp => gp.GatePassNo?.includes(gatePassNo));
    }
    
    return createMockResponse({
      ...gatePassesData,
      data: filtered,
    });
  }

  if (pathname.includes('/api/CreateGatePass')) {
    return createMockResponse({
      status: 0,
      message: 'Gate pass created successfully',
      data: { GatePassNo: 'GP-' + Date.now() },
    });
  }

  // Available Quantity
  if (pathname.includes('/api/AvlQty')) {
    const projectId = searchParams.get('ProjectID') || '0';
    const productCode = searchParams.get('ProductCode') || '';
    
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: {
        AvailableQty: Math.floor(Math.random() * 100),
      },
    });
  }

  // Projects endpoints (for location tracking)
  if (pathname.includes('/api/GetProjects')) {
    return createMockResponse(projectsData);
  }

  // Categories
  if (pathname.includes('/api/GetCategories') || pathname.includes('/api/Category')) {
    return createMockResponse(categoriesData);
  }

  // Serial Numbers
  if (pathname.includes('/api/HasSerialGetByProduct')) {
    const productId = searchParams.get('ProductId') || '';
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: [
        { SerialNumber: 'SN001', ProjectName: 'Main Warehouse', Status: 'Available' },
        { SerialNumber: 'SN002', ProjectName: 'Main Warehouse', Status: 'Available' },
      ],
    });
  }

  // Reports endpoints
  if (pathname.includes('/api/UpdateQtyLogs') || 
      pathname.includes('/api/ShowIndentLogs') || 
      pathname.includes('/api/ShowDatatransferLogs')) {
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: [],
      TotalRecords: 0,
    });
  }

  // Default response for unknown endpoints
  console.warn('Unknown mock endpoint:', pathname);
  return createMockResponse({
    status: 1,
    message: 'Endpoint not implemented in mock service',
    data: null,
  }, 404);
};

/**
 * Mock login function
 */
export const mockLogin = async (username: string, password: string) => {
  await delay(300);
  
  // Accept any username/password for demo
  if (username && password) {
    return {
      access_token: 'mock_token_' + Date.now(),
      token_type: 'Bearer',
      expires_in: 3600,
    };
  }
  
  throw new Error('Invalid User ID or password.');
};

