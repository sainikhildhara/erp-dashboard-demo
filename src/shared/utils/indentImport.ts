import * as XLSX from 'xlsx';
import { Product } from '@/features/products/services/products';

export interface IndentImportRow {
  rowNumber: number;
  partNumber?: string;
  barcode?: string;
  quantity?: number;
  errors: string[];
  product?: Product;
}

export interface IndentImportResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  rows: IndentImportRow[];
}

/**
 * Parse Excel file for indent products
 * Expected columns: Part Number, Barcode, and Quantity
 */
export const parseIndentExcelFile = async (
  file: File,
  allProducts: Product[]
): Promise<IndentImportResult> => {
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

        // Create map for quick product lookup by Part Number
        // Since multiple products can have the same Part Number but different barcodes,
        // we store an array of products for each Part Number
        const productsByPartNumber = new Map<string, Product[]>();

        allProducts.forEach((product) => {
          if (product.PartNumber) {
            const partNumberKey = product.PartNumber.toLowerCase().trim();
            if (!productsByPartNumber.has(partNumberKey)) {
              productsByPartNumber.set(partNumberKey, []);
            }
            productsByPartNumber.get(partNumberKey)!.push(product);
          }
        });

        // Validate and process rows
        const rows: IndentImportRow[] = jsonData.map((row: any, index: number) => {
          const rowNumber = index + 2; // +2 because Excel rows are 1-indexed and we skip header
          const errors: string[] = [];
          let product: Product | undefined;

          // Get Part Number and Barcode from Excel (case-insensitive column matching)
          const partNumber = row['Part Number'] || row.PartNumber || row['part number'] || row.partNumber;
          const barcode = row.Barcode || row.barcode;
          const quantity = row.Quantity || row.quantity;

          // Validate required fields
          const partNumberStr = partNumber ? String(partNumber).trim() : '';
          const barcodeStr = barcode ? String(barcode).trim() : '';
          const quantityValue = quantity !== undefined && quantity !== null && quantity !== '' 
            ? Number(quantity) 
            : undefined;

          if (!partNumberStr) {
            errors.push('Part Number is required.');
          }

          if (!barcodeStr) {
            errors.push('Barcode is required.');
          }

          if (quantityValue === undefined || isNaN(quantityValue) || quantityValue <= 0) {
            errors.push('Quantity is required and must be greater than 0.');
          }

          // Find product by Part Number and Barcode
          if (partNumberStr && barcodeStr) {
            const partNumberKey = partNumberStr.toLowerCase();
            const productsWithPartNumber = productsByPartNumber.get(partNumberKey);
            
            if (!productsWithPartNumber || productsWithPartNumber.length === 0) {
              errors.push(`Product not found with Part Number "${partNumberStr}".`);
            } else {
              // Find the product that matches both Part Number and Barcode
              const barcodeLower = barcodeStr.toLowerCase().trim();
              product = productsWithPartNumber.find(p => 
                p.Barcode && p.Barcode.toLowerCase().trim() === barcodeLower
              );
              
              if (!product) {
                // List available barcodes for this Part Number to help with debugging
                const availableBarcodes = productsWithPartNumber
                  .map(p => p.Barcode || 'N/A')
                  .join(', ');
                errors.push(`Product with Part Number "${partNumberStr}" and Barcode "${barcodeStr}" not found. Available barcodes for this Part Number: ${availableBarcodes}`);
              }
            }
          } else if (partNumberStr && !barcodeStr) {
            // This case is already handled by the barcode validation above
          }

          return {
            rowNumber,
            partNumber: partNumberStr || undefined,
            barcode: barcodeStr || undefined,
            quantity: quantityValue && !isNaN(quantityValue) ? quantityValue : undefined,
            errors,
            product,
          };
        });

        // Calculate statistics
        const validRows = rows.filter(r => r.errors.length === 0).length;
        const invalidRows = rows.filter(r => r.errors.length > 0).length;

        resolve({
          totalRows: rows.length,
          validRows,
          invalidRows,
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

