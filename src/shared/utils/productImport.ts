import * as XLSX from 'xlsx';
import { Product } from '@/pages/Products';

export interface ImportProductRow {
  rowNumber: number;
  data: {
    ProductName?: string;
    PartNumber?: string;
    Barcode?: string;
    ComponentValue?: string;
    ComponentUnits?: string;
    BinLocation?: string;
    HSNCode?: string;
    PurchaseGST?: number;
    CostOfPurchase?: number;
    Available?: number;
    IsAsset?: boolean;
    IsConsumable?: boolean;
    HasSerialNumber?: boolean;
    Division?: string;
    ROL?: number;
    CategoryName?: string;
    ProjectName?: string;
  };
  errors: string[];
  warnings: string[];
  isUpdate: boolean; // true if product exists (matched by PartNumber or Barcode)
  existingProductId?: number;
}

export interface ImportPreview {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  newProducts: number;
  updateProducts: number;
  rows: ImportProductRow[];
}

// Validate a single row
const validateRow = (
  row: any,
  rowNumber: number,
  existingProducts: Map<string, Product>, // key: PartNumber or Barcode
  projects: Array<{ ProjectId: number; ProjectName: string }>
): ImportProductRow => {
  const errors: string[] = [];
  const warnings: string[] = [];
  let isUpdate = false;
  let existingProductId: number | undefined;

  // Product Name is required
  if (!row.ProductName || String(row.ProductName).trim() === '') {
    errors.push('Product Name is required');
  }

  // PartNumber or Barcode is required for matching existing products
  const partNumber = row.PartNumber ? String(row.PartNumber).trim() : '';
  const barcode = row.Barcode ? String(row.Barcode).trim() : '';
  
  if (!partNumber && !barcode) {
    errors.push('Either Part Number or Barcode is required');
  }

  // Check if product exists
  if (partNumber && existingProducts.has(partNumber)) {
    isUpdate = true;
    existingProductId = existingProducts.get(partNumber)?.ProductId;
  } else if (barcode && existingProducts.has(barcode)) {
    isUpdate = true;
    existingProductId = existingProducts.get(barcode)?.ProductId;
  }

  // Validate numeric fields
  if (row.ComponentValue !== undefined && isNaN(Number(row.ComponentValue))) {
    warnings.push('Component Value should be a number');
  }
  
  if (row.PurchaseGST !== undefined && isNaN(Number(row.PurchaseGST))) {
    warnings.push('Purchase GST should be a number');
  }
  
  if (row.CostOfPurchase !== undefined && isNaN(Number(row.CostOfPurchase))) {
    warnings.push('Cost of Purchase should be a number');
  }
  
  if (row.Available !== undefined && isNaN(Number(row.Available))) {
    warnings.push('Available quantity should be a number');
  }
  
  if (row.ROL !== undefined && isNaN(Number(row.ROL))) {
    warnings.push('ROL should be a number');
  }

  // Validate boolean fields
  if (row.IsAsset !== undefined && row.IsAsset !== true && row.IsAsset !== false && row.IsAsset !== 'Yes' && row.IsAsset !== 'No' && row.IsAsset !== 'Y' && row.IsAsset !== 'N' && row.IsAsset !== 1 && row.IsAsset !== 0 && row.IsAsset !== '') {
    warnings.push('IsAsset should be Yes/No or true/false');
  }
  
  if (row.IsConsumable !== undefined && row.IsConsumable !== true && row.IsConsumable !== false && row.IsConsumable !== 'Yes' && row.IsConsumable !== 'No' && row.IsConsumable !== 'Y' && row.IsConsumable !== 'N' && row.IsConsumable !== 1 && row.IsConsumable !== 0 && row.IsConsumable !== '') {
    warnings.push('IsConsumable should be Yes/No or true/false');
  }
  
  if (row.HasSerialNumber !== undefined && row.HasSerialNumber !== true && row.HasSerialNumber !== false && row.HasSerialNumber !== 'Yes' && row.HasSerialNumber !== 'No' && row.HasSerialNumber !== 'Y' && row.HasSerialNumber !== 'N' && row.HasSerialNumber !== 1 && row.HasSerialNumber !== 0 && row.HasSerialNumber !== '') {
    warnings.push('HasSerialNumber should be Yes/No or true/false');
  }

  // Validate project name if provided
  if (row.ProjectName && typeof row.ProjectName === 'string') {
    const projectExists = projects.some(p => p.ProjectName.toLowerCase() === row.ProjectName.toLowerCase());
    if (!projectExists) {
      warnings.push(`Project "${row.ProjectName}" not found. Will be ignored if not valid.`);
    }
  }

  return {
    rowNumber,
    data: {
      ProductName: row.ProductName ? String(row.ProductName).trim() : '',
      PartNumber: partNumber,
      Barcode: barcode,
      ComponentValue: row.ComponentValue !== undefined ? String(row.ComponentValue).trim() : '',
      ComponentUnits: row.ComponentUnits ? String(row.ComponentUnits).trim() : '',
      BinLocation: row.BinLocation ? String(row.BinLocation).trim() : '',
      HSNCode: row.HSNCode ? String(row.HSNCode).trim() : '',
      PurchaseGST: row.PurchaseGST !== undefined && !isNaN(Number(row.PurchaseGST)) ? Number(row.PurchaseGST) : undefined,
      CostOfPurchase: row.CostOfPurchase !== undefined && !isNaN(Number(row.CostOfPurchase)) ? Number(row.CostOfPurchase) : undefined,
      Available: row.Available !== undefined && !isNaN(Number(row.Available)) ? Number(row.Available) : undefined,
      IsAsset: row.IsAsset === true || row.IsAsset === 'Yes' || row.IsAsset === 'Y' || row.IsAsset === 1,
      IsConsumable: row.IsConsumable === true || row.IsConsumable === 'Yes' || row.IsConsumable === 'Y' || row.IsConsumable === 1,
      HasSerialNumber: row.HasSerialNumber === true || row.HasSerialNumber === 'Yes' || row.HasSerialNumber === 'Y' || row.HasSerialNumber === 1,
      Division: row.Division ? String(row.Division).trim() : '',
      ROL: row.ROL !== undefined && !isNaN(Number(row.ROL)) ? Number(row.ROL) : undefined,
      CategoryName: row.CategoryName ? String(row.CategoryName).trim() : '',
      ProjectName: row.ProjectName ? String(row.ProjectName).trim() : '',
    },
    errors,
    warnings,
    isUpdate,
    existingProductId,
  };
};

