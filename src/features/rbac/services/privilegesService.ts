/**
 * Privileges API Service
 * 
 * This service handles all privilege-related API calls including:
 * - Fetching privileges list
 * - Privilege data transformation
 * - Error handling
 * - Bearer token authentication
 */

import { API_CONFIG, getApiUrl, apiFetch } from '@/shared/config/api';

export interface Privilege {
  PrevilageId: number;
  PrevilageName: string;
}

export interface PrivilegesApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Privilege[];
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
 * Fetches all privileges from the API
 * @returns Promise<Privilege[]> - Array of privileges
 */
export const fetchPrivileges = async (): Promise<Privilege[]> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_ALL_PRIVILEGES);
    console.log('Fetching privileges from:', url);
    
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
      console.error('Privileges API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to view privileges.');
      } else if (response.status === 404) {
        throw new Error('Privileges API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: PrivilegesApiResponse = await response.json();
    console.log('Privileges API response:', data);

    // Check if the API response indicates success
    if (data.status !== 0) {
      throw new Error(`API error: ${data.message}`);
    }

    // Return privileges data (empty array if no records)
    const privileges = Array.isArray(data.data) ? data.data : [];
    console.log('Privileges:', privileges);
    
    return privileges;
  } catch (error) {
    console.error('Error fetching privileges:', error);
    throw error;
  }
};

/**
 * Transforms privilege data for dropdown display
 * @param privileges - Array of privileges from API
 * @returns Array of privilege options for dropdown
 */
export const transformPrivilegesForDropdown = (privileges: Privilege[]) => {
  return privileges.map(privilege => ({
    value: privilege.PrevilageId.toString(),
    label: privilege.PrevilageName,
    privilege: privilege
  }));
};

/**
 * Gets privilege by ID
 * @param privileges - Array of privileges
 * @param privilegeId - Privilege ID to find
 * @returns Privilege object or undefined
 */
export const getPrivilegeById = (privileges: Privilege[], privilegeId: number): Privilege | undefined => {
  return privileges.find(privilege => privilege.PrevilageId === privilegeId);
};

/**
 * Gets privilege by name
 * @param privileges - Array of privileges
 * @param privilegeName - Privilege name to find
 * @returns Privilege object or undefined
 */
export const getPrivilegeByName = (privileges: Privilege[], privilegeName: string): Privilege | undefined => {
  return privileges.find(privilege => privilege.PrevilageName === privilegeName);
};
