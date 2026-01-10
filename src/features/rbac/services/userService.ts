/**
 * User API Service
 * 
 * This service handles all user-related API calls including:
 * - Adding new users
 * - Error handling
 * - Bearer token authentication
 */

import { API_CONFIG, getApiUrl, apiFetch } from '@/shared/config/api';

export interface DeleteUserRequest {
  Id: number;
}

export interface UpdateUserRequest {
  Id: number;
  user_id: string;
  user_name: string;
  password: string;
  email_id: string;
  project: string;
  companyid: string;
  roleid: number;
  is_customer: boolean;
  is_supplier: boolean;
  supplierid: number;
  phone: string;
}

export interface AddUserRequest {
  user_id: string;
  user_name: string;
  password: string;
  email_id: string;
  project: string;
  companyid: string;
  roleid: number;
  is_customer: boolean;
  is_supplier: boolean;
  supplierid: number;
  phone: string;
}

export interface AddUserResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: any;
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
 * Adds a new user via API
 * @param userData - User data to be added
 * @returns Promise<AddUserResponse> - API response
 */
export const addUser = async (userData: AddUserRequest): Promise<AddUserResponse> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.ADD_USER);
    console.log('Adding user to:', url);
    console.log('User data:', userData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Add User API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to add users.');
      } else if (response.status === 404) {
        throw new Error('Add User API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: AddUserResponse = await response.json();
    console.log('Add User API response:', data);

    return data;
  } catch (error) {
    console.error('Error adding user:', error);
    throw error;
  }
};

/**
 * Updates an existing user via API
 * @param userData - User data to be updated
 * @returns Promise<AddUserResponse> - API response
 */
export const updateUser = async (userData: UpdateUserRequest): Promise<AddUserResponse> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.UPDATE_USER);
    console.log('Updating user at:', url);
    console.log('User data:', userData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Update User API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to update users.');
      } else if (response.status === 404) {
        throw new Error('Update User API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: AddUserResponse = await response.json();
    console.log('Update User API response:', data);

    return data;
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
};

/**
 * Deletes a user via API
 * @param userData - User data containing the ID to delete
 * @returns Promise<AddUserResponse> - API response
 */
export const deleteUser = async (userData: DeleteUserRequest): Promise<AddUserResponse> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.DELETE_USER);
    console.log('Deleting user at:', url);
    console.log('User data:', userData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Delete User API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to delete users.');
      } else if (response.status === 404) {
        throw new Error('Delete User API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: AddUserResponse = await response.json();
    console.log('Delete User API response:', data);

    return data;
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
};