// Parse Excel file and create import preview
export const parseExcelFile = async (
  file: File,
  existingProducts: Product[],
  projects: Array<{ ProjectId: number; ProjectName: string }>
): Promise<ImportPreview> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Get the first sheet
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { raw: false });

        if (jsonData.length === 0) {
          reject(new Error('The Excel file is empty'));
          return;
        }

        // Create a map of existing products by PartNumber and Barcode
        const existingProductsMap = new Map<string, Product>();
        existingProducts.forEach((product) => {
          if (product.PartNumber) {
            existingProductsMap.set(product.PartNumber, product);
          }
          // Note: Barcode field doesn't exist in Product interface, but we'll handle it if it's in the import
        });

        // Validate all rows
        const rows: ImportProductRow[] = jsonData.map((row: any, index: number) => 
          validateRow(row, index + 2, existingProductsMap, projects) // +2 because Excel rows are 1-indexed and we skip header
        );

        // Calculate statistics
        const validRows = rows.filter(r => r.errors.length === 0).length;
        const invalidRows = rows.filter(r => r.errors.length > 0).length;
        const newProducts = rows.filter(r => !r.isUpdate && r.errors.length === 0).length;
        const updateProducts = rows.filter(r => r.isUpdate && r.errors.length === 0).length;

        resolve({
          totalRows: rows.length,
          validRows,
          invalidRows,
          newProducts,
          updateProducts,
          rows,
        });
      } catch (error) {
        console.error('Error parsing Excel file:', error);
        reject(new Error('Failed to parse Excel file. Please ensure it is a valid .xlsx file.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read the file'));
    };

    reader.readAsArrayBuffer(file);
  });
};

// Transform import row to API format
export const transformImportRowToApiFormat = (
  row: ImportProductRow,
  projects: Array<{ ProjectId: number; ProjectName: string }>,
  defaultProjectId?: number
) => {
  // Find project by name or use default
  let projectId = defaultProjectId;
  if (row.data.ProjectName) {
    const project = projects.find(p => p.ProjectName.toLowerCase() === row.data.ProjectName?.toLowerCase());
    if (project) {
      projectId = project.ProjectId;
    }
  }

  return {
    ProductName: row.data.ProductName || '',
    PartNumber: row.data.PartNumber || '',
    ComponentValue: row.data.ComponentValue || '',
    ComponentUnits: row.data.ComponentUnits || '',
    BinLocation: row.data.BinLocation || '',
    HSNCode: row.data.HSNCode || '',
    PurchaseGST: row.data.PurchaseGST ?? 0,
    CostOfPurchase: row.data.CostOfPurchase ?? 0,
    OpeningStock: row.data.Available ?? 0,
    IsAsset: row.data.IsAsset ?? false,
    IsConsumable: row.data.IsConsumable ?? false,
    HasSerialNumber: row.data.HasSerialNumber ?? false,
    Division: row.data.Division || '',
    ROL: row.data.ROL ?? 0,
    CategoryName: row.data.CategoryName || '',
    ProjectId: projectId || 1, // Default to 1 if no project found
  };
};

