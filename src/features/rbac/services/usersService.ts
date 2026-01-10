/**
 * Users API Service
 * 
 * This service handles all user-related API calls including:
 * - Fetching users list
 * - User data transformation
 * - Error handling
 * - Bearer token authentication
 */

import { API_CONFIG, getApiUrl, apiFetch } from '@/shared/config/api';

export interface User {
  Id: number;
  UserId: string;
  UserName: string;
  Password: string;
  LastLogin: string | null;
  Roleid: number;
  Active: boolean;
  Location: string;
  CompanyID: number;
  UID: string | null;
  usertype: number;
  SupplierID: number;
  isCustomer: boolean;
  pphone: string;
}

export interface UsersApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: User[];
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
 * Fetches users from the API
 * @param search - Optional search parameter for filtering users by User ID or User Name
 * @returns Promise<User[]> - Array of users
 */
export const fetchUsers = async (search: string = ''): Promise<User[]> => {
  try {
    const url = `${getApiUrl(API_CONFIG.ENDPOINTS.GET_USERS)}?search=${encodeURIComponent(search)}`;
    console.log('Fetching users from:', url);
    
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
      console.error('Users API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to view users.');
      } else if (response.status === 404) {
        throw new Error('Users API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: UsersApiResponse = await response.json();
    console.log('Users API response:', data);

    // Check if the API response indicates success
    if (data.status !== 0) {
      throw new Error(`API error: ${data.message}`);
    }

    // Return users data (empty array if no records)
    const users = Array.isArray(data.data) ? data.data : [];
    console.log('Users:', users);
    
    return users;
  } catch (error) {
    console.error('Error fetching users:', error);
    throw error;
  }
};

/**
 * Gets user by ID
 * @param users - Array of users
 * @param userId - User ID to find
 * @returns User object or undefined
 */
export const getUserById = (users: User[], userId: string): User | undefined => {
  return users.find(user => user.UserId === userId);
};

/**
 * Gets user by name
 * @param users - Array of users
 * @param userName - User name to find
 * @returns User object or undefined
 */
export const getUserByName = (users: User[], userName: string): User | undefined => {
  return users.find(user => user.UserName === userName);
};

/**
 * Filters users based on search term
 * @param users - Array of users
 * @param searchTerm - Search term to filter by
 * @returns Filtered array of users
 */
export const filterUsers = (users: User[], searchTerm: string): User[] => {
  if (!searchTerm.trim()) {
    return users;
  }
  
  const term = searchTerm.toLowerCase();
  return users.filter(user => 
    user.UserId.toLowerCase().includes(term) ||
    user.UserName.toLowerCase().includes(term)
  );
};
