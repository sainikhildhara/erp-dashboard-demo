import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
// Import both as side-effect (extends jsPDF) and as function
import 'jspdf-autotable';
import autoTableFn from 'jspdf-autotable';
import { format } from 'date-fns';
import { Product } from '@/pages/Products';

// Unified Operation interface for Reports export
export interface UnifiedOperation {
  id: string;
  operationType: 'quantity' | 'indent' | 'transfer' | 'supplier';
  productName: string;
  partNumber: string;
  barcode: string | null;
  createdOn: string;
  createdBy?: string;
  updatedOn?: string;
  locationName?: string;
  qty?: number;
  operation?: string;
  indentNo?: string;
  indentQty?: number;
  projectName?: string;
  status?: string;
  isAsset?: boolean;
  isConsumable?: boolean;
  isInternal?: boolean;
  isExternal?: boolean;
  fromProject?: string;
  toProject?: string;
  inTransit?: number;
  transferred?: number;
  rejected?: number;
  serialNumber?: string | null;
  stnNo?: number;
  supplierQuantity?: number;
  costOfPurchase?: number;
  purchaseGST?: number;
  hsnCode?: string;
  compVal?: string;
  compUnit?: string;
  binLoc?: string;
  division?: string;
  totalCost?: number;
  hasSerialNumber?: boolean;
  supplierID?: number;
  supplierInvoiceID?: number;
  company?: number;
}

// Excel Export Function
export const exportToExcel = async (
  products: Product[],
  filters: {
    searchQuery: string;
    selectedProjectFilter: string;
  },
  getAuthHeaders: () => Record<string, string>
) => {
  try {
    // Prepare data for Excel export
    const exportData = products.map((product) => ({
      'Product ID': product.ProductId,
      'Product Name': product.ProductName,
      'Part Number': product.PartNumber,
      'Component Value': product.ComponentValue,
      'Component Units': product.ComponentUnits,
      'Bin Location': product.BinLocation,
      'HSN Code': product.HSNCode,
      'Purchase GST': product.PurchaseGST,
      'Cost of Purchase': product.CostOfPurchase,
      'Available Quantity': product.Available,
      'Category': product.CategoryName || 'N/A',
      'Project': product.ProjectName,
      'Division': product.Division,
      'ROL': product.ROL,
      'Type': product.IsAsset ? 'Asset' : (product.IsConsumable ? 'Consumable' : 'Unknown'),
      'Serial Number': product.HasSerialNumber ? 'Yes' : 'No',
    }));

    // Create a new workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    // Set column widths
    const columnWidths = [
      { wch: 12 }, // Product ID
      { wch: 30 }, // Product Name
      { wch: 18 }, // Part Number
      { wch: 14 }, // Component Value
      { wch: 12 }, // Component Units
      { wch: 16 }, // Bin Location
      { wch: 10 }, // HSN Code
      { wch: 14 }, // Purchase GST
      { wch: 14 }, // Cost of Purchase
      { wch: 18 }, // Available Quantity
      { wch: 20 }, // Category
      { wch: 22 }, // Project
      { wch: 16 }, // Division
      { wch: 10 }, // ROL
      { wch: 14 }, // Type
      { wch: 16 }, // Serial Number
    ];
    worksheet['!cols'] = columnWidths;

    // Add the worksheet to the workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');

    // Generate filename with filters
    const searchPart = filters.searchQuery ? `_search-${filters.searchQuery.substring(0, 20)}` : '';
    const projectPart = filters.selectedProjectFilter !== 'All' ? `_project-${filters.selectedProjectFilter.substring(0, 20)}` : '';
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `Products_${timestamp}${searchPart}${projectPart}.xlsx`;

    // Write the file
    XLSX.writeFile(workbook, filename);
    
    return { success: true, filename };
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    throw new Error('Failed to export products to Excel. Please try again.');
  }
};

