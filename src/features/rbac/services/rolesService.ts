/**
 * Roles API Service
 * 
 * This service handles all role-related API calls including:
 * - Fetching roles list
 * - Role data transformation
 * - Error handling
 * - Bearer token authentication
 */

import { API_CONFIG, getApiUrl, apiFetch } from '@/shared/config/api';

export interface AddRolePrivilegeRequest {
  roleid: number;
  preidList: number[];
}

export interface AddRolePrivilegeResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: any;
  TotalRecords: number;
}

export interface GetRolePrivilegesRequest {
  roleid: number;
}

export interface RolePrivilege {
  Id: number;
  RoleId: number;
  RoleName: string;
  PrevilageId: number;
  PrevilageName: string;
}

export interface GetRolePrivilegesResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: RolePrivilege[];
  TotalRecords: number;
}

export interface DeleteRoleRequest {
  RoleId: number;
}

export interface AddRoleRequest {
  rolename: string;
  description: string;
  preidList: number[];
}

export interface AddRoleResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: any;
  TotalRecords: number;
}

export interface Role {
  RoleId: number;
  RoleName: string;
  Description: string;
  CreatedDate: string;
}

export interface RolesApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Role[];
  TotalRecords: number;
}

/**
 * Gets authentication headers with Bearer token
 * @returns Object containing Authorization header
 */
const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('constelli_access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Gets privileges for a specific role via API
 * @param roleData - Role data containing the role ID
 * @returns Promise<RolePrivilege[]> - Array of role privileges
 */
export const getRolePrivileges = async (roleData: GetRolePrivilegesRequest): Promise<RolePrivilege[]> => {
  try {
    const url = `${getApiUrl(API_CONFIG.ENDPOINTS.GET_ROLE_PRIVILEGES)}?roleid=${roleData.roleid}`;
    console.log('Getting role privileges from:', url);
    console.log('Role data:', roleData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Get Role Privileges API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to view role privileges.');
      } else if (response.status === 404) {
        throw new Error('Get Role Privileges API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: GetRolePrivilegesResponse = await response.json();
    console.log('Get Role Privileges API response:', data);

    // Check if the API response indicates success
    if (data.status !== 0) {
      throw new Error(`API error: ${data.message}`);
    }

    // Return role privileges data (empty array if no records)
    const rolePrivileges = Array.isArray(data.data) ? data.data : [];
    console.log('Role privileges:', rolePrivileges);
    
    return rolePrivileges;
  } catch (error) {
    console.error('Error getting role privileges:', error);
    throw error;
  }
};

/**
 * Deletes a role via API
 * @param roleData - Role data containing the ID to delete
 * @returns Promise<AddRoleResponse> - API response
 */
export const deleteRole = async (roleData: DeleteRoleRequest): Promise<AddRoleResponse> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.DELETE_ROLE);
    console.log('Deleting role at:', url);
    console.log('Role data:', roleData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(roleData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Delete Role API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to delete roles.');
      } else if (response.status === 404) {
        throw new Error('Delete Role API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: AddRoleResponse = await response.json();
    console.log('Delete Role API response:', data);

    return data;
  } catch (error) {
    console.error('Error deleting role:', error);
    throw error;
  }
};

/**
 * Adds a new role via API
 * @param roleData - Role data containing name, description, and privilege IDs
 * @returns Promise<AddRoleResponse> - API response
 */
export const addRole = async (roleData: AddRoleRequest): Promise<AddRoleResponse> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.ADD_ROLE);
    console.log('Adding role at:', url);
    console.log('Role data:', roleData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(roleData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Add Role API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to add roles.');
      } else if (response.status === 404) {
        throw new Error('Add Role API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: AddRoleResponse = await response.json();
    console.log('Add Role API response:', data);

    return data;
  } catch (error) {
    console.error('Error adding role:', error);
    throw error;
  }
};

/**
 * Fetches all roles from the API
 * @param search - Optional search parameter for filtering roles
 * @returns Promise<Role[]> - Array of roles
 */
export const fetchRoles = async (search: string = ''): Promise<Role[]> => {
  try {
    const url = `${getApiUrl(API_CONFIG.ENDPOINTS.GET_ROLES)}?search=${encodeURIComponent(search)}`;
    console.log('Fetching roles from:', url);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Roles API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to view roles.');
      } else if (response.status === 404) {
        throw new Error('Roles API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: RolesApiResponse = await response.json();
    console.log('Roles API response:', data);

    // Check if the API response indicates success
    if (data.status !== 0) {
      throw new Error(`API error: ${data.message}`);
    }

    // Return roles data (empty array if no records)
    const roles = Array.isArray(data.data) ? data.data : [];
    console.log('Roles:', roles);
    
    return roles;
  } catch (error) {
    console.error('Error fetching roles:', error);
    throw error;
  }
};

/**
 * Transforms role data for dropdown display
 * @param roles - Array of roles from API
 * @returns Array of role options for dropdown
 */
export const transformRolesForDropdown = (roles: Role[]) => {
  return roles.map(role => ({
    value: role.RoleName,
    label: role.RoleName,
    role: role
  }));
};

/**
 * Gets role by ID
 * @param roles - Array of roles
 * @param roleId - Role ID to find
 * @returns Role object or undefined
 */
export const getRoleById = (roles: Role[], roleId: number): Role | undefined => {
  return roles.find(role => role.RoleId === roleId);
};

/**
 * Gets role by name
 * @param roles - Array of roles
 * @param roleName - Role name to find
 * @returns Role object or undefined
 */
export const getRoleByName = (roles: Role[], roleName: string): Role | undefined => {
  return roles.find(role => role.RoleName === roleName);
};

/**
 * Adds privileges to an existing role via API
 * @param rolePrivilegeData - Role privilege data containing role ID and privilege IDs
 * @returns Promise<AddRolePrivilegeResponse> - API response
 */
export const addRolePrivilege = async (rolePrivilegeData: AddRolePrivilegeRequest): Promise<AddRolePrivilegeResponse> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.ADD_ROLE_PRIVILEGE);
    console.log('Adding role privileges at:', url);
    console.log('Role privilege data:', rolePrivilegeData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(rolePrivilegeData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Add Role Privilege API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to add role privileges.');
      } else if (response.status === 404) {
        throw new Error('Add Role Privilege API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: AddRolePrivilegeResponse = await response.json();
    console.log('Add Role Privilege API response:', data);

    return data;
  } catch (error) {
    console.error('Error adding role privileges:', error);
    throw error;
  }
};
