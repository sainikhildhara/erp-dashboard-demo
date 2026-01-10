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
  // Create a proper Response object - the constructor handles status and ok correctly
  // The Response object's ok property is a getter that returns status >= 200 && status < 300
  // We don't need to set it manually
  const response = new Response(JSON.stringify(data), {
    status,
    statusText: status === 200 ? 'OK' : status === 401 ? 'Unauthorized' : status === 404 ? 'Not Found' : status === 500 ? 'Internal Server Error' : 'Error',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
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
    const search = searchParams.get('search') || searchParams.get('FilterValue') || '';
    const projectId = searchParams.get('ProjectId') || searchParams.get('ProjectID') || '0';
    const categoryId = searchParams.get('CategoryId') || searchParams.get('CategoryID') || '0';
    const pageStart = parseInt(searchParams.get('PageStart') || '0');
    const maxRecords = parseInt(searchParams.get('MaxRecords') || '10');
    
    // Filter by search query
    if (search) {
      filtered = filterByQuery(filtered, search, ['ProductName', 'PartNumber', 'Barcode']);
    }
    
    // Filter by project
    if (projectId !== '0') {
      filtered = filtered.filter(p => p.ProjectId === parseInt(projectId));
    }
    
    // Filter by category
    if (categoryId !== '0') {
      filtered = filtered.filter(p => p.CategoryId === parseInt(categoryId));
    }
    
    // Apply pagination
    const totalRecords = filtered.length;
    const paginatedData = filtered.slice(pageStart, pageStart + maxRecords);
    
    return createMockResponse({
      ...productsData,
      data: paginatedData,
      TotalRecords: totalRecords,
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

  if (pathname.includes('/api/AddRole')) {
    // Parse request body to get role data
    let roleData: any = {};
    if (options?.body) {
      try {
        roleData = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
      } catch (e) {
        console.warn('Failed to parse AddRole request body:', e);
      }
    }
    
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: `Role '${roleData.rolename || 'New Role'}' added successfully`,
      data: {
        RoleId: Date.now(),
        RoleName: roleData.rolename || 'New Role',
        Description: roleData.description || '',
      },
      TotalRecords: 1,
    });
  }
  
  if (pathname.includes('/api/DeleteRole')) {
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Role deleted successfully',
      data: {},
      TotalRecords: 0,
    });
  }

  // Privileges endpoints
  if (pathname.includes('/api/GetAllPrevilagesInList')) {
    // Transform privileges data to match expected structure (PrevilageId/PrevilageName instead of PrivilegeId/PrivilegeName)
    const transformedPrivileges = privilegesData.data.map((p: any) => ({
      PrevilageId: p.PrivilegeId || p.PrevilageId,
      PrevilageName: p.PrivilegeName || p.PrevilageName,
    }));
    
    return createMockResponse({
      ...privilegesData,
      data: transformedPrivileges,
    });
  }

  if (pathname.includes('/api/GetUserPrivileges')) {
    const userId = searchParams.get('userId') || '';
    // Get current logged-in user from localStorage
    const loggedInUsername = localStorage.getItem('constelli_username') || userId;
    
    // Find user in users data
    const user = usersData.data.find(u => u.UserId === loggedInUsername || u.UserId === userId);
    
    if (!user) {
      return createMockResponse({
        Header: [],
        EditableColumns: [],
        ValueChangeColumns: [],
        TwoFields: [],
        status: -1,
        message: 'User not found',
        data: [],
        TotalRecords: 0,
      }, 404);
    }
    
    // Find role in roles data
    const role = rolesData.data.find(r => r.RoleId === user.Roleid);
    const roleName = role?.RoleName || 'User';
    
    // For Administrator role, return all privileges. For others, return a subset
    const userPrivileges = roleName.toLowerCase() === 'administrator' 
      ? privilegesData.data.map((p, index) => ({
          Id: index + 1,
          PrevilageId: p.PrivilegeId,
          PrevilageName: p.PrivilegeName,
        }))
      : privilegesData.data.slice(0, 5).map((p, index) => ({
          Id: index + 1,
          PrevilageId: p.PrivilegeId,
          PrevilageName: p.PrivilegeName,
        }));
    
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Success',
      data: [{
        UserPrivilegesData: {
          UserId: user.UserId,
          UserName: user.UserName,
          RoleId: user.Roleid,
          RoleName: roleName,
          Privileges: userPrivileges,
        }
      }],
      TotalRecords: 1,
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

  if (pathname.includes('/api/AddRolePrevilage') || pathname.includes('/api/AddRolePrivilege')) {
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Role privilege added successfully',
      data: {},
      TotalRecords: 0,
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
    
    // Return with status: 1 for success (as expected by RaiseIndent page)
    return createMockResponse({
      status: 1,
      message: 'Success',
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

  if (pathname.includes('/api/CreateIndent')) {
    return createMockResponse({
      status: 0,
      message: 'Indent created successfully',
      data: { IndentNo: 'IND-' + Date.now() },
    });
  }

  // Transfers endpoints
  if (pathname.includes('/api/GetTransfers')) {
    // Transform transfers data to match expected structure with Products array
    const transformedTransfers = transfersData.data.map((transfer: any) => ({
      IndentNo: transfer.IndentNo,
      STNNo: transfer.STNNo,
      FromProjectID: transfer.FromProjectID,
      ToProjectID: transfer.ToProjectID,
      TransferDate: transfer.TransferDate,
      carriedby: transfer.carriedby,
      Products: [
        {
          Id: 1,
          ProductId: 1,
          ProductName: "Resistor 10K Ohm",
          PartNumber: "RES-10K-001",
          InTransit: transfer.Products?.InTransit || 5,
          Transfered: transfer.Products?.Transfered || 10,
          Rejected: transfer.Products?.Rejected || 0,
          Status: 1,
          LastUpdatedDate: transfer.TransferDate,
          UnitPrice: 100,
          GstPer: 18,
          Total: 118,
          RejectDump: 0,
          InvRef: null,
          IndentQty: 10,
          IsAsset: false,
          IsConsumable: true,
          IsInternal: true,
          IsExternal: false,
          Company: "Enterprise Inventory ERP (Demo)",
          CompanyAddress: "123 Main Street",
          SerialNumbers: [],
        }
      ],
    }));
    
    // Return as array directly (not wrapped in response object)
    return createMockResponse(transformedTransfers);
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
    // Transform the mock data to match the expected structure
    const transformedData = acceptInventoryData.data.flatMap((transfer: any) => 
      transfer.Items.map((item: any, itemIndex: number) => ({
        Id: transfer.TransferId * 1000 + itemIndex + 1,
        STNNo: transfer.STNNo,
        "Initiated On": transfer.TransferDate,
        Status: transfer.Status === "Pending" ? 1 : 0,
        ProductId: item.ProductId,
        "Product Name": item.ProductName,
        "In Transit Qty": item.RequestedQty - item.ReceivedQty,
        "Transferred Qty": item.ReceivedQty,
        "Rejected Qty": 0,
        SerialNumber: null,
        "From ProjectName": transfer.FromLocation,
        "To ProjectName": transfer.ToLocation,
        UnitPrice: 100, // Mock unit price
        GstPer: 18, // Mock GST
        Total: (item.RequestedQty - item.ReceivedQty) * 100 * 1.18,
        "Invoice Ref": null,
        IndentNo: transfer.IndentNo,
        IndentQty: item.RequestedQty,
        IsAsset: false,
        IsConsumable: true,
        IsInternal: true,
        IsExternal: false,
        Company: "Enterprise Inventory ERP (Demo)",
        CompanyAddress: "123 Main Street",
        PartNumber: item.PartNumber,
        Barcode: item.Barcode || null,
        AcceptedBy: null,
        AcceptedOn: null,
        RejectedBy: null,
        RejectedOn: null,
      }))
    );
    
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Success',
      data: transformedData,
      TotalRecords: transformedData.length,
    });
  }

  if (pathname.includes('/api/AcceptTransferInventory')) {
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Inventory accepted successfully',
      data: null,
      TotalRecords: 0,
    });
  }

  if (pathname.includes('/api/RejectTransitInventory')) {
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Inventory rejected successfully',
      data: null,
      TotalRecords: 0,
    });
  }

  // Gate Pass endpoints
  if (pathname.includes('/api/GetGatePasses')) {
    let filtered = [...gatePassesData.data];
    const gatePassNo = searchParams.get('gatePassNo') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    
    if (gatePassNo) {
      filtered = filtered.filter(gp => gp.GatePassNo?.includes(gatePassNo));
    }
    
    // Filter by date range if provided
    if (startDate && endDate) {
      filtered = filtered.filter(gp => {
        const gpDate = (gp as any).CreatedDate || (gp as any).Date || (gp as any).GatePassDate || '';
        return gpDate >= startDate && gpDate <= endDate;
      });
    }
    
    // Transform to match expected structure: flatten all GatePassData arrays into a single array
    const allGatePassData = filtered.flatMap((gp: any) => [{
      GatePassID: filtered.indexOf(gp) + 1,
      GatePassNo: gp.GatePassNo,
      GatePassDate: gp.GatePassDate,
      GatePassType: gp.Type,
      NonReturnable: false,
      CreatedBy: gp.CreatedBy,
      CreatedDate: gp.GatePassDate,
      FromProject: gp.FromLocation,
      ToProject: gp.ToLocation,
      EmployeeName: null,
      EmployeeID: null,
      Purpose: null,
      AuthorizedBy: null,
      Remarks: null,
      CarriedBy: null,
      carriedby: null,
      TransfersCreatedBy: null,
      IndentCreatedBy: null,
      OriginDetails: {
        Name: gp.FromLocation,
        Company: "Enterprise Inventory ERP (Demo)",
        Mobile: "+91-1234567890",
        Email: "info@example.com",
        BillingAddress: "123 Main Street",
      },
      ShippingDetails: gp.Type === "External" ? {
        Name: gp.ToLocation,
        Company: "External Company",
        Mobile: "+91-0987654321",
        Email: "external@example.com",
        BillingAddress: "456 External Street",
      } : undefined,
      ProductDetails: gp.Items.map((item: any) => ({
        ProductName: item.ProductName,
        PartNumber: item.PartNumber,
        Quantity: item.Quantity,
        SerialNumbers: item.SerialNumbers || [],
      })),
    }]);
    
    // Return structure: data array with first item containing GatePassData array
    // The page expects data.data[0].GatePassData
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Success',
      data: allGatePassData.length > 0 ? [{
        GatePassData: allGatePassData
      }] : [],
      TotalRecords: allGatePassData.length,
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

  // Get specific project by ID
  if (pathname.includes('/api/Projects/')) {
    const projectId = pathname.split('/api/Projects/')[1];
    const project = projectsData.data.find(p => p.ProjectId === parseInt(projectId));
    if (project) {
      return createMockResponse({
        status: 0,
        message: 'Success',
        data: project,
      });
    }
    return createMockResponse({
      status: -1,
      message: 'Project not found',
      data: null,
    }, 404);
  }

  // Categories
  if (pathname.includes('/api/GetCategories') || pathname.includes('/api/Category') || pathname.includes('/api/GetAllCategories')) {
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
  if (pathname.includes('/api/UpdateQtyLogs')) {
    // Return mock quantity logs
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Success',
      data: [
        {
          Id: 1,
          ProductCode: 1,
          ProductName: "Resistor 10K Ohm",
          PartNumber: "RES-10K-001",
          ProjectName: "Main Warehouse",
          Qty: 50,
          Operation: "Add",
          Date: new Date().toISOString(),
          UserName: "admin",
        },
        {
          Id: 2,
          ProductCode: 2,
          ProductName: "Capacitor 100uF",
          PartNumber: "CAP-100UF-001",
          ProjectName: "Production Floor",
          Qty: 25,
          Operation: "Subtract",
          Date: new Date().toISOString(),
          UserName: "manager1",
        },
      ],
      TotalRecords: 2,
    });
  }
  
  if (pathname.includes('/api/ShowIndentLogs')) {
    // Return mock indent logs
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Success',
      data: [
        {
          Id: 1,
          IndentNo: "IND-2024-001",
          ProductName: "Resistor 10K Ohm",
          PartNumber: "RES-10K-001",
          ProjectName: "Main Warehouse",
          Qty: 50,
          Status: "Approved",
          Date: new Date().toISOString(),
          CreatedBy: "manager1",
        },
      ],
      TotalRecords: 1,
    });
  }
  
  if (pathname.includes('/api/ShowDatatransferLogs')) {
    // Return mock transfer logs
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Success',
      data: [
        {
          Id: 1,
          STNNo: 1,
          ProductName: "Resistor 10K Ohm",
          PartNumber: "RES-10K-001",
          FromProject: "Main Warehouse",
          ToProject: "Production Floor",
          Qty: 10,
          Status: "Completed",
          Date: new Date().toISOString(),
          CarriedBy: "John Manager",
        },
      ],
      TotalRecords: 1,
    });
  }
  
  if (pathname.includes('/api/SupplierQuantitiesLogs')) {
    // Return mock supplier quantity logs
    return createMockResponse({
      Header: [],
      EditableColumns: [],
      ValueChangeColumns: [],
      TwoFields: [],
      status: 0,
      message: 'Success',
      data: [
        {
          Id: 1,
          SupplierName: "Supplier 1",
          ProductName: "Resistor 10K Ohm",
          PartNumber: "RES-10K-001",
          Qty: 100,
          Date: new Date().toISOString(),
          InvoiceNo: "INV-001",
        },
      ],
      TotalRecords: 1,
    });
  }

  // Suppliers endpoints
  if (pathname.includes('/api/Supplier')) {
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: [
        { ID: 1, SupplierName: 'Supplier 1', ContactPerson: 'John Doe', Phone: '+91-1234567890', Email: 'supplier1@example.com' },
        { ID: 2, SupplierName: 'Supplier 2', ContactPerson: 'Jane Smith', Phone: '+91-0987654321', Email: 'supplier2@example.com' },
      ],
      TotalRecords: 2,
    });
  }

  if (pathname.includes('/api/getSupplierInvoices')) {
    const supplierId = searchParams.get('supplierId') || '';
    return createMockResponse({
      status: 0,
      message: 'Success',
      data: [
        { ID: 1, InvDateGen: '2024-01-15', InvRefNo: 'INV-001', GRNNo: 'GRN-001', PayableAmount: 10000, CompanyName: 'Company 1', SupplierName: 'Supplier 1', ProjectName: 'Project 1' },
        { ID: 2, InvDateGen: '2024-01-20', InvRefNo: 'INV-002', GRNNo: 'GRN-002', PayableAmount: 15000, CompanyName: 'Company 2', SupplierName: 'Supplier 1', ProjectName: 'Project 2' },
      ],
      TotalRecords: 2,
    });
  }

  // Settings endpoint
  if (pathname.includes('/api/AddAllSettings')) {
    return createMockResponse({
      status: 0,
      message: 'Settings saved successfully',
      data: {},
    });
  }

  // Serial Number endpoints
  if (pathname.includes('/api/HasSerialCreate')) {
    return createMockResponse({
      status: 0,
      message: 'Serial number created successfully',
      data: {},
    });
  }

  if (pathname.includes('/api/HasSerailDelete') || pathname.includes('/api/HasSerialDelete')) {
    return createMockResponse({
      status: 0,
      message: 'Serial number deleted successfully',
      data: {},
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