// PDF Export Function
export const exportToPDF = async (
  products: Product[],
  filters: {
    searchQuery: string;
    selectedProjectFilter: string;
  },
  companyName: string = 'Enterprise Inventory ERP'
) => {
  try {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    // Header
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    const tableStartY = 40;

    // Header
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text('Products List', margin, 15);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Company: ${companyName}`, margin, 22);
    
    const exportDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    doc.text(`Exported: ${exportDate}`, margin, 27);

    // Filter information
    if (filters.searchQuery || filters.selectedProjectFilter !== 'All') {
      const filterText = [
        filters.searchQuery ? `Search: ${filters.searchQuery}` : '',
        filters.selectedProjectFilter !== 'All' ? `Project: ${filters.selectedProjectFilter}` : '',
      ].filter(Boolean).join(', ');
      doc.setFontSize(8);
      doc.text(`Filters: ${filterText}`, margin, 32);
    }

    // Prepare table data with null/undefined checks
    // Added: Division, ROL, Type, Serial Number
    const tableData = products.map((product) => [
      product.ProductId?.toString() || '',
      (product.ProductName || '').substring(0, 30),
      (product.PartNumber || '').substring(0, 15),
      product.ComponentValue || '',
      product.ComponentUnits || '',
      (product.BinLocation || '').substring(0, 15),
      product.HSNCode || '',
      (product.CostOfPurchase ?? 0).toFixed(2),
      (product.Available ?? 0).toString(),
      product.CategoryName || 'N/A',
      (product.ProjectName || '').substring(0, 20),
      product.Division || '',
      (product.ROL ?? 0).toString(),
      product.IsAsset ? 'Asset' : (product.IsConsumable ? 'Consumable' : 'Unknown'),
      product.HasSerialNumber ? 'Yes' : 'No',
    ]);

    // Table headers
    const headers = [
      ['ID', 'Product Name', 'Part Number', 'Value', 'Units', 'Location', 'HSN', 'Cost', 'Stock', 'Category', 'Project', 'Division', 'ROL', 'Type', 'Serial Number'],
    ];

    // Validate products data
    if (!products || products.length === 0) {
      throw new Error('No products to export. Please ensure there are products in the list.');
    }

    // Try using autoTable - first as method (from side-effect import), then as function
    let autoTableToUse: any;
    
    // Check if doc has autoTable method (from side-effect import)
    if (typeof (doc as any).autoTable === 'function') {
      autoTableToUse = (doc as any).autoTable.bind(doc);
      // Call as method (single parameter)
      (doc as any).autoTable({
        head: headers,
        body: tableData,
        startY: tableStartY,
        styles: {
          fontSize: 7,
          cellPadding: 2,
        },
        headStyles: {
          fillColor: [66, 139, 202],
          textColor: 255,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245],
        },
        columnStyles: {
          0: { cellWidth: 12 },   // ID
          1: { cellWidth: 34 },   // Product Name
          2: { cellWidth: 20 },   // Part Number
          3: { cellWidth: 14 },   // Value
          4: { cellWidth: 14 },   // Units
          5: { cellWidth: 18 },   // Location
          6: { cellWidth: 16 },   // HSN
          7: { cellWidth: 18 },   // Cost
          8: { cellWidth: 16 },   // Stock
          9: { cellWidth: 18 },   // Category
          10: { cellWidth: 22 },  // Project
          11: { cellWidth: 18 },  // Division
          12: { cellWidth: 12 },  // ROL
          13: { cellWidth: 16 },  // Type
          14: { cellWidth: 20 },  // Serial Number
        },
        margin: { left: margin, right: margin },
        didDrawPage: (data: any) => {
          // Footer on each page
          const pageNumber = data.pageNumber || data.pageCount || 1;
          const totalPages = data.totalPages || doc.getNumberOfPages();
          
          doc.setFontSize(8);
          doc.setTextColor(100);
          doc.text(
            `Page ${pageNumber} of ${totalPages}`,
            pageWidth / 2,
            pageHeight - 10,
            { align: 'center' }
          );
          doc.text(
            `© ${companyName} - ${new Date().getFullYear()}`,
            pageWidth - margin,
            pageHeight - 10,
            { align: 'right' }
          );
        },
      });
    } else if (autoTableFn && typeof autoTableFn === 'function') {
      // Fallback: Use function import (two parameters: doc and options)
      autoTableFn(doc, {
        head: headers,
        body: tableData,
        startY: tableStartY,
        styles: {
          fontSize: 7,
          cellPadding: 2,
        },
        headStyles: {
          fillColor: [66, 139, 202],
          textColor: 255,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245],
        },
        columnStyles: {
          0: { cellWidth: 12 },   // ID
          1: { cellWidth: 34 },   // Product Name
          2: { cellWidth: 20 },   // Part Number
          3: { cellWidth: 14 },   // Value
          4: { cellWidth: 14 },   // Units
          5: { cellWidth: 18 },   // Location
          6: { cellWidth: 16 },   // HSN
          7: { cellWidth: 18 },   // Cost
          8: { cellWidth: 16 },   // Stock
          9: { cellWidth: 18 },   // Category
          10: { cellWidth: 22 },  // Project
          11: { cellWidth: 18 },  // Division
          12: { cellWidth: 12 },  // ROL
          13: { cellWidth: 16 },  // Type
          14: { cellWidth: 20 },  // Serial Number
        },
        margin: { left: margin, right: margin },
        didDrawPage: (data: any) => {
          const pageNumber = data.pageNumber || data.pageCount || 1;
          const totalPages = data.totalPages || doc.getNumberOfPages();
          
          doc.setFontSize(8);
          doc.setTextColor(100);
          doc.text(
            `Page ${pageNumber} of ${totalPages}`,
            pageWidth / 2,
            pageHeight - 10,
            { align: 'center' }
          );
          doc.text(
            `© ${companyName} - ${new Date().getFullYear()}`,
            pageWidth - margin,
            pageHeight - 10,
            { align: 'right' }
          );
        },
      });
    } else {
      throw new Error('PDF table generation is not available. Please refresh the page and try again.');
    }

    // Generate filename
    const searchPart = filters.searchQuery ? `_search-${filters.searchQuery.substring(0, 20)}` : '';
    const projectPart = filters.selectedProjectFilter !== 'All' ? `_project-${filters.selectedProjectFilter.substring(0, 20)}` : '';
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `Products_${timestamp}${searchPart}${projectPart}.pdf`;

    // Save the PDF
    doc.save(filename);

    return { success: true, filename };
  } catch (error) {
    console.error('Error exporting to PDF:', error);
    throw new Error('Failed to export products to PDF. Please try again.');
  }
};

// Fetch all filtered products for export (handles pagination)
export const fetchAllFilteredProducts = async (
  filters: {
    searchQuery: string;
    selectedProjectFilter: string;
    projectId?: number;
  },
  getAuthHeaders: () => Record<string, string>,
  baseUrl: string,
  endpoint: string
): Promise<Product[]> => {
  const allProducts: Product[] = [];
  let pageStart = 0;
  const recordsPerPage = 1000; // Fetch in large batches
  let hasMore = true;

  while (hasMore) {
    const projectIdParam = filters.projectId ? `&ProjectID=${filters.projectId}` : '';
    const searchValue = filters.searchQuery.trim();

    const response = await fetch(
      `${baseUrl}${endpoint}?PageStart=${pageStart}&MaxRecords=${recordsPerPage}${projectIdParam}&FilterValue=${encodeURIComponent(searchValue)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.status === 0) {
      const products = data.data || [];
      allProducts.push(...products);

      // Check if there are more records
      const totalRecords = data.TotalRecords || 0;
      hasMore = allProducts.length < totalRecords;
      pageStart += recordsPerPage;
    } else {
      throw new Error(data.message || 'Failed to fetch products');
    }
  }

  return allProducts;
};

