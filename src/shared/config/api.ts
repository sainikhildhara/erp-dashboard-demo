// API Configuration
export const API_CONFIG = {
  // Base URL - Update this for different environments
  BASE_URL: 'http://sqldb.catchus.in:8005',
  
  // API Endpoints
  ENDPOINTS: {
    LOGIN: '/Token',
    PRODUCTS: '/api/ShowProducts',
    ADD_PRODUCT: '/api/AddProduct',
    DELETE_PRODUCT: '/api/DeleteProduct',
    UPDATE_PRODUCT: '/api/UpdateProduct',
    OP_UPDATE_QTY: '/api/OPUpdateQty',
    ADD_PROJECT: '/api/AddProject',
    UPDATE_PROJECT: '/api/UpdateProject',
    GET_PROJECTS: '/api/GetProjects',
    DELETE_PROJECT: '/api/DeleteProject',
    GET_INDENT_LIST: '/api/GetIndentList',
    GET_INDENT_BY_NUMBER: '/api/getIndentByNumber',
    DELETE_INDENT: '/api/DeleteIndent',
    SHOW_ACCEPT_INVENTORY: '/api/ShowAcceptInventory',
    ACCEPT_TRANSFER_INVENTORY: '/api/AcceptTransferInventory',
    REJECT_TRANSIT_INVENTORY: '/api/RejectTransitInventory',
    GET_TRANSFERS: '/api/GetTransfers',
    DELETE_TRANSIT_TABLE_LOG: '/api/deleteTransitTableLog',
    INSERT_TRANSIT_TABLE_LOG: '/api/insertTransitTableLog',
    AVAILABLE_QUANTITY: '/api/AvlQty',
    ADD_ALL_SETTINGS: '/api/AddAllSettings',
    ADD_SUPPLIER: '/api/addSuppliers',
    SUPPLIERS: '/api/Supplier',
    DELETE_SUPPLIER: '/api/deleteSupplier',
    CREATE_GATE_PASS: '/api/CreateGatePass',
    GET_ROLES: '/api/GetRoles',
    ADD_USER: '/api/AddUser',
    GET_USERS: '/api/GetUsers',
    UPDATE_USER: '/api/UpdateUser',
    DELETE_USER: '/api/DeleteUser',
    GET_ALL_PRIVILEGES: '/api/GetAllPrevilagesInList',
    GET_USER_PRIVILEGES: '/api/GetUserPrivileges',
    ADD_ROLE: '/api/AddRole',
    DELETE_ROLE: '/api/DeleteRole',
    GET_ROLE_PRIVILEGES: '/api/GetRolePrevilagesById',
    ADD_ROLE_PRIVILEGE: '/api/AddRolePrevilage',
    ADD_SUPPLIER_INVOICE: '/api/addSupplierInvoice',
    GET_SUPPLIER_INVOICES: '/api/getSupplierInvoices',
    DELETE_SUPPLIER_INVOICE: '/api/deleteSupplierInvoice',
    GET_PAYMENTS_BY_SUPPLIER: '/api/getPaymentsBySupplier1',
    HAS_SERIAL_GET_BY_PRODUCT: '/api/HasSerialGetByProduct',
    HAS_SERIAL_DELETE: '/api/HasSerailDelete',
    SUPPLIER_QUANTITIES: '/api/SupplierQuantities',
    GET_SUPPLIER_QUANTITIES_BY_INVOICE: '/api/SupplierQuantitiesByInvoice',
  },
  
  // Request Configuration
  REQUEST_CONFIG: {
    mode: 'cors' as RequestMode,
    credentials: 'omit' as RequestCredentials,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  },
  
  // Timeout settings
  TIMEOUT: 30000, // 30 seconds
  
  // Retry settings
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 second
};

// Helper function to get the appropriate base URL based on protocol
export const getApiBaseUrl = (): string => {
  // Use localhost for development
  return API_CONFIG.BASE_URL;
};

// Helper function to get full API URL
export const getApiUrl = (endpoint: string): string => {
  return `${getApiBaseUrl()}${endpoint}`;
};

// Helper function to get authentication headers
const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('constelli_access_token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

// Helper function to detect if we're running in Capacitor (mobile app)
const isCapacitor = (): boolean => {
  return !!(window as any).Capacitor;
};

// Import mock API service
import { mockApiFetch } from '@/shared/services/mockApiService';

// Enhanced fetch function that handles authentication and SSL certificate issues
// NOW USES MOCK DATA - Replace mockApiFetch with real fetch when needed
export const apiFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  // Use mock API service instead of real API
  return mockApiFetch(url, options);
};
