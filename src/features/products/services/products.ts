import { getApiUrl, API_CONFIG } from '@/shared/config/api';

export interface Product {
  ProductId: number;
  ProductName: string;
  PartNumber: string;
  Barcode?: string;
  ComponentValue: string;
  ComponentUnits: string;
  BinLocation: string;
  HSNCode: string;
  PurchaseGST: number;
  CostOfPurchase: number;
  Available: number;
  IsAsset: boolean;
  IsConsumable: boolean;
  HasSerialNumber: boolean;
  Division: string;
  ROL: number;
  CategoryName: string | null;
  ProjectName: string | null;
}

export interface ProductsResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Product[];
  TotalRecords: number;
}

export interface AddProductRequest {
  product_desc: string;
  part_num: string;
  Barcode?: string;
  comp_val: string;
  comp_unit: string;
  bin_loc: string;
  OP_stock: number;
  hsn_code: string;
  purchase_gst: number;
  cost_of_purchase: number;
  Category: string;
  project: string;
  asset: boolean;
  consumable: boolean;
  has_serial_number: boolean;
  Division: string;
  ROL: number;
}

export interface AddProductResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Array<{ Column1: number }>;
  TotalRecords: number;
}

export interface DeleteProductRequest {
  Code: number;
}

export interface DeleteProductResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: any[];
  TotalRecords: number;
}

export interface UpdateProductRequest {
  ProductId: number;
  ProductName: string;
  PartNumber: string;
  ComponentValue: string;
  ComponentUnits: string;
  BinLocation: string;
  HSNCode: string;
  PurchaseGST: number;
  CostOfPurchase: number;
  IsAsset: boolean;
  IsConsumable: boolean;
  HasSerialNumber: boolean;
  CategoryId: number;
  ProjectId: number;
  Division: string;
  ROL: string;
}

export interface UpdateProductResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: any;
  TotalRecords: number;
}

export interface OPUpdateQtyRequest {
  ProductCode: number;
  LocationID: number;
  Qty: number;
}

export interface OPUpdateQtyResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: any;
  TotalRecords: number;
}


export class ProductsService {
  static async getProducts(searchValue?: string): Promise<ProductsResponse> {
    try {
      // Build URL with search parameters
      let url = getApiUrl(API_CONFIG.ENDPOINTS.PRODUCTS);
      const params = new URLSearchParams({
        PageStart: '0',
        MaxRecords: '0'
      });
      
      if (searchValue && searchValue.trim()) {
        params.append('FilterValue', searchValue.trim());
      }
      
      url += `?${params.toString()}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...this.getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
      });

      if (!response.ok) {
        console.error('Products fetch error:', response.status);
        throw new Error(`Failed to fetch products: ${response.status}`);
      }

      const data: ProductsResponse = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching products:', error);
      throw error;
    }
  }

  static async addProduct(productData: AddProductRequest): Promise<AddProductResponse> {
    try {
      const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.ADD_PRODUCT), {
        method: 'POST',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...this.getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
        body: JSON.stringify(productData),
      });

      if (!response.ok) {
        console.error('Add product error:', response.status);
        throw new Error(`Failed to add product: ${response.status}`);
      }

      const data: AddProductResponse = await response.json();
      return data;
    } catch (error) {
      console.error('Error adding product:', error);
      throw error;
    }
  }

  static async deleteProduct(productId: number): Promise<DeleteProductResponse> {
    try {
      const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.DELETE_PRODUCT), {
        method: 'DELETE',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...this.getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
        body: JSON.stringify({ Code: productId }),
      });

      if (!response.ok) {
        console.error('Delete product error:', response.status);
        throw new Error(`Failed to delete product: ${response.status}`);
      }

      const data: DeleteProductResponse = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting product:', error);
      throw error;
    }
  }

  static async updateProduct(productData: UpdateProductRequest): Promise<UpdateProductResponse> {
    try {
      const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.UPDATE_PRODUCT), {
        method: 'PUT',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...this.getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
        body: JSON.stringify(productData),
      });

      if (!response.ok) {
        console.error('Update product error:', response.status);
        throw new Error(`Failed to update product: ${response.status}`);
      }

      const data: UpdateProductResponse = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating product:', error);
      throw error;
    }
  }

  static async updateQuantity(updateData: OPUpdateQtyRequest): Promise<OPUpdateQtyResponse> {
    try {
      const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.OP_UPDATE_QTY), {
        method: 'PUT',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...this.getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        console.error('Update quantity error:', response.status);
        throw new Error(`Failed to update quantity: ${response.status}`);
      }

      const data: OPUpdateQtyResponse = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating quantity:', error);
      throw error;
    }
  }

  private static getAuthHeaders(): Record<string, string> {
    // Import AuthService dynamically to avoid circular dependencies
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}
