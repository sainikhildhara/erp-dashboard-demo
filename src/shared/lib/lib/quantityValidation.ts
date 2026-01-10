import { API_CONFIG, getApiUrl } from '../config/api';

// Interface for available quantity response
export interface AvailableQuantityResponse {
  Header: unknown[];
  EditableColumns: unknown[];
  ValueChangeColumns: unknown[];
  TwoFields: unknown[];
  status: number;
  message: string;
  data: Array<{ IsAvailableQty: number }>;
  TotalRecords: number;
}

// Validation result interface
export interface ValidationResult {
  isValid: boolean;
  availableQty?: number;
  message: string;
}

// Available quantity validation function
export const checkAvailableQuantity = async (projectId: number, productCode: string, selectedQuantity: number): Promise<ValidationResult> => {
  try {
    const url = getApiUrl(`${API_CONFIG.ENDPOINTS.AVAILABLE_QUANTITY}?ProjectID=${projectId}&ProductCode=${productCode}`);
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('constelli_access_token')}`
      }
    });

    if (response.ok) {
      const data: AvailableQuantityResponse = await response.json();
      if (data.status === 0 && data.data && data.data.length > 0) {
        const availableQty = data.data[0].IsAvailableQty;
        if (selectedQuantity > availableQty) {
          return {
            isValid: false,
            availableQty: availableQty,
            message: `Quantity not available. Available quantity is ${availableQty}`
          };
        } else {
          return {
            isValid: true,
            availableQty: availableQty,
            message: `Quantity validated successfully. Available quantity is ${availableQty}`
          };
        }
      } else {
        return {
          isValid: false,
          message: 'Unable to fetch available quantity'
        };
      }
    } else {
      return {
        isValid: false,
        message: 'Error fetching available quantity'
      };
    }
  } catch (error) {
    console.error('Error checking available quantity:', error);
    return {
      isValid: false,
      message: 'Error checking available quantity'
    };
  }
};