// Export Reports (Unified Operations) to Excel
export const exportReportsToExcel = async (
  operations: UnifiedOperation[] | any[],
  filters: {
    searchQuery: string;
    projectFilter: string;
    startDate: Date;
    endDate: Date;
  }
) => {
  try {
    // Helper function to replace empty/null/undefined values with "-"
    const replaceEmpty = (value: any, keepZero: boolean = false): any => {
      if (keepZero && value === 0) return 0;
      if (value === null || value === undefined || value === '') return '-';
      return value;
    };

    // Prepare data for Excel export with consistent column ordering
    const exportData = operations.map((op) => {
      // Initialize all fields with "-" to ensure consistent columns
      const baseData: Record<string, any> = {
        'Operation Type': op.operationType ? op.operationType.charAt(0).toUpperCase() + op.operationType.slice(1) : '-',
        'Product Name': replaceEmpty(op.productName),
        'Part Number': replaceEmpty(op.partNumber),
        'Barcode': replaceEmpty(op.barcode),
        'Serial Number': replaceEmpty(op.serialNumber),
        'Created On': op.createdOn ? new Date(op.createdOn).toLocaleString() : '-',
        'Created By': replaceEmpty(op.createdBy),
        'Updated On': op.updatedOn ? new Date(op.updatedOn).toLocaleString() : '-',
        'Location': '-',
        'Quantity': '-',
        'Operation': '-',
        'Indent Number': '-',
        'Indent Quantity': '-',
        'Project': '-',
        'Status': '-',
        'Is Asset': '-',
        'Is Consumable': '-',
        'Is Internal': '-',
        'Is External': '-',
        'STN Number': '-',
        'From Project': '-',
        'To Project': '-',
        'In Transit': '-',
        'Transferred': '-',
        'Rejected': '-',
        'Supplier Quantity': '-',
        'Cost of Purchase': '-',
        'Purchase GST %': '-',
        'HSN Code': '-',
        'Component Value': '-',
        'Component Unit': '-',
        'Bin Location': '-',
        'Division': '-',
        'Total Cost': '-',
        'Has Serial Number': '-',
        'Supplier ID': '-',
        'Supplier Invoice ID': '-',
        'Company': '-',
      };

      // Fill in operation-specific fields based on operation type
      if (op.operationType === 'quantity') {
        baseData['Location'] = replaceEmpty(op.locationName);
        baseData['Quantity'] = replaceEmpty(op.qty, true); // Keep 0 for quantity
        baseData['Operation'] = replaceEmpty(op.operation);
      } else if (op.operationType === 'indent') {
        baseData['Indent Number'] = replaceEmpty(op.indentNo);
        baseData['Indent Quantity'] = replaceEmpty(op.indentQty, true); // Keep 0 for quantity
        baseData['Project'] = replaceEmpty(op.projectName);
        baseData['Status'] = replaceEmpty(op.status);
        baseData['Is Asset'] = op.isAsset ? 'Yes' : 'No';
        baseData['Is Consumable'] = op.isConsumable ? 'Yes' : 'No';
        baseData['Is Internal'] = op.isInternal ? 'Yes' : 'No';
        baseData['Is External'] = op.isExternal ? 'Yes' : 'No';
      } else if (op.operationType === 'transfer') {
        baseData['Indent Number'] = replaceEmpty(op.indentNo);
        baseData['STN Number'] = replaceEmpty(op.stnNo);
        baseData['From Project'] = replaceEmpty(op.fromProject);
        baseData['To Project'] = replaceEmpty(op.toProject);
        baseData['In Transit'] = replaceEmpty(op.inTransit, true); // Keep 0
        baseData['Transferred'] = replaceEmpty(op.transferred, true); // Keep 0
        baseData['Rejected'] = replaceEmpty(op.rejected, true); // Keep 0
      } else if (op.operationType === 'supplier') {
        baseData['Supplier Quantity'] = replaceEmpty(op.supplierQuantity, true); // Keep 0
        baseData['Cost of Purchase'] = replaceEmpty(op.costOfPurchase, true); // Keep 0
        baseData['Purchase GST %'] = replaceEmpty(op.purchaseGST, true); // Keep 0
        baseData['HSN Code'] = replaceEmpty(op.hsnCode);
        baseData['Component Value'] = replaceEmpty(op.compVal);
        baseData['Component Unit'] = replaceEmpty(op.compUnit);
        baseData['Bin Location'] = replaceEmpty(op.binLoc);
        baseData['Division'] = replaceEmpty(op.division);
        baseData['Total Cost'] = replaceEmpty(op.totalCost, true); // Keep 0
        baseData['Has Serial Number'] = op.hasSerialNumber ? 'Yes' : 'No';
        baseData['Supplier ID'] = replaceEmpty(op.supplierID);
        baseData['Supplier Invoice ID'] = replaceEmpty(op.supplierInvoiceID);
        baseData['Company'] = replaceEmpty(op.company);
      }

      return baseData;
    });

    // Create a new workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    // Set column widths (adjust based on your needs)
    const columnWidths = [
      { wch: 15 }, // Operation Type
      { wch: 30 }, // Product Name
      { wch: 18 }, // Part Number
      { wch: 15 }, // Barcode
      { wch: 15 }, // Serial Number
      { wch: 20 }, // Created On
      { wch: 15 }, // Created By
      { wch: 20 }, // Updated On
      { wch: 20 }, // Location/Project/From Project
      { wch: 12 }, // Quantity/Indent Quantity/In Transit
      { wch: 15 }, // Operation/Status/To Project
      { wch: 15 }, // Additional fields
      { wch: 15 }, // Additional fields
      { wch: 15 }, // Additional fields
      { wch: 15 }, // Additional fields
    ];
    worksheet['!cols'] = columnWidths;

    // Add the worksheet to the workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Operations History');

    // Generate filename with filters
    const searchPart = filters.searchQuery ? `_search-${filters.searchQuery.substring(0, 20)}` : '';
    const projectPart = filters.projectFilter !== 'All' ? `_project-${filters.projectFilter.substring(0, 20)}` : '';
    const startDateStr = format(filters.startDate, 'yyyy-MM-dd');
    const endDateStr = format(filters.endDate, 'yyyy-MM-dd');
    const datePart = `_${startDateStr}_to_${endDateStr}`;
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `Products_History_${timestamp}${datePart}${searchPart}${projectPart}.xlsx`;

    // Write the file
    XLSX.writeFile(workbook, filename);
    
    return { success: true, filename };
  } catch (error) {
    console.error('Error exporting reports to Excel:', error);
    throw new Error('Failed to export reports to Excel. Please try again.');
  }
};

