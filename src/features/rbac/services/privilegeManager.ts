/**
 * PrivilegeManager Service
 * 
 * Centralized service for managing user privileges and role-based access control.
 * This service provides methods to check privileges, manage privilege state,
 * and handle privilege-related operations.
 */

import { API_CONFIG, getApiUrl, apiFetch } from '@/shared/config/api';

// Types for privilege data structures
export interface Privilege {
  PrevilageId: number;
  PrevilageName: string;
}

export interface UserPrivilege {
  Id: number;
  PrevilageId: number;
  PrevilageName: string;
}

export interface UserPrivilegesData {
  UserId: string;
  UserName: string;
  RoleId: number;
  RoleName: string;
  Privileges: UserPrivilege[];
}

export interface UserPrivilegesApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Array<{
    UserPrivilegesData: UserPrivilegesData;
  }>;
  TotalRecords: number;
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
 * PrivilegeManager class for centralized privilege management
 */
export class PrivilegeManager {
  private static instance: PrivilegeManager;
  private userPrivileges: UserPrivilege[] = [];
  private allPrivileges: Privilege[] = [];
  private userInfo: { userId: string; userName: string; roleId: number; roleName: string } | null = null;
  private isInitialized = false;

  private constructor() {}

  /**
   * Get singleton instance of PrivilegeManager
   */
  public static getInstance(): PrivilegeManager {
    if (!PrivilegeManager.instance) {
      PrivilegeManager.instance = new PrivilegeManager();
    }
    return PrivilegeManager.instance;
  }

  /**
   * Get authentication headers with Bearer token
   */
  private getAuthHeaders(): Record<string, string> {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  /**
   * Fetch all available privileges from the API
   */
  public async fetchAllPrivileges(): Promise<Privilege[]> {
    try {
      const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_ALL_PRIVILEGES);
      console.log('Fetching all privileges from:', url);
      
      const authHeaders = this.getAuthHeaders();
      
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
        console.error('All privileges API error:', response.status, errorText);
        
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
      console.log('All privileges API response:', data);

      if (data.status !== 0) {
        throw new Error(`API error: ${data.message}`);
      }

      this.allPrivileges = Array.isArray(data.data) ? data.data : [];
      console.log('All privileges loaded:', this.allPrivileges);
      
      return this.allPrivileges;
    } catch (error) {
      console.error('Error fetching all privileges:', error);
      throw error;
    }
  }

  /**
   * Fetch user privileges from the API
   */
  public async fetchUserPrivileges(): Promise<UserPrivilege[]> {
    try {
      const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_USER_PRIVILEGES);
      console.log('Fetching user privileges from:', url);
      
      const authHeaders = this.getAuthHeaders();
      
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
        console.error('User privileges API error:', response.status, errorText);
        
        if (response.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        } else if (response.status === 403) {
          throw new Error('Access denied. You do not have permission to view user privileges.');
        } else if (response.status === 404) {
          throw new Error('User privileges API endpoint not found.');
        } else if (response.status >= 500) {
          throw new Error('Server error. Please try again later.');
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      const data: UserPrivilegesApiResponse = await response.json();
      console.log('User privileges API response:', data);

      if (data.status !== 0) {
        throw new Error(`API error: ${data.message}`);
      }

      // Extract user privileges from response
      if (data.data && data.data.length > 0) {
        const userPrivilegesData = data.data[0].UserPrivilegesData;
        this.userPrivileges = userPrivilegesData.Privileges || [];
        this.userInfo = {
          userId: userPrivilegesData.UserId,
          userName: userPrivilegesData.UserName,
          roleId: userPrivilegesData.RoleId,
          roleName: userPrivilegesData.RoleName,
        };
      } else {
        this.userPrivileges = [];
        this.userInfo = null;
      }

      console.log('User privileges loaded:', this.userPrivileges);
      console.log('User info:', this.userInfo);
      
      return this.userPrivileges;
    } catch (error) {
      console.error('Error fetching user privileges:', error);
      throw error;
    }
  }

  /**
   * Initialize privilege manager by fetching both all privileges and user privileges
   */
  public async initialize(): Promise<void> {
    try {
      console.log('Initializing PrivilegeManager...');
      
      // Fetch all privileges and user privileges in parallel
      await Promise.all([
        this.fetchAllPrivileges(),
        this.fetchUserPrivileges()
      ]);
      
      this.isInitialized = true;
      console.log('PrivilegeManager initialized successfully');
      console.log('User info:', this.userInfo);
      console.log('User privileges:', this.userPrivileges);
    } catch (error) {
      console.error('Failed to initialize PrivilegeManager:', error);
      
      // Try to get user info from localStorage as fallback
      const username = localStorage.getItem('constelli_username');
      if (username) {
        // Try to determine if user is admin from username
        if (username.toLowerCase() === 'admin') {
          console.log('Admin user detected from username, setting admin role');
          this.userInfo = {
            userId: username,
            userName: 'Administrator',
            roleId: 1,
            roleName: 'Administrator',
          };
        }
      }
      
      // Set empty arrays as fallback
      if (!this.userPrivileges || this.userPrivileges.length === 0) {
      this.userPrivileges = [];
      }
      if (!this.allPrivileges || this.allPrivileges.length === 0) {
      this.allPrivileges = [];
      }
      
      this.isInitialized = true; // Mark as initialized even with error to prevent infinite retries
      console.log('PrivilegeManager initialized with fallback data');
    }
  }

