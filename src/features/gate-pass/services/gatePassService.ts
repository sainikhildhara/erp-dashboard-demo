/**
 * Gate Pass API Service
 * 
 * This service handles all gate pass-related API calls including:
 * - Creating external gate passes
 * - Data transformation
 * - Error handling
 * - Bearer token authentication
 */

import { API_CONFIG, getApiUrl, apiFetch } from '@/shared/config/api';

export interface OriginDetails {
  name: string;
  locality: string;
  company: string;
  state: string;
  phone: string;
  gstin: string;
  email: string;
  billing_address: string;
}

export interface ShippingDetails {
  name: string;
  locality: string;
  company: string;
  state: string;
  phone: string;
  gstin: string;
  email: string;
  billing_address: string;
}

export interface ProductDetail {
  productid: number;
  product_name: string;
  part_number: string;
  quantity: number;
  serial_number: string;
  hsn_code: string;
}

export interface CreateGatePassRequest {
  origin_details: OriginDetails;
  shipping_details: ShippingDetails;
  from_project: number;
  to_project: number;
  product_details: ProductDetail[];
  gate_pass_date: string;
  gate_pass_number: string;
  STNno?: string;
  not_returnable: boolean;
  carriedby: string;
}

export interface CreateInternalGatePassRequest {
  from_project: string;
  to_project: string;
  employee_name: string;
  employee_id: string;
  purpose: string;
  authorized_by: string;
  remarks: string;
  product_details: ProductDetail[];
  gate_pass_date: string;
  gate_pass_number: string;
  STNno?: string;
  not_returnable: boolean;
  carriedby: string;
}

export interface GatePassResponse {
  GatePassID: number;
  GatePassNo: string;
  GatePassType: string;
}

export interface CreateGatePassApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: GatePassResponse[];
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
 * Creates a new external gate pass
 * @param gatePassData - Gate pass data to create
 * @returns Promise<GatePassResponse[]> - Created gate pass data
 */
export const createExternalGatePass = async (gatePassData: CreateGatePassRequest): Promise<GatePassResponse[]> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.CREATE_GATE_PASS);
    console.log('Creating external gate pass at:', url);
    console.log('Gate pass data:', gatePassData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(gatePassData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Create Gate Pass API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to create gate passes.');
      } else if (response.status === 404) {
        throw new Error('Create Gate Pass API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: CreateGatePassApiResponse = await response.json();
    console.log('Create Gate Pass API response:', data);

    // Check if the API response indicates success
    if (data.status !== 0) {
      throw new Error(`API error: ${data.message}`);
    }

    console.log('Gate pass created successfully:', data.data);
    return data.data;
  } catch (error) {
    console.error('Error creating gate pass:', error);
    throw error;
  }
};

/**
 * Creates a new internal gate pass
 * @param gatePassData - Internal gate pass data to create
 * @returns Promise<GatePassResponse[]> - Created gate pass data
 */
export const createInternalGatePass = async (gatePassData: CreateInternalGatePassRequest): Promise<GatePassResponse[]> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.CREATE_GATE_PASS);
    console.log('Creating internal gate pass at:', url);
    console.log('Internal gate pass data:', gatePassData);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(gatePassData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Create Internal Gate Pass API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to create gate passes.');
      } else if (response.status === 404) {
        throw new Error('Create Gate Pass API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: CreateGatePassApiResponse = await response.json();
    console.log('Create Internal Gate Pass API response:', data);

    // Check if the API response indicates success
    if (data.status !== 0) {
      throw new Error(`API error: ${data.message}`);
    }

    console.log('Internal gate pass created successfully:', data.data);
    return data.data;
  } catch (error) {
    console.error('Error creating internal gate pass:', error);
    throw error;
  }
};

/**
 * Transforms form data to API request format for external gate pass
 * @param formData - Form data from the gate pass page
 * @returns Formatted data for API request
 */
export const transformFormDataToApiRequest = (formData: {
  billingDetails: any;
  shippingDetails: any;
  projectDetails: any;
  products: any[];
  gatePassDate: string;
  gatePassNumber: string;
  stnNo?: string;
  notReturnable: boolean;
  carriedBy: string;
}): CreateGatePassRequest => {
  return {
    origin_details: {
      name: formData.billingDetails.name || '',
      locality: formData.billingDetails.locality || '',
      company: formData.billingDetails.company || '',
      state: formData.billingDetails.state || '',
      phone: formData.billingDetails.phone || '',
      gstin: formData.billingDetails.gstin || '',
      email: formData.billingDetails.email || '',
      billing_address: formData.billingDetails.address || '',
    },
    shipping_details: {
      name: formData.shippingDetails.name || '',
      locality: formData.shippingDetails.locality || '',
      company: formData.shippingDetails.company || '',
      state: formData.shippingDetails.state || '',
      phone: formData.shippingDetails.phone || '',
      gstin: formData.shippingDetails.gstin || '',
      email: formData.shippingDetails.email || '',
      billing_address: formData.shippingDetails.address || '',
    },
    from_project: parseInt(formData.projectDetails.fromProject) || 0,
    to_project: parseInt(formData.projectDetails.toProject) || 0,
    product_details: formData.products.map(product => ({
      productid: product.id,
      product_name: product.productName,
      part_number: product.partNumber,
      quantity: product.quantity,
      serial_number: product.serialNumber,
      hsn_code: product.hsn,
    })),
    gate_pass_date: formData.gatePassDate,
    gate_pass_number: formData.gatePassNumber,
    STNno: formData.stnNo,
    not_returnable: formData.notReturnable,
    carriedby: formData.carriedBy || '',
  };
};

/**
 * Transforms form data to API request format for internal gate pass
 * @param formData - Form data from the internal gate pass page
 * @returns Formatted data for API request
 */
export const transformInternalFormDataToApiRequest = (formData: {
  internalDetails: any;
  products: any[];
  gatePassDate: string;
  gatePassNumber: string;
  stnNo?: string;
  notReturnable: boolean;
  carriedBy: string;
}): CreateInternalGatePassRequest => {
  return {
    from_project: formData.internalDetails.fromProject || '',
    to_project: formData.internalDetails.toProject || '',
    employee_name: '', // Ignored field
    employee_id: '', // Ignored field
    purpose: '', // Ignored field
    authorized_by: '', // Ignored field
    remarks: '', // Ignored field
    product_details: formData.products.map(product => ({
      productid: product.id,
      product_name: product.productName,
      part_number: product.partNumber,
      quantity: product.quantity,
      serial_number: product.serialNumber,
      hsn_code: product.hsn,
    })),
    gate_pass_date: formData.gatePassDate,
    gate_pass_number: formData.gatePassNumber,
    STNno: formData.stnNo,
    not_returnable: formData.notReturnable,
    carriedby: formData.carriedBy || '',
  };
};