  /**
   * Check if user has a specific privilege by name
   */
  public hasPrivilege(privilegeName: string): boolean {
    if (!this.isInitialized) {
      console.warn('PrivilegeManager not initialized. Returning false for privilege check:', privilegeName);
      return false;
    }
    
    // Administrator role has all privileges
    if (this.userInfo?.roleName?.toLowerCase() === 'administrator') {
      console.log(`Administrator role detected - granting access to privilege "${privilegeName}"`);
      return true;
    }
    
    const hasPrivilege = this.userPrivileges.some(
      privilege => privilege.PrevilageName === privilegeName
    );
    
    console.log(`Checking privilege "${privilegeName}":`, hasPrivilege);
    return hasPrivilege;
  }

  /**
   * Check if user has a specific privilege by ID
   */
  public hasPrivilegeById(privilegeId: number): boolean {
    if (!this.isInitialized) {
      console.warn('PrivilegeManager not initialized. Returning false for privilege check by ID:', privilegeId);
      return false;
    }
    
    // Administrator role has all privileges
    if (this.userInfo?.roleName?.toLowerCase() === 'administrator') {
      console.log(`Administrator role detected - granting access to privilege ID ${privilegeId}`);
      return true;
    }
    
    const hasPrivilege = this.userPrivileges.some(
      privilege => privilege.PrevilageId === privilegeId
    );
    
    console.log(`Checking privilege by ID ${privilegeId}:`, hasPrivilege);
    return hasPrivilege;
  }

  /**
   * Check if user has any of the specified privileges
   */
  public hasAny(privilegeNamesOrIds: (string | number)[]): boolean {
    if (!this.isInitialized) {
      console.warn('PrivilegeManager not initialized. Returning false for privilege check:', privilegeNamesOrIds);
      return false;
    }
    
    const hasAnyPrivilege = privilegeNamesOrIds.some(privilege => {
      if (typeof privilege === 'string') {
        return this.hasPrivilege(privilege);
      } else {
        return this.hasPrivilegeById(privilege);
      }
    });
    
    console.log(`Checking any of privileges ${privilegeNamesOrIds}:`, hasAnyPrivilege);
    return hasAnyPrivilege;
  }

  /**
   * Check if user has all of the specified privileges
   */
  public hasAll(privilegeNamesOrIds: (string | number)[]): boolean {
    if (!this.isInitialized) {
      console.warn('PrivilegeManager not initialized. Returning false for privilege check:', privilegeNamesOrIds);
      return false;
    }
    
    const hasAllPrivileges = privilegeNamesOrIds.every(privilege => {
      if (typeof privilege === 'string') {
        return this.hasPrivilege(privilege);
      } else {
        return this.hasPrivilegeById(privilege);
      }
    });
    
    console.log(`Checking all of privileges ${privilegeNamesOrIds}:`, hasAllPrivileges);
    return hasAllPrivileges;
  }

  /**
   * Get all user privileges
   */
  public getPrivileges(): UserPrivilege[] {
    return [...this.userPrivileges];
  }

  /**
   * Get all available privileges in the system
   */
  public getAllPrivileges(): Privilege[] {
    return [...this.allPrivileges];
  }

  /**
   * Get user information
   */
  public getUserInfo(): { userId: string; userName: string; roleId: number; roleName: string } | null {
    return this.userInfo;
  }

  /**
   * Check if privilege manager is initialized
   */
  public isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Refresh user privileges (useful when role changes)
   */
  public async refreshUserPrivileges(): Promise<void> {
    try {
      console.log('Refreshing user privileges...');
      await this.fetchUserPrivileges();
      console.log('User privileges refreshed successfully');
    } catch (error) {
      console.error('Failed to refresh user privileges:', error);
      throw error;
    }
  }

  /**
   * Clear all privilege data (useful for logout)
   */
  public clear(): void {
    console.log('Clearing PrivilegeManager data...');
    this.userPrivileges = [];
    this.allPrivileges = [];
    this.userInfo = null;
    this.isInitialized = false;
  }

  /**
   * Get privilege mapping for UI features
   * This maps privilege names to UI features/pages
   */
  public getPrivilegeMapping(): Record<string, string[]> {
    return {
      'Products': ['/products'],
      'View Products': ['/products'],
      'Add Products': ['/create-product'],
      'Edit Products': ['/edit-product'],
      'Delete Products': ['/products'],
      'Projects': ['/projects'],
      'View Projects': ['/projects'],
      'Add Projects': ['/create-project'],
      'Edit Projects': ['/edit-project'],
      'Delete Projects': ['/projects'],
      'Purchases': ['/purchases'],
      'Raise Indent': ['/raise-indent', '/create-indent'],
      'Add Indent': ['/create-indent'],
      'View Indent': ['/raise-indent'],
      'getIndentByNumber': ['/raise-indent'],
      'Transfer Inventory': ['/transfer-inventory', '/new-transfer'],
      'Accept Inventory': ['/accept-inventory'],
      'Gate Pass': ['/gate-pass'],
      'User Management': ['/user-management'],
    };
  }
}

// Export singleton instance
export const privilegeManager = PrivilegeManager.getInstance();
