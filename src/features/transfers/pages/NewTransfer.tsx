import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { ArrowLeft, Eye, CheckCircle, XCircle, ChevronDown, ChevronUp, Loader2, Trash2, Package } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { getApiUrl, API_CONFIG } from "@/shared/config/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { generateGatePassNumber } from "@/features/gate-pass/utils/gatePassNumberGenerator";
import { createInternalGatePass, createExternalGatePass, transformInternalFormDataToApiRequest, transformFormDataToApiRequest } from "@/features/gate-pass/services/gatePassService";
import { ProductsService, Product as ProductType } from "@/features/products/services/products";
import { cn } from "@/shared/lib/utils";

// Interfaces for API responses
interface IndentItem {
  ProductCode: string;
  PartNumber: string;
  Status: string;
  IndentQty: number;
  Title: string;
  HasSerialNumber: number;
  UnitPrice: number;
  AvailableQty: number;
  SerialNumbers: string[];
  HSN?: string;
  HSNCode?: string;
}

interface Indent {
  IndentNo: string;
  LocationID: number;
  CreatedOn: string;
  CreatedBy: string;
  IsAsset: boolean;
  IsConsumable: boolean;
  IsInternal: boolean;
  IsExternal: boolean;
  Company: string;
  Address: string;
  Status: string;
  IndentNumber: string;
  IndentItems: IndentItem[];
  // Origin Details
  OriginName?: string;
  OriginLocality?: string;
  OriginCompany?: string;
  OriginState?: string;
  OriginPhone?: string;
  OriginGSTIN?: string;
  OriginEmail?: string;
  OriginBillingAddress?: string;
  // Shipping Details
  ShipName?: string;
  ShipLocality?: string;
  ShipCompany?: string;
  ShipState?: string;
  ShipPhone?: string;
  ShipGSTIN?: string;
  ShipEmail?: string;
  ShipBillingAddress?: string;
}

interface IndentSearchResponse {
  Header: unknown[];
  EditableColumns: unknown[];
  ValueChangeColumns: unknown[];
  TwoFields: unknown[];
  status: number;
  message: string;
  data: Indent[];
  TotalRecords: number;
}

interface Project {
  ProjectId: number;
  ProjectName: string;
  ProjectCode: string;
  ProjectType: string;
  ProjectBudget: number;
  Address: string;
  ContactPerson: string;
  Phone: string;
  Company: string;
  CreatedDate: string;
  IsActive: boolean;
}

interface TransferProduct {
  ProductId: number;
  UnitPrice: number;
  GstPer: number;
  Total: number;
  InvRef: string;
  IndentQty: number;
  IsAsset: boolean;
  IsConsumable: boolean;
  IsInternal: boolean;
  IsExternal: boolean;
  Company: string;
  CompanyAddress: string;
  SerialNumbers: string[];
}

interface TransferRequest {
  IndentNo: string;
  FromProjectID: number;
  ToProjectID: number;
  TransferDate: string;
  carriedby: string;
  not_returnable: boolean;
  Products: TransferProduct[];
}

interface TransferResponse {
  Header: unknown[];
  EditableColumns: unknown[];
  ValueChangeColumns: unknown[];
  TwoFields: unknown[];
  email?: string;
  stno?: number;
  status: number;
  message: string;
  data: unknown;
  TotalRecords: number;
}

interface AvailableQuantityResponse {
  Header: unknown[];
  EditableColumns: unknown[];
  ValueChangeColumns: unknown[];
  TwoFields: unknown[];
  status: number;
  message: string;
  data: Array<{
    IsAvailableQty: number;
  }>;
  TotalRecords: number;
}

interface SerialNumberData {
  Id: number;
  SerialNumber: string;
  ProductId: number;
  ProjectId: number;
  ProjectName: string;
  Status: string;
}

interface SerialNumberApiResponse {
  status: number;
  message: string;
  data: SerialNumberData[];
}

interface AddedProduct {
  id: number;
  productId: number;
  productName: string;
  partNumber: string;
  barcode?: string;
  quantity: number;
  serialNumber?: string;
  hasSerialNumber: boolean;
}

// ProductAutocomplete Component
const ProductAutocomplete: React.FC<{
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onProductSelect: (product: ProductType) => void;
  className?: string;
}> = ({
  id,
  label,
  placeholder,
  value,
  onChange,
  onProductSelect,
  className
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<ProductType[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for search
    if (newValue.length >= 2) {
      searchTimeoutRef.current = setTimeout(async () => {
        setLoading(true);
        try {
          // Fetch all products (without search filter), then filter client-side by ProductName, PartNumber, and Barcode
          const response = await ProductsService.getProducts('');
          if (response.status === 0 && response.data) {
            // Filter client-side by ProductName, PartNumber, and Barcode
            const query = newValue.toLowerCase().trim();
            const filteredProducts = response.data.filter((product) => {
              const productName = (product.ProductName || '').toLowerCase();
              const partNumber = (product.PartNumber || '').toLowerCase();
              const barcode = (product.Barcode || '').toLowerCase();
              
              return (
                productName.includes(query) ||
                partNumber.includes(query) ||
                barcode.includes(query)
              );
            });
            setOptions(filteredProducts);
            setIsOpen(true);
          }
        } catch (error) {
          console.error("Error searching products:", error);
        } finally {
          setLoading(false);
        }
      }, 300);
    } else {
      setOptions([]);
      setIsOpen(false);
    }
  };

  // Handle product selection
  const handleProductSelect = (product: ProductType) => {
    onProductSelect(product);
    setIsOpen(false);
    setOptions([]);
    setHighlightedIndex(-1);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex(prev => Math.min(prev + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex(prev => Math.max(prev - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0 && options[highlightedIndex]) {
        handleProductSelect(options[highlightedIndex]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  // No viewport-based positioning needed with absolute dropdown anchored to the input

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        inputRef.current && 
        !inputRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <>
      <div className={cn("relative", className)}>
        <Label htmlFor={id}>{label}</Label>
        <div className="relative">
          <Input
            ref={inputRef}
            id={id}
            type="text"
            value={value}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => options.length > 0 && setIsOpen(true)}
            onBlur={() => {
              // Delay closing to allow click events to register
              setTimeout(() => setIsOpen(false), 200);
            }}
            placeholder={placeholder}
            className="mt-2"
          />
          {loading && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
        </div>
        {isOpen && options.length > 0 && (
          <div
            ref={dropdownRef}
            className="absolute top-full left-0 right-0 z-[9999] bg-white border-2 border-blue-500 rounded-md shadow-lg max-h-48 overflow-y-auto"
            style={{
              position: 'absolute',
              top: '100%',
              left: '0',
              right: '0',
              zIndex: 9999,
              backgroundColor: 'white',
              border: '2px solid #3b82f6',
              borderRadius: '0.375rem',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)',
              maxHeight: '200px',
              overflowY: 'auto',
              backdropFilter: 'none',
              WebkitBackdropFilter: 'none',
              filter: 'none',
              transform: 'none',
              opacity: 1,
              visibility: 'visible'
            } as React.CSSProperties}
          >
            {options.map((option, index) => (
              <div
                key={option.ProductId}
                onClick={() => handleProductSelect(option)}
                className={`px-3 py-2 cursor-pointer border-b border-gray-100 last:border-b-0 hover:bg-gray-50 ${
                  index === highlightedIndex ? 'bg-gray-100' : 'bg-transparent'
                }`}
                style={{
                  backgroundColor: index === highlightedIndex ? '#f3f4f6' : 'transparent',
                  color: '#111827',
                  opacity: 1,
                  filter: 'none',
                  backdropFilter: 'none',
                  WebkitBackdropFilter: 'none'
                } as React.CSSProperties}
              >
                <div className="flex flex-col w-full">
                  <span 
                    className="text-sm font-medium text-gray-900 mb-1 break-words"
                    style={{
                      color: '#111827',
                      opacity: 1,
                      filter: 'none',
                      backdropFilter: 'none',
                      WebkitBackdropFilter: 'none'
                    } as React.CSSProperties}
                  >
                    {option.ProductName}
                  </span>
                  <span 
                    className="text-xs text-gray-600 break-words"
                    style={{
                      color: '#6b7280',
                      opacity: 1,
                      filter: 'none',
                      backdropFilter: 'none',
                      WebkitBackdropFilter: 'none'
                    } as React.CSSProperties}
                  >
                    Part No: {option.PartNumber}
                  </span>
                  <span 
                    className="text-xs text-gray-500 break-words mt-1"
                    style={{
                      color: '#9ca3af',
                      opacity: 1,
                      filter: 'none',
                      backdropFilter: 'none',
                      WebkitBackdropFilter: 'none'
                    } as React.CSSProperties}
                  >
                    {option.Barcode ? `Barcode: ${option.Barcode}` : 'Barcode: N/A'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

const NewTransfer = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [filters, setFilters] = useState({
    indent: "",
    partNumber: "",
    productName: "",
    source: "",
    destination: "",
    invoiceDate: new Date().toISOString().split('T')[0]
  });

  const [indentLoading, setIndentLoading] = useState(false);
  const [searchedIndents, setSearchedIndents] = useState<Indent[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [selectedIndent, setSelectedIndent] = useState<Indent | null>(null);
  const [destinationDisabled, setDestinationDisabled] = useState(false);
  const [transferingQuantities, setTransferingQuantities] = useState<Record<string, { qty: string; count: string }>>({});
  const [selectedSerialNumbers, setSelectedSerialNumbers] = useState<Record<string, string[]>>({});
  const [expandedIndent, setExpandedIndent] = useState<string | null>(null);
  const [transferLoading, setTransferLoading] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [transferMessage, setTransferMessage] = useState("");
  
  // Serial number dialog states
  const [showSerialDialog, setShowSerialDialog] = useState(false);
  const [currentSerialItem, setCurrentSerialItem] = useState<IndentItem | null>(null);
  const [quantityErrors, setQuantityErrors] = useState<Record<string, string>>({});
  
  // Product search states
  const [searchValue, setSearchValue] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ProductType | null>(null);
  const [addedProducts, setAddedProducts] = useState<AddedProduct[]>([]);
  const [loadingSerialNumbers, setLoadingSerialNumbers] = useState(false);
  
  // Serial number selection dialog states
  const [showSerialSelectionDialog, setShowSerialSelectionDialog] = useState(false);
  const [availableSerialNumbers, setAvailableSerialNumbers] = useState<SerialNumberData[]>([]);
  const [selectedSerialNumbersForAdd, setSelectedSerialNumbersForAdd] = useState<string[]>([]);
  const [currentProductForSerial, setCurrentProductForSerial] = useState<ProductType | null>(null);
  
  // Quantity errors for added products (from search)
  const [addedProductQuantityErrors, setAddedProductQuantityErrors] = useState<Record<number, string>>({});
  
  // Carried By field state
  const [carriedBy, setCarriedBy] = useState("");
  
  // Gate pass type selection states
  const [showGatePassTypeDialog, setShowGatePassTypeDialog] = useState(false);
  const [transferDataForGatePass, setTransferDataForGatePass] = useState<any>(null);
  
  // Not returnable checkbox state
  const [notReturnable, setNotReturnable] = useState(false);

  // Get auth headers helper function
  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Handle opening serial number dialog
  const handleOpenSerialDialog = (item: IndentItem) => {
    setCurrentSerialItem(item);
    setShowSerialDialog(true);
  };

  // Handle closing serial number dialog
  const handleCloseSerialDialog = () => {
    setShowSerialDialog(false);
    setCurrentSerialItem(null);
  };

  // Fetch serial numbers for a product
  const fetchProductSerialNumbers = async (productId: number): Promise<SerialNumberData[]> => {
    try {
      const response = await fetch(
        getApiUrl(`/api/HasSerialGetByProduct?productId=${productId}`),
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          }
        }
      );

      const data: SerialNumberApiResponse = await response.json();
      
      if (data.status === 0 && data.data) {
        return data.data;
      }
      
      return [];
    } catch (error) {
      console.error('Error fetching serial numbers:', error);
      return [];
    }
  };

  // Handle product selection from autocomplete
  const handleProductSelect = async (product: ProductType) => {
    setSelectedProduct(product);
    setLoadingSerialNumbers(true);
    
    try {
      // Check if product has serial numbers
      if (product.HasSerialNumber) {
        // Fetch serial numbers for this product
        const serialNumbers = await fetchProductSerialNumbers(product.ProductId);
        
        if (serialNumbers.length > 0) {
          // Show dialog with available serial numbers for selection
          setAvailableSerialNumbers(serialNumbers);
          setCurrentProductForSerial(product);
          setSelectedSerialNumbersForAdd([]);
          setShowSerialSelectionDialog(true);
        } else {
          // No serial numbers found, add product as single row
          const newProduct: AddedProduct = {
            id: Date.now(),
            productId: product.ProductId,
            productName: product.ProductName,
            partNumber: product.PartNumber,
            barcode: product.Barcode,
            quantity: 1,
            hasSerialNumber: true
          };
          
          setAddedProducts(prev => [...prev, newProduct]);
        }
      } else {
        // Product doesn't have serial numbers, add as single row with quantity 1
        const newProduct: AddedProduct = {
          id: Date.now(),
          productId: product.ProductId,
          productName: product.ProductName,
          partNumber: product.PartNumber,
          barcode: product.Barcode,
          quantity: 1,
          hasSerialNumber: false
        };
        
        setAddedProducts(prev => [...prev, newProduct]);
      }
      
      // Reset search - clear value to close dropdown
      setSearchValue("");
      setSelectedProduct(null);
    } catch (error) {
      console.error('Error handling product selection:', error);
      // Still clear search on error
      setSearchValue("");
      setSelectedProduct(null);
    } finally {
      setLoadingSerialNumbers(false);
    }
  };

  // Handle removing a product from the list
  const handleRemoveProduct = (productId: number) => {
    setAddedProducts(prev => prev.filter(productItem => productItem.id !== productId));
    // Also clear any error for this product
    setAddedProductQuantityErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[productId];
      return newErrors;
    });
  };

  // Handle quantity change for a product
  const handleQuantityChange = async (productId: number, newQuantity: string) => {
    // Prevent quantity edits for serial-numbered products; always keep 1
    const targetProduct = addedProducts.find(productItem => productItem.id === productId);
    if (targetProduct && targetProduct.hasSerialNumber) {
      setAddedProducts(prev => prev.map(productItem => productItem.id === productId ? { ...productItem, quantity: 1 } : productItem));
      // Clear any existing error for this product
      setAddedProductQuantityErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[productId];
        return newErrors;
      });
      return;
    }
    // Only allow numerical values
    const numericValue = newQuantity.replace(/[^0-9]/g, '');
    const quantity = parseInt(numericValue) || 0;
    
    // Update the quantity
    if (quantity >= 0) {
      setAddedProducts(prev => 
        prev.map(p => 
          p.id === productId ? { ...p, quantity } : p
        )
      );
    }
    
    // Clear any existing error for this product
    setAddedProductQuantityErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[productId];
      return newErrors;
    });
    
    // Validate quantity if source project is selected and quantity is entered
    if (filters.source && numericValue && quantity > 0) {
      // Find the product to get its productId
      const product = addedProducts.find(p => p.id === productId);
      
      if (product) {
        const availableQty = await checkAvailableQuantity(
          parseInt(filters.source), 
          product.productId.toString()
        );
        
        if (availableQty !== null) {
          if (quantity > availableQty) {
            const errorMessage = `Quantity not available. Available quantity is ${availableQty}`;
            
            setAddedProductQuantityErrors(prev => ({
              ...prev,
              [productId]: errorMessage
            }));
            
            setTransferMessage(
              `Quantity not available for product ${product.productName}. Available quantity is ${availableQty}`
            );
            setShowErrorDialog(true);
          }
        }
      }
    }
  };

  // Handle serial number selection toggle in dialog
  const handleSerialNumberToggle = (serialNumber: string) => {
    setSelectedSerialNumbersForAdd(prev => {
      if (prev.includes(serialNumber)) {
        return prev.filter(sn => sn !== serialNumber);
      } else {
        return [...prev, serialNumber];
      }
    });
  };

  // Handle select all serial numbers
  const handleSelectAllSerialNumbers = () => {
    if (selectedSerialNumbersForAdd.length === availableSerialNumbers.length) {
      // Deselect all
      setSelectedSerialNumbersForAdd([]);
    } else {
      // Select all
      setSelectedSerialNumbersForAdd(availableSerialNumbers.map(sn => sn.SerialNumber));
    }
  };

  // Handle adding selected serial numbers to table
  const handleAddSelectedSerialNumbers = () => {
    if (!currentProductForSerial || selectedSerialNumbersForAdd.length === 0) {
      return;
    }

    // Create a new product entry for each selected serial number
    const newProducts: AddedProduct[] = selectedSerialNumbersForAdd.map((serialNumber, index) => ({
      id: Date.now() + index,
      productId: currentProductForSerial.ProductId,
      productName: currentProductForSerial.ProductName,
      partNumber: currentProductForSerial.PartNumber,
      barcode: currentProductForSerial.Barcode,
      quantity: 1,
      serialNumber: serialNumber,
      hasSerialNumber: true
    }));

    setAddedProducts(prev => [...prev, ...newProducts]);

    // Close dialog and reset states
    setShowSerialSelectionDialog(false);
    setAvailableSerialNumbers([]);
    setSelectedSerialNumbersForAdd([]);
    setCurrentProductForSerial(null);
  };

  // Handle closing serial selection dialog
  const handleCloseSerialSelectionDialog = () => {
    setShowSerialSelectionDialog(false);
    setAvailableSerialNumbers([]);
    setSelectedSerialNumbersForAdd([]);
    setCurrentProductForSerial(null);
  };

  // Handle gate pass type selection
  const handleGatePassTypeSelection = (type: 'internal' | 'external') => {
    if (!transferDataForGatePass) return;

    setShowGatePassTypeDialog(false);

    // Navigate to appropriate gate pass page with transfer data
    if (type === 'internal') {
      navigate("/generate-internal-gate-pass", { 
        state: transferDataForGatePass
      });
    } else {
      navigate("/generate-gate-pass", { 
        state: transferDataForGatePass
      });
    }
  };

  // Handle closing gate pass type dialog
  const handleCloseGatePassTypeDialog = () => {
    setShowGatePassTypeDialog(false);
    setTransferDataForGatePass(null);
    // Navigate back to transfer inventory
    navigate("/transfer-inventory");
  };

  // Check available quantity for a product
  const checkAvailableQuantity = async (projectId: number, productCode: string): Promise<number | null> => {
    try {
      const url = getApiUrl(`/api/AvlQty?ProjectID=${projectId}&ProductCode=${productCode}`);
      console.log("Checking available quantity with URL:", url);
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: AvailableQuantityResponse = await response.json();
      console.log("Available quantity API Response:", data);
      
      if (data.status === 0 && data.data && data.data.length > 0) {
        return data.data[0].IsAvailableQty;
      }
      
      return null;
    } catch (error) {
      console.error("Error checking available quantity:", error);
      return null;
    }
  };

  // Handle transfering quantity changes
  const handleTransferingQtyChange = async (productCode: string, value: string) => {
    // Only allow numerical values
    const numericValue = value.replace(/[^0-9]/g, '');
    
    setTransferingQuantities(prev => ({
      ...prev,
      [productCode]: {
        ...prev[productCode],
        qty: numericValue
      }
    }));
    
    // Clear any existing error for this product
    setQuantityErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[productCode];
      return newErrors;
    });
    
    // Validate quantity if source project is selected and quantity is entered
    if (filters.source && numericValue && parseInt(numericValue) > 0) {
      const availableQty = await checkAvailableQuantity(parseInt(filters.source), productCode);
      
      if (availableQty !== null) {
        const enteredQty = parseInt(numericValue);
        
        if (enteredQty > availableQty) {
          // Find product name from all searched indents
          let productName = 'Product ' + productCode; // Default fallback
          
          if (selectedIndent?.IndentItems) {
            const foundItem = selectedIndent.IndentItems.find(item => 
              item.ProductCode === productCode || 
              item.ProductCode === String(productCode) || 
              String(item.ProductCode) === productCode
            );
            if (foundItem?.Title) {
              productName = foundItem.Title;
            }
          } else if (searchedIndents.length > 0) {
            // Search through all searched indents if selectedIndent is null
            for (const indent of searchedIndents) {
              const foundItem = indent.IndentItems.find(item => 
                item.ProductCode === productCode || 
                item.ProductCode === String(productCode) || 
                String(item.ProductCode) === productCode
              );
              if (foundItem?.Title) {
                productName = foundItem.Title;
                break;
              }
            }
          }
          
          setQuantityErrors(prev => ({
            ...prev,
            [productCode]: `Quantity not available. Available quantity is ${availableQty}`
          }));
          
          setTransferMessage(`Quantity not available for product ${productName}. Available quantity is ${availableQty}`);
          setShowErrorDialog(true);
        }
      }
    }
  };

  // Handle serial number selection
  const handleSerialNumberSelection = (productCode: string, serialNumber: string, checked: boolean) => {
    setSelectedSerialNumbers(prev => {
      const currentSelected = prev[productCode] || [];
      let newSelected;
      
      if (checked) {
        newSelected = [...currentSelected, serialNumber];
      } else {
        newSelected = currentSelected.filter(sn => sn !== serialNumber);
      }
      
      // Update transfering count based on selected serial numbers
      setTransferingQuantities(prevQty => ({
        ...prevQty,
        [productCode]: {
          ...prevQty[productCode],
          count: newSelected.length.toString()
        }
      }));
      
      return {
        ...prev,
        [productCode]: newSelected
      };
    });
  };


  // Handle serial dialog OK with quantity validation
  const handleSerialDialogOk = async () => {
    if (!currentSerialItem || !filters.source) {
      handleCloseSerialDialog();
      return;
    }
    
    const productCode = currentSerialItem.ProductCode;
    const selectedCount = selectedSerialNumbers[productCode]?.length || 0;
    
    // Validate quantity if serial numbers are selected
    if (selectedCount > 0) {
      const availableQty = await checkAvailableQuantity(parseInt(filters.source), productCode);
      
      if (availableQty !== null) {
        if (selectedCount > availableQty) {
          setTransferMessage(`Quantity not available for ${currentSerialItem.Title}. Available quantity is ${availableQty}, but you selected ${selectedCount} serial numbers.`);
          setShowErrorDialog(true);
          return; // Don't close the dialog
        }
      }
    }
    
    handleCloseSerialDialog();
  };

  // Handle source project change
  const handleSourceChange = async (value: string) => {
    setFilters(prev => {
      const newFilters = { ...prev, source: value };
      // If destination is the same as source, clear destination
      if (value === newFilters.destination) {
        newFilters.destination = "";
      }
      return newFilters;
    });
    
    // Clear all added product quantity errors when source changes
    setAddedProductQuantityErrors({});
    
    // Re-validate all added products with the new source project
    if (value && addedProducts.length > 0) {
      for (const product of addedProducts) {
        if (product.quantity > 0) {
          const availableQty = await checkAvailableQuantity(
            parseInt(value), 
            product.productId.toString()
          );
          
          if (availableQty !== null && product.quantity > availableQty) {
            setAddedProductQuantityErrors(prev => ({
              ...prev,
              [product.id]: `Quantity not available. Available quantity is ${availableQty}`
            }));
          }
        }
      }
    }
  };

  // Handle destination project change
  const handleDestinationChange = (value: string) => {
    setFilters(prev => ({ ...prev, destination: value }));
  };

  // Function to fetch actual serial numbers for a product
  const fetchActualSerialNumbers = async (productId: number): Promise<string[]> => {
    try {
      const url = getApiUrl(`/api/HasSerialGetByProduct?productId=${productId}`);
      console.log(`🔍 Fetching serial numbers for product ${productId} from: ${url}`);
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });

      if (!response.ok) {
        console.error(`Failed to fetch serial numbers for product ${productId}, status: ${response.status}`);
        return [];
      }

      const serialNumbersResponse = await response.json();
      console.log(`📦 Serial numbers API response for product ${productId}:`, serialNumbersResponse);
      
      // Extract serial numbers from the response
      // The API returns array of objects with SerialNumber property
      if (Array.isArray(serialNumbersResponse) && serialNumbersResponse.length > 0) {
        const serialNumbers = serialNumbersResponse
          .map((serialNumberRecord: any) => serialNumberRecord.SerialNumber || serialNumberRecord.serialNumber || serialNumberRecord.SerialNo || '')
          .filter(Boolean);
        console.log(`✅ Found ${serialNumbers.length} serial numbers:`, serialNumbers);
        return serialNumbers;
      }
      
      console.log(`No serial numbers found for product ${productId}`);
      return [];
    } catch (error) {
      console.error('Error fetching serial numbers:', error);
      return [];
    }
  };

  // Function to fetch product meta (HSNCode, HasSerialNumber) by name/part number for a project
  const fetchProductMetaForProject = async (
    projectId: number,
    filterValue: string
  ): Promise<{ HSNCode?: string; HasSerialNumber?: boolean } | null> => {
    try {
      const url = getApiUrl(`/api/ShowProducts?PageStart=0&MaxRecords=200&ProjectID=${projectId}&FilterValue=${encodeURIComponent(filterValue)}`);
      console.log('🔍 Fetching product meta:', { url });

      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });

      if (!response.ok) {
        console.error('Failed to fetch product meta. Status:', response.status);
        return null;
      }

      const productMetaResponse = await response.json();
      console.log('📦 Product meta response:', productMetaResponse);

      if (Array.isArray(productMetaResponse?.data) && productMetaResponse.data.length > 0) {
        // Prefer exact part number match if present; otherwise first item
        const matchedProduct = productMetaResponse.data.find((productItem: any) => productItem.PartNumber === filterValue) || productMetaResponse.data[0];
        return {
          HSNCode: matchedProduct?.HSNCode,
          HasSerialNumber: !!matchedProduct?.HasSerialNumber,
        };
      }

      return null;
    } catch (err) {
      console.error('Error fetching product meta:', err);
      return null;
    }
  };

  // Create gate pass automatically based on transfer type
  // Function to fetch transfer data from GET API
  const fetchTransferData = async (indentNo: string, transferDate?: string): Promise<any> => {
    try {
      // Use the transfer date if provided, otherwise use today
      const dateToSearch = transferDate || new Date().toISOString().split('T')[0];
      
      // Try a wider date range to account for timezone issues
      const searchDate = new Date(dateToSearch);
      const startDate = new Date(searchDate);
      startDate.setDate(startDate.getDate() - 1); // Start from previous day
      const endDate = new Date(searchDate);
      endDate.setDate(endDate.getDate() + 1); // End at next day
      
      const startDateStr = startDate.toISOString().split('T')[0];
      const endDateStr = endDate.toISOString().split('T')[0];
      
      console.log('🔍 Fetching transfers with date range:', startDateStr, 'to', endDateStr);
      const url = getApiUrl(`/api/GetTransfers?StartDate=${startDateStr}&EndDate=${endDateStr}&FromProjectID=0&ToProjectID=0`);
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const transfersResponse = await response.json();
      console.log('📦 Fetched transfers count:', transfersResponse?.length || 0);
      console.log('📋 All fetched transfers:', transfersResponse);
      console.log('🔎 Looking for transfer with IndentNo:', indentNo);
      
      // Log all indent numbers in the response
      if (transfersResponse && transfersResponse.length > 0) {
        console.log('📝 All IndentNos in response:', transfersResponse.map((transferItem: any) => transferItem.IndentNo));
      }
      
      // Find the specific transfer by IndentNo (not TransferID)
      const transfer = transfersResponse.find((transferItem: any) => {
        const matches = transferItem.IndentNo === indentNo;
        console.log(`  Checking: ${transferItem.IndentNo} === ${indentNo}? ${matches}`);
        return matches;
      });
      console.log('✅ Found transfer:', transfer ? 'YES' : 'NO');
      console.log('📄 Transfer data:', transfer);
      
      return transfer;
    } catch (error) {
      console.error('Error fetching transfer data:', error);
      throw error;
    }
  };

  const createGatePassFromActualTransfer = async (actualTransferData: any, stno?: number) => {
    if (!selectedIndent) return null;

    try {
      console.log('=== CREATING GATE PASS FROM ACTUAL TRANSFER ===');
      console.log('Actual transfer data:', actualTransferData);
      console.log('Transfer products:', actualTransferData.Products);
      console.log('Transfer number (stno):', stno);
      
      // Generate gate pass number
      const gatePassType = selectedIndent.IsInternal ? 'internal' : 'external';
      const gatePassNumber = generateGatePassNumber(gatePassType);
      const gatePassDate = new Date().toISOString();

      // Convert actual transfer products to gate pass products
      // Use ONLY the products that were actually transferred
      // Expand serial-numbered products into separate rows (one per serial)
      const gatePassProducts = (
        await Promise.all(
          actualTransferData.Products.map(async (product: any) => {
          const indentItem = selectedIndent.IndentItems.find(item => item.ProductCode === product.ProductId.toString());
          
          console.log(`Mapping product ${product.ProductId}:`, {
            productId: product.ProductId,
            indentQty: product.IndentQty,
            hasSerialNumber: indentItem?.HasSerialNumber,
            indentItemTitle: indentItem?.Title,
            indentItemHSN: indentItem?.HSN || indentItem?.HSNCode
          });
          
          // Prefer serial numbers coming back from the created transfer itself
          let serialsFromTransfer: string[] = [];
          if (Array.isArray(product.SerialNumbers) && product.SerialNumbers.length > 0) {
            const first = product.SerialNumbers[0];
            if (typeof first === 'string') {
              serialsFromTransfer = product.SerialNumbers as string[];
            } else if (typeof first === 'object' && first !== null) {
              serialsFromTransfer = (product.SerialNumbers as any[])
                .map(sn => sn.SerialNumber || sn.serialNumber || sn.SerialNo || sn.serial || '')
                .filter(Boolean);
            }
          } else if (typeof (product as any).SerialNumber === 'string') {
            serialsFromTransfer = [(product as any).SerialNumber];
          }

          // Fetch HSN/HasSerialNumber from ShowProducts using source project and part number/name
          const filter = indentItem?.PartNumber || indentItem?.Title || '';
          const meta = filters.source ? await fetchProductMetaForProject(parseInt(filters.source), filter) : null;
          const hsnCode = meta?.HSNCode || '';

            // If transfer didn't include serials but meta says product has serial numbers, fetch from API
            let serials = serialsFromTransfer;
            if (serials.length === 0 && meta?.HasSerialNumber) {
              serials = await fetchActualSerialNumbers(product.ProductId);
            }

            console.log(`✅ Product ${product.ProductId} - Serials:`, serials, 'HSN:', hsnCode || '-');

            if (serials.length > 0) {
              return serials.map(sn => ({
                id: product.ProductId,
                productName: indentItem?.Title || `Product ${product.ProductId}`,
                partNumber: indentItem?.PartNumber || `PN-${product.ProductId}`,
                quantity: 1,
                serialNumber: sn,
                hsn: hsnCode,
              }));
            }

            return [{
              id: product.ProductId,
              productName: indentItem?.Title || `Product ${product.ProductId}`,
              partNumber: indentItem?.PartNumber || `PN-${product.ProductId}`,
              quantity: product.IndentQty,
              serialNumber: '',
              hsn: hsnCode,
            }];
          })
        )
      ).flat();
      
      console.log('Gate Pass Products (from actual transfer):', gatePassProducts);
      console.log('Number of products in gate pass:', gatePassProducts.length);

      if (selectedIndent.IsInternal) {
        // Create Internal Gate Pass
        // Note: Internal indents don't have origin/shipping details (they are null)
        // Internal gate passes don't require origin/shipping details
        console.log('📋 Creating Internal Gate Pass (no origin/shipping details needed)');
        const internalGatePassData = transformInternalFormDataToApiRequest({
          internalDetails: {
            fromProject: actualTransferData.FromProjectID.toString(),
            toProject: actualTransferData.ToProjectID.toString(),
          },
          products: gatePassProducts,
          gatePassDate,
          gatePassNumber,
          stnNo: stno ? stno.toString() : undefined,
          notReturnable: notReturnable, // Use the checkbox value
          carriedBy: carriedBy || '', // Use the carried by field value
        });

        console.log('Creating internal gate pass with data:', internalGatePassData);
        const gatePassResult = await createInternalGatePass(internalGatePassData);
        return gatePassResult;
      } else {
        // Create External Gate Pass
        // External indents have origin and shipping details - use them from the indent
        // Note: For internal indents, these fields will be null, but we only reach here for external indents
        console.log('📋 Creating External Gate Pass - Using origin/shipping details from indent');
        console.log('=== INDENT ORIGIN & SHIPPING DETAILS DEBUG (from actual transfer) ===');
        console.log('Selected Indent Object:', selectedIndent);
        console.log('Indent IsExternal:', selectedIndent.IsExternal);
        console.log('Origin Details from Indent:', {
          OriginName: selectedIndent.OriginName,
          OriginLocality: selectedIndent.OriginLocality,
          OriginCompany: selectedIndent.OriginCompany,
          OriginState: selectedIndent.OriginState,
          OriginPhone: selectedIndent.OriginPhone,
          OriginGSTIN: selectedIndent.OriginGSTIN,
          OriginEmail: selectedIndent.OriginEmail,
          OriginBillingAddress: selectedIndent.OriginBillingAddress,
        });
        console.log('Shipping Details from Indent:', {
          ShipName: selectedIndent.ShipName,
          ShipLocality: selectedIndent.ShipLocality,
          ShipCompany: selectedIndent.ShipCompany,
          ShipState: selectedIndent.ShipState,
          ShipPhone: selectedIndent.ShipPhone,
          ShipGSTIN: selectedIndent.ShipGSTIN,
          ShipEmail: selectedIndent.ShipEmail,
          ShipBillingAddress: selectedIndent.ShipBillingAddress,
        });
        console.log('=== END INDENT DETAILS DEBUG ===');
        
        // Prepare billing and shipping details from indent
        // For external indents, these fields should have values (not null)
        const billingDetails = {
          name: selectedIndent.OriginName || '',
          locality: selectedIndent.OriginLocality || '',
          company: selectedIndent.OriginCompany || '',
          state: selectedIndent.OriginState || '',
          phone: selectedIndent.OriginPhone || '',
          gstin: selectedIndent.OriginGSTIN || '',
          email: selectedIndent.OriginEmail || '',
          address: selectedIndent.OriginBillingAddress || '',
        };
        
        const shippingDetails = {
          name: selectedIndent.ShipName || '',
          locality: selectedIndent.ShipLocality || '',
          company: selectedIndent.ShipCompany || '',
          state: selectedIndent.ShipState || '',
          phone: selectedIndent.ShipPhone || '',
          gstin: selectedIndent.ShipGSTIN || '',
          email: selectedIndent.ShipEmail || '',
          address: selectedIndent.ShipBillingAddress || '',
        };
        
        console.log('📤 Billing Details being sent to gate pass:', billingDetails);
        console.log('📤 Shipping Details being sent to gate pass:', shippingDetails);
        
        const externalGatePassData = transformFormDataToApiRequest({
          billingDetails,
          shippingDetails,
          projectDetails: {
            fromProject: actualTransferData.FromProjectID.toString(),
            toProject: actualTransferData.ToProjectID.toString(),
          },
          products: gatePassProducts,
          gatePassDate,
          gatePassNumber,
          stnNo: stno ? stno.toString() : undefined,
          notReturnable: notReturnable, // Use the checkbox value
          carriedBy: carriedBy || '', // Use the carried by field value
        });

        console.log('🚀 Final gate pass data being sent to API:', JSON.stringify(externalGatePassData, null, 2));
        console.log('🚀 Origin details in final data:', externalGatePassData.origin_details);
        console.log('🚀 Shipping details in final data:', externalGatePassData.shipping_details);
        
        const gatePassResult = await createExternalGatePass(externalGatePassData);
        return gatePassResult;
      }
    } catch (error) {
      console.error('Error creating gate pass from actual transfer:', error);
      throw error;
    }
  };

  const createGatePassAutomatically = async (transferId: string | null, transferData?: TransferRequest) => {
    if (!selectedIndent) return null;

    try {
      // Always fetch full indent details using getIndentList to ensure we have origin/shipping details
      // getIndentByNumber might not return these fields, but getIndentList does
      let indentWithDetails = selectedIndent;
      console.log('🔍 Fetching full indent details with origin/shipping info...');
      console.log('Selected indent:', selectedIndent.IndentNo);
      console.log('Selected indent origin/shipping check:', {
        hasOriginName: !!selectedIndent.OriginName,
        hasShipName: !!selectedIndent.ShipName,
        OriginName: selectedIndent.OriginName,
        ShipName: selectedIndent.ShipName,
      });
      
      try {
        // Use the indent's creation date to fetch from getIndentList
        const indentDate = new Date(selectedIndent.CreatedOn).toISOString().split('T')[0];
        const url = getApiUrl(`${API_CONFIG.ENDPOINTS.GET_INDENT_LIST}?StartDate=${indentDate}&EndDate=${indentDate}&ProjectId=0`);
        console.log('📡 Fetching full indent details from:', url);
        
        const response = await fetch(url, {
          method: "GET",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          mode: "cors",
          credentials: "omit",
        });
        
        if (response.ok) {
          const data: IndentSearchResponse = await response.json();
          console.log('📥 getIndentList API response:', data);
          console.log('📥 getIndentList API response status:', data.status);
          console.log('📥 getIndentList API response data length:', data.data?.length);
          
          // Handle both status === 0 and status === 1 (different endpoints use different status codes)
          if ((data.status === 0 || data.status === 1) && data.data && Array.isArray(data.data)) {
            // Find the matching indent by IndentNo
            const fullIndent = data.data.find((indent: Indent) => indent.IndentNo === selectedIndent.IndentNo);
            if (fullIndent) {
              console.log('✅ Found full indent details with origin/shipping info');
              console.log('📋 Full indent object:', fullIndent);
              console.log('📋 Full indent origin details:', {
                OriginName: fullIndent.OriginName,
                OriginLocality: fullIndent.OriginLocality,
                OriginCompany: fullIndent.OriginCompany,
                OriginState: fullIndent.OriginState,
                OriginPhone: fullIndent.OriginPhone,
                OriginGSTIN: fullIndent.OriginGSTIN,
                OriginEmail: fullIndent.OriginEmail,
                OriginBillingAddress: fullIndent.OriginBillingAddress,
              });
              console.log('📋 Full indent shipping details:', {
                ShipName: fullIndent.ShipName,
                ShipLocality: fullIndent.ShipLocality,
                ShipCompany: fullIndent.ShipCompany,
                ShipState: fullIndent.ShipState,
                ShipPhone: fullIndent.ShipPhone,
                ShipGSTIN: fullIndent.ShipGSTIN,
                ShipEmail: fullIndent.ShipEmail,
                ShipBillingAddress: fullIndent.ShipBillingAddress,
              });
              indentWithDetails = fullIndent;
            } else {
              console.warn('⚠️ Could not find matching indent in getIndentList response');
              console.log('🔍 Looking for indent:', selectedIndent.IndentNo);
              console.log('📋 Available indent numbers:', data.data.map((indent: Indent) => indent.IndentNo));
              // Log first indent for debugging
              if (data.data.length > 0) {
                console.log('📋 First indent in response:', data.data[0]);
                console.log('📋 First indent IndentNo:', data.data[0].IndentNo);
              }
            }
          } else {
            console.warn('⚠️ Unexpected API response structure:', data);
            console.warn('⚠️ Response status:', data.status);
            console.warn('⚠️ Response data type:', typeof data.data);
            console.warn('⚠️ Response data is array:', Array.isArray(data.data));
          }
        } else {
          console.error('❌ Failed to fetch full indent details. Response status:', response.status);
        }
      } catch (error) {
        console.error('❌ Error fetching full indent details:', error);
        // Continue with selectedIndent even if fetch fails
      }
      let actualTransferData;
      
      if (transferId) {
        // Fetch the actual transfer data from the database
        actualTransferData = await fetchTransferData(transferId);
        
        if (!actualTransferData) {
          console.error('Transfer not found in database');
          return null;
        }
      } else if (transferData) {
        // Use the transfer data directly if no transfer ID available
        console.log('Using transfer data directly for gate pass creation');
        actualTransferData = transferData;
      } else {
        console.error('No transfer ID or transfer data provided');
        return null;
      }

      console.log('=== GATE PASS CREATION DEBUG ===');
      console.log('Actual transfer data for gate pass:', actualTransferData);
      console.log('Transfer products for gate pass:', actualTransferData.Products);
      
      // Generate gate pass number
      const gatePassType = indentWithDetails.IsInternal ? 'internal' : 'external';
      const gatePassNumber = generateGatePassNumber(gatePassType);
      const gatePassDate = new Date().toISOString();

      // Convert actual transfer products to gate pass products
      // Use the products that were actually transferred
      // Fetch product details including HSN code for all products
      const gatePassProducts = await Promise.all(
        actualTransferData.Products.map(async (product: any) => {
          const indentItem = indentWithDetails.IndentItems.find(item => item.ProductCode === product.ProductId.toString());
          
          console.log(`Mapping product ${product.ProductId}:`, {
            productId: product.ProductId,
            indentQty: product.IndentQty,
            hasSerialNumber: indentItem?.HasSerialNumber,
            indentItemTitle: indentItem?.Title,
            indentItemHSN: indentItem?.HSN || indentItem?.HSNCode
          });
          
          // Prefer serial numbers coming back from the created transfer itself
          let serialsFromTransfer: string[] = [];
          if (Array.isArray(product.SerialNumbers) && product.SerialNumbers.length > 0) {
            const first = product.SerialNumbers[0];
            if (typeof first === 'string') {
              serialsFromTransfer = product.SerialNumbers as string[];
            } else if (typeof first === 'object' && first !== null) {
              serialsFromTransfer = (product.SerialNumbers as any[])
                .map(sn => sn.SerialNumber || sn.serialNumber || sn.SerialNo || sn.serial || '')
                .filter(Boolean);
            }
          } else if (typeof (product as any).SerialNumber === 'string') {
            serialsFromTransfer = [(product as any).SerialNumber];
          }

          // Fetch HSN/HasSerialNumber from ShowProducts using source project and part number/name
          const filter = indentItem?.PartNumber || indentItem?.Title || '';
          const meta = filters.source ? await fetchProductMetaForProject(parseInt(filters.source), filter) : null;
          const hsnCode = meta?.HSNCode || '';

          // If transfer didn't include serials but meta says product has serial numbers, fetch from API
          let serialNumberString = serialsFromTransfer.join(', ');
          if (!serialNumberString && meta?.HasSerialNumber) {
            const actualSerialNumbers = await fetchActualSerialNumbers(product.ProductId);
            serialNumberString = actualSerialNumbers.join(', ');
          }

          console.log(`✅ Product ${product.ProductId} - Serial: "${serialNumberString || '-'}", HSN: "${hsnCode || '-'}"`);
          console.log(`📋 Full indent item for product ${product.ProductId}:`, indentItem);
          console.log(`📋 Indent item as JSON:`, JSON.stringify(indentItem, null, 2));
          
          return {
            id: product.ProductId,
            productName: indentItem?.Title || `Product ${product.ProductId}`,
            partNumber: indentItem?.PartNumber || `PN-${product.ProductId}`,
            quantity: product.IndentQty, // This is the actual quantity from transfer
            serialNumber: serialNumberString,
            hsn: hsnCode, // Get HSN from indent item
          };
        })
      );
      
      console.log('Gate Pass Products:', gatePassProducts);
      console.log('=== END GATE PASS CREATION DEBUG ===');

      if (indentWithDetails.IsInternal) {
        // Create Internal Gate Pass
        // Note: Internal indents don't have origin/shipping details (they are null)
        // Internal gate passes don't require origin/shipping details
        console.log('📋 Creating Internal Gate Pass (no origin/shipping details needed)');
        const internalGatePassData = transformInternalFormDataToApiRequest({
          internalDetails: {
            fromProject: actualTransferData.FromProjectID.toString(),
            toProject: actualTransferData.ToProjectID.toString(),
          },
          products: gatePassProducts,
          gatePassDate,
          gatePassNumber,
          notReturnable: notReturnable, // Use the checkbox value
          carriedBy: carriedBy || '', // Use the carried by field value
        });

        console.log('Creating internal gate pass with data:', internalGatePassData);
        const gatePassResult = await createInternalGatePass(internalGatePassData);
        return gatePassResult;
      } else {
        // Create External Gate Pass
        // External indents have origin and shipping details - use them from the indent
        // Note: For internal indents, these fields will be null, but we only reach here for external indents
        console.log('📋 Creating External Gate Pass - Using origin/shipping details from indent');
        console.log('=== INDENT ORIGIN & SHIPPING DETAILS DEBUG ===');
        console.log('Indent with Details Object:', indentWithDetails);
        console.log('Indent IsExternal:', indentWithDetails.IsExternal);
        console.log('Indent with Details JSON:', JSON.stringify(indentWithDetails, null, 2));
        console.log('Origin Details from Indent:', {
          OriginName: indentWithDetails.OriginName,
          OriginLocality: indentWithDetails.OriginLocality,
          OriginCompany: indentWithDetails.OriginCompany,
          OriginState: indentWithDetails.OriginState,
          OriginPhone: indentWithDetails.OriginPhone,
          OriginGSTIN: indentWithDetails.OriginGSTIN,
          OriginEmail: indentWithDetails.OriginEmail,
          OriginBillingAddress: indentWithDetails.OriginBillingAddress,
        });
        console.log('Shipping Details from Indent:', {
          ShipName: indentWithDetails.ShipName,
          ShipLocality: indentWithDetails.ShipLocality,
          ShipCompany: indentWithDetails.ShipCompany,
          ShipState: indentWithDetails.ShipState,
          ShipPhone: indentWithDetails.ShipPhone,
          ShipGSTIN: indentWithDetails.ShipGSTIN,
          ShipEmail: indentWithDetails.ShipEmail,
          ShipBillingAddress: indentWithDetails.ShipBillingAddress,
        });
        console.log('=== END INDENT DETAILS DEBUG ===');
        
        // Prepare billing and shipping details from indent
        // For external indents, these fields should have values (not null)
        const billingDetails = {
          name: indentWithDetails.OriginName || '',
          locality: indentWithDetails.OriginLocality || '',
          company: indentWithDetails.OriginCompany || '',
          state: indentWithDetails.OriginState || '',
          phone: indentWithDetails.OriginPhone || '',
          gstin: indentWithDetails.OriginGSTIN || '',
          email: indentWithDetails.OriginEmail || '',
          address: indentWithDetails.OriginBillingAddress || '',
        };
        
        const shippingDetails = {
          name: indentWithDetails.ShipName || '',
          locality: indentWithDetails.ShipLocality || '',
          company: indentWithDetails.ShipCompany || '',
          state: indentWithDetails.ShipState || '',
          phone: indentWithDetails.ShipPhone || '',
          gstin: indentWithDetails.ShipGSTIN || '',
          email: indentWithDetails.ShipEmail || '',
          address: indentWithDetails.ShipBillingAddress || '',
        };
        
        console.log('📤 Billing Details being sent to gate pass:', billingDetails);
        console.log('📤 Shipping Details being sent to gate pass:', shippingDetails);
        
        const externalGatePassData = transformFormDataToApiRequest({
          billingDetails,
          shippingDetails,
          projectDetails: {
            fromProject: actualTransferData.FromProjectID.toString(),
            toProject: actualTransferData.ToProjectID.toString(),
          },
          products: gatePassProducts,
          gatePassDate,
          gatePassNumber,
          notReturnable: notReturnable, // Use the checkbox value
          carriedBy: carriedBy || '', // Use the carried by field value
        });

        console.log('🚀 Final gate pass data being sent to API:', JSON.stringify(externalGatePassData, null, 2));
        console.log('🚀 Origin details in final data:', externalGatePassData.origin_details);
        console.log('🚀 Shipping details in final data:', externalGatePassData.shipping_details);

        const gatePassResult = await createExternalGatePass(externalGatePassData);
        return gatePassResult;
      }
    } catch (error) {
      console.error('Error creating gate pass:', error);
      throw error;
    }
  };

  // Create transfer API call
  const createTransfer = async () => {
    // Check if we have indent-based or search-based products
    const isIndentBased = selectedIndent !== null;
    const isSearchBased = addedProducts.length > 0;

    // Validate requirements
    if (!isIndentBased && !isSearchBased) {
      setTransferMessage("Please either select an indent or add products via search.");
      setShowErrorDialog(true);
      return;
    }

    if (!filters.source || !filters.destination) {
      setTransferMessage("Please select source and destination projects.");
      setShowErrorDialog(true);
      return;
    }

    if (filters.source === filters.destination) {
      setTransferMessage("Source and destination projects cannot be the same.");
      setShowErrorDialog(true);
      return;
    }

    // Check for quantity errors in added products
    if (isSearchBased && Object.keys(addedProductQuantityErrors).length > 0) {
      setTransferMessage("Please fix quantity errors before creating transfer.");
      setShowErrorDialog(true);
      return;
    }

    // Validate Carried By field
    if ((isSearchBased || isIndentBased) && !carriedBy.trim()) {
      setTransferMessage("Please enter the name of the person carrying the items.");
      setShowErrorDialog(true);
      return;
    }

    // Route to appropriate flow
    if (isSearchBased && !isIndentBased) {
      await createTransferFromSearchedProducts();
    } else if (isIndentBased) {
      await createTransferFromIndent();
    }
  };

  // Create transfer from searched products (new flow - manual gate pass selection)
  const createTransferFromSearchedProducts = async () => {
    if (addedProducts.length === 0) {
      setTransferMessage("No products added. Please add products to create a transfer.");
      setShowErrorDialog(true);
      return;
    }

    setTransferLoading(true);

    try {
      // First, fetch product prices from the products API
      console.log('Fetching product prices for transfer from searched products...');
      const productsResponse = await fetch(
        `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000&FilterValue=`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }
      );

      if (!productsResponse.ok) {
        throw new Error(`Failed to fetch products: ${productsResponse.status}`);
      }

      const productsData = await productsResponse.json();
      const allProducts = productsData.status === 0 ? (productsData.data || []) : [];
      
      // Create a map of ProductId to product data for quick lookup
      const productMap = new Map<number, any>();
      allProducts.forEach((product: any) => {
        productMap.set(product.ProductId, product);
      });

      console.log(`Fetched ${allProducts.length} products. Looking up prices for ${addedProducts.length} products in transfer.`);

      // Build products array from addedProducts
      const products: TransferProduct[] = addedProducts.map(product => {
        const productData = productMap.get(product.productId);
        
        // Use actual product price (CostOfPurchase) from database, fallback to 0 if not found
        const unitPrice = productData?.CostOfPurchase ?? 0;
        const gstPer = productData?.PurchaseGST ?? 18;
        
        if (!productData) {
          console.warn(`Product ${product.productId} not found in products list. Using price 0`);
        } else {
          console.log(`Product ${product.productId} (${productData.ProductName}): Using price ${unitPrice} from database`);
        }

        return {
          ProductId: product.productId,
          UnitPrice: unitPrice,
          GstPer: gstPer,
          Total: unitPrice * product.quantity,
          InvRef: `INV-${Date.now()}`,
          IndentQty: product.quantity,
          IsAsset: false,
          IsConsumable: true,
          IsInternal: false,
          IsExternal: true,
          Company: "Enterprise Inventory ERP (Demo)",
          CompanyAddress: "Company Address",
          SerialNumbers: product.serialNumber ? [product.serialNumber] : []
        };
      });

      const transferData: TransferRequest = {
        IndentNo: `SEARCH-${Date.now()}`, // Generate unique indent number for searched products
        FromProjectID: parseInt(filters.source),
        ToProjectID: parseInt(filters.destination),
        TransferDate: filters.invoiceDate, // Send date string in YYYY-MM-DD format (not ISO datetime)
        carriedby: carriedBy || "",
        not_returnable: false, // Default to false for search-based products
        Products: products
      };

      console.log("Creating transfer from searched products:", transferData);

      const url = getApiUrl('/api/insertTransitTableLog');
      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify(transferData),
        mode: "cors",
        credentials: "omit",
      });

      console.log("Transfer API response status:", response.status);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: TransferResponse = await response.json();
      console.log("Transfer API Response:", data);

      if (data.status === 0) {
        // Transfer created successfully
        console.log('✅ Transfer created successfully from searched products!');
        
        // Show success message
        setTransferMessage("Transfer created successfully!");
        setShowSuccessDialog(true);
        
        // Prepare transfer data for gate pass page
        // Note: HSN code not available for search-based products (API doesn't support search by ID)
        const productsForGatePass = addedProducts.map((productItem) => {
          console.log(`Preparing product ${productItem.productId} for gate pass - HSN not available for search-based products`);
          
          return {
            Id: productItem.productId,
            ProductName: productItem.productName,
            PartNumber: productItem.partNumber,
            UnitPrice: 0,
            Total: 0,
            IndentQty: productItem.quantity,
            Transfered: productItem.quantity,  // Mark as transferred
            Transferred: productItem.quantity, // Alternative spelling
            TransferredQty: productItem.quantity, // Alternative field
            InTransit: productItem.quantity,
            Rejected: 0,
            SerialNumbers: productItem.serialNumber ? [productItem.serialNumber] : [],
            SerialNumber: productItem.serialNumber || '',
            HSNCode: '' // HSN not available in search-based flow
          };
        });
        
        const transferDataForGatePass = {
          fromTransfer: true,
          notReturnable: false, // Default to false for search-based products
          carriedBy: carriedBy || '', // Include carriedBy value from form
          transferData: {
            IndentNo: transferData.IndentNo,
            FromProjectID: transferData.FromProjectID,
            ToProjectID: transferData.ToProjectID,
            Products: productsForGatePass
          },
          sourceProject: projects.find(p => p.ProjectId === parseInt(filters.source)),
          destinationProject: projects.find(p => p.ProjectId === parseInt(filters.destination))
        };

        setTransferLoading(false);
        
        // Store transfer data for gate pass creation
        setTransferDataForGatePass(transferDataForGatePass);
        
        // Show gate pass type selection dialog
        setShowGatePassTypeDialog(true);

      } else {
        setTransferMessage(data.message || "Transfer creation failed. Please try again.");
        setShowErrorDialog(true);
        setTransferLoading(false);
      }
    } catch (error) {
      console.error("Error creating transfer from searched products:", error);
      setTransferMessage("An error occurred while creating the transfer. Please try again.");
      setShowErrorDialog(true);
      setTransferLoading(false);
    }
  };

  // Create transfer from indent (existing flow - with automatic gate pass)
  const createTransferFromIndent = async () => {
    if (!selectedIndent || !filters.source || !filters.destination) {
      setTransferMessage("Please select an indent, source, and destination project.");
      setShowErrorDialog(true);
      return;
    }

    if (filters.source === filters.destination) {
      setTransferMessage("Source and destination projects cannot be the same.");
      setShowErrorDialog(true);
      return;
    }

    // Get all product codes from indent
    const allProductCodes = selectedIndent.IndentItems.map(item => item.ProductCode);
    
    if (allProductCodes.length === 0) {
      setTransferMessage("No products found in the selected indent.");
      setShowErrorDialog(true);
      return;
    }
    
    // Filter products with valid quantities for transfer
    console.log('=== QUANTITY VALIDATION DEBUG ===');
    console.log('All product codes:', allProductCodes);
    console.log('Transfering quantities:', transferingQuantities);
    console.log('Selected serial numbers:', selectedSerialNumbers);
    
    const validProductCodes = allProductCodes.filter(productCode => {
      const indentItem = selectedIndent.IndentItems.find(item => item.ProductCode === productCode);
      if (!indentItem) return false;
      
      console.log(`Checking product ${productCode}:`, {
        title: indentItem.Title,
        hasSerialNumber: indentItem.HasSerialNumber,
        indentQty: indentItem.IndentQty,
        enteredQty: transferingQuantities[productCode]?.qty,
        selectedSerials: selectedSerialNumbers[productCode]
      });
      
      // For products with serial numbers, check if serial numbers are selected
      if (indentItem.HasSerialNumber === 1) {
        const selectedSerials = selectedSerialNumbers[productCode] || [];
        const isValid = selectedSerials.length > 0;
        console.log(`Product ${productCode} (serial): ${isValid ? 'VALID' : 'INVALID'} - ${selectedSerials.length} serials selected`);
        return isValid;
      } else {
        // For products without serial numbers, check if quantity is entered and > 0
        const enteredQty = parseInt(transferingQuantities[productCode]?.qty || '0');
        const isValid = enteredQty > 0;
        console.log(`Product ${productCode} (quantity): ${isValid ? 'VALID' : 'INVALID'} - entered: ${enteredQty}, indent: ${indentItem.IndentQty}`);
        return isValid;
      }
    });
    
    console.log('Valid product codes after filtering:', validProductCodes);
    console.log('=== END QUANTITY VALIDATION DEBUG ===');
    
    if (validProductCodes.length === 0) {
      setTransferMessage("No products have valid quantities. Please enter quantities for products or select serial numbers.");
      setShowErrorDialog(true);
      return;
    }

    setTransferLoading(true);

    try {
      // First, fetch product prices from the products API
      console.log('Fetching product prices for transfer...');
      const productsResponse = await fetch(
        `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000&FilterValue=`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }
      );

      if (!productsResponse.ok) {
        throw new Error(`Failed to fetch products: ${productsResponse.status}`);
      }

      const productsData = await productsResponse.json();
      const allProducts = productsData.status === 0 ? (productsData.data || []) : [];
      
      // Create a map of ProductId to product data for quick lookup
      const productMap = new Map<number, any>();
      allProducts.forEach((product: any) => {
        productMap.set(product.ProductId, product);
      });

      console.log(`Fetched ${allProducts.length} products. Looking up prices for ${validProductCodes.length} products in transfer.`);

      // Build products array - only include products with valid quantities
      const products: TransferProduct[] = validProductCodes.map(productCode => {
        const indentItem = selectedIndent.IndentItems.find(item => item.ProductCode === productCode);
        if (!indentItem) return null;

        const productId = parseInt(productCode);
        const product = productMap.get(productId);
        
        // Use actual product price (CostOfPurchase) from database, fallback to indentItem.UnitPrice if not found
        const unitPrice = product?.CostOfPurchase ?? indentItem.UnitPrice ?? 0;
        
        if (!product) {
          console.warn(`Product ${productId} not found in products list. Using indentItem.UnitPrice: ${indentItem.UnitPrice}`);
        } else {
          console.log(`Product ${productId} (${product.ProductName}): Using price ${unitPrice} from database`);
        }

        const isAsset = selectedIndent.IsAsset;
        const isConsumable = selectedIndent.IsConsumable;
        const isInternal = selectedIndent.IsInternal;
        const isExternal = selectedIndent.IsExternal;

        // Serial numbers - only for products with serial numbers
        const serialNumbers = indentItem.HasSerialNumber === 1 ? (selectedSerialNumbers[productCode] || []) : [];
        
        // For products with serial numbers, IndentQty should match the number of serial numbers
        // For others, use Transfering Qty
        const indentQty = indentItem.HasSerialNumber === 1 
          ? serialNumbers.length  // Match number of serial numbers (must be > 0 due to validation)
          : parseInt(transferingQuantities[productCode]?.qty || '0');

        return {
          ProductId: productId,
          UnitPrice: unitPrice,
          GstPer: product?.PurchaseGST ?? 18, // Use product's GST percentage, default to 18
          Total: unitPrice * indentQty,
          InvRef: `INV-${Date.now()}`, // Generate invoice reference
          IndentQty: indentQty,
          IsAsset: isAsset,
          IsConsumable: isConsumable,
          IsInternal: isInternal,
          IsExternal: isExternal,
          Company: selectedIndent.Company || "Enterprise Inventory ERP (Demo)",
          CompanyAddress: selectedIndent.Address || "Company Address",
          SerialNumbers: serialNumbers
        };
      }).filter(Boolean) as TransferProduct[];

      const transferData: TransferRequest = {
        IndentNo: selectedIndent.IndentNo,
        FromProjectID: parseInt(filters.source),
        ToProjectID: parseInt(filters.destination),
        TransferDate: filters.invoiceDate, // Send date string in YYYY-MM-DD format (not ISO datetime)
        carriedby: carriedBy || "",
        not_returnable: notReturnable,
        Products: products
      };

      console.log("Creating transfer with data:", transferData);
      console.log("=== POST API CALL BODY ===");
      console.log("URL:", getApiUrl('/api/insertTransitTableLog'));
      console.log("Request Body:", JSON.stringify(transferData, null, 2));
      console.log("=== END POST API CALL BODY ===");

      const url = getApiUrl('/api/insertTransitTableLog');
      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify(transferData),
        mode: "cors",
        credentials: "omit",
      });

      console.log("Transfer API response status:", response.status);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: TransferResponse = await response.json();
      console.log("Transfer API Response:", data);
      console.log("Transfer API Response data field:", data.data);
      console.log("Transfer API Response data type:", typeof data.data);

      if (data.status === 0) {
        // Step 1: Transfer created successfully
        console.log('✅ Transfer created successfully!');
        
        // Set initial success message
        setTransferMessage("Transfer created successfully!");
        
        // Step 2: Wait a moment for the server to process the transfer
        console.log('⏳ Waiting for server to process transfer...');
        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
        
        // Step 3: Fetch the actual transfer data to see what products it contains
        console.log('🔍 Fetching actual transfer data to get exact products...');
        const transferDateForSearch = new Date(filters.invoiceDate).toISOString().split('T')[0];
        console.log('📅 Searching with date:', transferDateForSearch);
        const actualTransferData = await fetchTransferData(selectedIndent.IndentNo, transferDateForSearch);
        
        if (!actualTransferData) {
          throw new Error('Could not fetch the created transfer data');
        }
        
        console.log('📋 Actual transfer contains products:', actualTransferData.Products);
        console.log('📊 Number of products in actual transfer:', actualTransferData.Products.length);
        
        // Step 4: Create gate pass using ONLY the products from the actual transfer
        console.log('🎫 Creating gate pass with products from actual transfer...');
        console.log('📦 Transfer number (stno) from response:', data.stno);
        try {
          const gatePassResult = await createGatePassFromActualTransfer(actualTransferData, data.stno);
          
          if (gatePassResult && gatePassResult.length > 0) {
            const gatePass = gatePassResult[0];
            setTransferMessage(`Transfer and ${selectedIndent.IsInternal ? 'Internal' : 'External'} Gate Pass created successfully! Gate Pass ID: ${gatePass.GatePassID}, Gate Pass Number: ${gatePass.GatePassNo}`);
          } else {
            // Keep the initial success message if gate pass creation fails
            setTransferMessage("Transfer created successfully!");
          }
        } catch (gatePassError) {
          console.error('Gate pass creation failed:', gatePassError);
          // Keep the initial success message if gate pass creation fails
          setTransferMessage("Transfer created successfully!");
        }
        
        // Show success dialog with final message
        setShowSuccessDialog(true);
      } else {
        setTransferMessage(data.message || "Transfer creation failed. Please try again.");
        setShowErrorDialog(true);
      }
    } catch (error) {
      console.error("Error creating transfer:", error);
      setTransferMessage("An error occurred while creating the transfer. Please try again.");
      setShowErrorDialog(true);
    } finally {
      setTransferLoading(false);
    }
  };

  // Initialize transfering quantities when indents are loaded
  useEffect(() => {
    if (searchedIndents.length > 0) {
      const initialQuantities: Record<string, { qty: string; count: string }> = {};
      const initialSerialNumbers: Record<string, string[]> = {};
      
      searchedIndents.forEach(indent => {
        indent.IndentItems.forEach(item => {
          initialQuantities[item.ProductCode] = {
            qty: '',
            count: '0'
          };
          initialSerialNumbers[item.ProductCode] = [];
        });
      });
      
      setTransferingQuantities(initialQuantities);
      setSelectedSerialNumbers(initialSerialNumbers);
    }
  }, [searchedIndents]);

  // Fetch projects from API
  const fetchProjects = async () => {
    setProjectsLoading(true);
    try {
      const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_PROJECTS);
      console.log("Fetching projects from URL:", url);
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });
      
      console.log("Projects response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const projectsResponse = await response.json();
      console.log("Projects API Response:", projectsResponse);
      
      if (projectsResponse.status === 0 && projectsResponse.data) {
        setProjects(Array.isArray(projectsResponse.data) ? projectsResponse.data : []);
        console.log("Updated projects:", Array.isArray(projectsResponse.data) ? projectsResponse.data : []);
      } else {
        console.warn("Unexpected projects API response structure:", projectsResponse);
        setProjects([]);
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
      setProjects([]);
    } finally {
      setProjectsLoading(false);
    }
  };

  // API call for indent search
  const searchIndents = async (indentNo: string) => {
    if (!indentNo.trim()) {
      setSearchedIndents([]);
      setSelectedIndent(null);
      setDestinationDisabled(false);
      setFilters(prev => ({ ...prev, destination: "" }));
      setExpandedIndent(null);
      return;
    }
    
    setIndentLoading(true);
    try {
      const url = getApiUrl(`${API_CONFIG.ENDPOINTS.GET_INDENT_BY_NUMBER}?indentNo=${indentNo.trim()}`);
      console.log("Searching indents with URL:", url);
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });
      
      console.log("Indent search response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: IndentSearchResponse = await response.json();
      console.log("Indent search API Response:", data);
      console.log("Indent search API Response (full):", JSON.stringify(data, null, 2));
      
      if (data.status === 0 && data.data && Array.isArray(data.data) && data.data.length > 0) {
        console.log("First indent from API:", data.data[0]);
        console.log("First indent origin details:", {
          OriginName: data.data[0].OriginName,
          OriginLocality: data.data[0].OriginLocality,
          OriginCompany: data.data[0].OriginCompany,
        });
        console.log("First indent shipping details:", {
          ShipName: data.data[0].ShipName,
          ShipLocality: data.data[0].ShipLocality,
          ShipCompany: data.data[0].ShipCompany,
        });
        setSearchedIndents(data.data);
        console.log("Updated searched indents:", data.data);
        
        // Extract LocationID from the first indent
        const firstIndent = data.data[0];
        const locationId = firstIndent.LocationID;
        console.log("LocationID from indent:", locationId);
        
        // Find matching project by ProjectId
        const matchingProject = projects.find(project => project.ProjectId === locationId);
        console.log("Matching project:", matchingProject);
        
        if (matchingProject) {
          // Set destination to the matching project and disable the dropdown
          setFilters(prev => ({ ...prev, destination: matchingProject.ProjectId.toString() }));
          setDestinationDisabled(true);
          console.log("Destination set to:", matchingProject.ProjectName, "and disabled");
        } else {
          // No matching project found, keep destination empty and enabled
          setFilters(prev => ({ ...prev, destination: "" }));
          setDestinationDisabled(false);
          console.log("No matching project found for LocationID:", locationId);
        }
      } else {
        // No data or empty response, reset destination
        setSearchedIndents([]);
        setFilters(prev => ({ ...prev, destination: "" }));
        setDestinationDisabled(false);
        console.log("No indents found or empty response");
      }
    } catch (error) {
      console.error("Error searching indents:", error);
      setSearchedIndents([]);
      setFilters(prev => ({ ...prev, destination: "" }));
      setDestinationDisabled(false);
    } finally {
      setIndentLoading(false);
    }
  };

  // Load projects on component mount
  useEffect(() => {
    fetchProjects();
  }, []);

  // Auto-search indents when indent number changes
  useEffect(() => {
    if (filters.indent.trim()) {
      const timeoutId = setTimeout(() => {
        searchIndents(filters.indent);
      }, 500); // Debounce search by 500ms
      
      return () => clearTimeout(timeoutId);
    } else {
      // Clear search results when indent field is empty
      setSearchedIndents([]);
      setSelectedIndent(null);
      setDestinationDisabled(false);
      setFilters(prev => ({ ...prev, destination: "" }));
      setExpandedIndent(null);
    }
  }, [filters.indent]);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary to-primary/90 shadow-xl">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <Link to="/transfer-inventory">
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10 backdrop-blur-sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">New Transfer</h1>
              <p className="text-primary-foreground/80 text-sm">Create a new inventory transfer</p>
            </div>
          </div>
        </div>
      </header>

      <main className="bg-white">
        <div className="container mx-auto px-4 sm:px-6 py-8">
          {/* Filters Section */}
          <Card className="shadow-lg border-0 bg-white/50 mb-8">
            <CardHeader>
              <CardTitle>Transfer Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Row 1: Indent, Source, Destination Project */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="indent">Indent</Label>
                  <div className="relative">
                    <Input
                      id="indent"
                      type="text"
                      value={filters.indent}
                      onChange={(e) => setFilters(prev => ({ ...prev, indent: e.target.value }))}
                      placeholder="Enter indent number to search automatically"
                      className="mt-2"
                    />
                    {indentLoading && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="source">Source Project</Label>
                  <select
                    id="source"
                    value={filters.source}
                    onChange={(e) => handleSourceChange(e.target.value)}
                    disabled={projectsLoading}
                    className="w-full h-12 px-3 py-2 border border-input rounded-md bg-background text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                  >
                    <option value="">{projectsLoading ? 'Loading projects...' : 'Select source project'}</option>
                    {projects.map((project) => (
                      <option key={project.ProjectId} value={project.ProjectId.toString()}>
                        {project.ProjectName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="destination">Destination Project</Label>
                  <select
                    id="destination"
                    value={filters.destination}
                    onChange={(e) => handleDestinationChange(e.target.value)}
                    disabled={projectsLoading || destinationDisabled}
                    className={`w-full h-12 px-3 py-2 border border-input rounded-md bg-background text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent ${
                      destinationDisabled ? 'bg-muted cursor-not-allowed' : ''
                    }`}
                  >
                    <option value="">
                      {projectsLoading ? 'Loading projects...' : 
                       destinationDisabled ? 'Auto-selected from indent' : 'Select destination project'}
                    </option>
                    {projects.map((project) => (
                      <option 
                        key={project.ProjectId} 
                        value={project.ProjectId.toString()}
                        disabled={project.ProjectId.toString() === filters.source}
                      >
                        {project.ProjectName}
                      </option>
                    ))}
                  </select>
                  {destinationDisabled && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Destination automatically set from indent location
                    </p>
                  )}
                </div>
              </div>
              
              {loadingSerialNumbers && (
                <div className="flex items-center justify-center gap-2 py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">Loading product details...</span>
                </div>
              )}

              {/* Row 2: Product Search, Transfer Date */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <ProductAutocomplete
                    id="product-search"
                    label="Search Product"
                    placeholder="Search by product name, part number, or barcode..."
                    value={searchValue}
                    onChange={(value) => setSearchValue(value)}
                    onProductSelect={handleProductSelect}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invoiceDate">Transfer Date</Label>
                  <Input
                    id="invoiceDate"
                    type="date"
                    value={filters.invoiceDate}
                    onChange={(e) => setFilters(prev => ({ ...prev, invoiceDate: e.target.value }))}
                    className="h-12 shadow-sm"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Added Products Table */}
          {addedProducts.length > 0 && (
            <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm mb-8">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Package className="w-5 h-5 mr-2" />
                    Added Products ({addedProducts.length})
                  </div>
                  {!filters.source && (
                    <Badge variant="secondary" className="text-xs">
                      Select source project to validate quantities
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product Name</TableHead>
                        <TableHead>Part Number</TableHead>
                        <TableHead>Barcode</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Serial Number</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {addedProducts.map((product) => (
                        <TableRow key={product.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium">{product.productName}</TableCell>
                          <TableCell className="font-mono text-sm">{product.partNumber}</TableCell>
                          <TableCell className="font-mono text-sm">{product.barcode || 'N/A'}</TableCell>
                          <TableCell>
                            <div>
                              <Input
                                type="number"
                                min={product.hasSerialNumber ? 1 : 1}
                                max={product.hasSerialNumber ? 1 : undefined}
                                value={product.quantity}
                                disabled={product.hasSerialNumber}
                                onChange={(e) => handleQuantityChange(product.id, e.target.value)}
                                className={`w-20 h-9 ${addedProductQuantityErrors[product.id] ? 'border-red-500' : ''}`}
                              />
                              {addedProductQuantityErrors[product.id] && (
                                <p className="text-xs text-red-600 mt-1 whitespace-nowrap">
                                  {addedProductQuantityErrors[product.id]}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {product.serialNumber ? (
                              <Badge variant="outline" className="font-mono">
                                {product.serialNumber}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">N/A</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveProduct(product.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="mt-6 pt-6 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="carriedBy" className="text-sm font-medium">
                      Material Carried by <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="carriedBy"
                      type="text"
                      placeholder="Enter name of person carrying the items"
                      value={carriedBy}
                      onChange={(e) => setCarriedBy(e.target.value)}
                      className="w-full"
                      required
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Indent Search Results */}
          {filters.indent && !indentLoading && searchedIndents.length === 0 && (
            <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm mb-8">
              <CardContent className="p-8 text-center">
                <div className="text-muted-foreground">
                  <p className="text-lg font-medium mb-2">No indents found</p>
                  <p className="text-sm">No indents found for the search term: <span className="font-mono font-semibold">{filters.indent}</span></p>
                </div>
              </CardContent>
            </Card>
          )}
          
          {searchedIndents.length > 0 && (
            <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm mb-8">
              <CardHeader>
                <CardTitle>Search Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Select</TableHead>
                        <TableHead>IndentNo</TableHead>
                        <TableHead>CreatedOn</TableHead>
                        <TableHead>CreatedBy</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Int/Ext</TableHead>
                        <TableHead>Company</TableHead>
                        <TableHead>Address</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {searchedIndents.map((indent) => (
                        <React.Fragment key={indent.IndentNo}>
                          <TableRow 
                            className={`cursor-pointer hover:bg-muted/50 ${
                              selectedIndent?.IndentNo === indent.IndentNo ? 'bg-primary/10 border-primary' : ''
                            }`}
                            onClick={() => setSelectedIndent(indent)}
                          >
                            <TableCell>
                              <input
                                type="radio"
                                name="selectedIndent"
                                checked={selectedIndent?.IndentNo === indent.IndentNo}
                                onChange={() => setSelectedIndent(indent)}
                                className="w-4 h-4 text-primary"
                              />
                            </TableCell>
                            <TableCell className="font-medium">{indent.IndentNo}</TableCell>
                            <TableCell>{new Date(indent.CreatedOn).toLocaleDateString()}</TableCell>
                            <TableCell>{indent.CreatedBy}</TableCell>
                            <TableCell>
                              <Badge variant={indent.IsAsset ? "default" : "secondary"}>
                                {indent.IsAsset ? "Asset" : indent.IsConsumable ? "Consumable" : "Unknown"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={indent.IsInternal ? "default" : "secondary"}>
                                {indent.IsInternal ? "Internal" : "External"}
                              </Badge>
                            </TableCell>
                            <TableCell>{indent.Company || 'N/A'}</TableCell>
                            <TableCell>{indent.Address || 'N/A'}</TableCell>
                          </TableRow>
                          
                          {/* Expanded Product Details - Always visible */}
                          <TableRow>
                            <TableCell colSpan={8} className="p-0">
                                <Card className="m-4 shadow-md">
                                  <CardHeader className="pb-4">
                                    <div className="flex items-center justify-between">
                                      <CardTitle className="flex items-center text-lg">
                                        <Eye className="w-5 h-5 mr-2 text-primary" />
                                        Products in Indent - {indent.IndentNo}
                                      </CardTitle>
                                    </div>
                                  </CardHeader>
                                  <CardContent>
                                    {/* Indent Details */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-secondary/20 rounded-lg mb-6">
                                      <div>
                                        <Label className="text-sm font-medium text-muted-foreground">Indent Number</Label>
                                        <p className="font-semibold">{indent.IndentNo}</p>
                                      </div>
                                      <div>
                                        <Label className="text-sm font-medium text-muted-foreground">Created By</Label>
                                        <p className="font-semibold">{indent.CreatedBy}</p>
                                      </div>
                                      <div>
                                        <Label className="text-sm font-medium text-muted-foreground">Created On</Label>
                                        <p className="font-semibold">{new Date(indent.CreatedOn).toLocaleDateString()}</p>
                                      </div>
                                      <div>
                                        <Label className="text-sm font-medium text-muted-foreground">Type</Label>
                                        <Badge variant={indent.IsAsset ? "default" : "secondary"}>
                                          {indent.IsAsset ? "Asset" : indent.IsConsumable ? "Consumable" : "Unknown"}
                                        </Badge>
                                      </div>
                                    </div>
                                    
                                    {/* Products Table */}
                                    <div>
                                      <Label className="text-sm font-medium text-muted-foreground mb-2 block">Products</Label>
                                      <div className="overflow-x-auto">
                                        <Table>
                                          <TableHeader>
                                            <TableRow>
                                              <TableHead>Part Number</TableHead>
                                              <TableHead>Title</TableHead>
                                              <TableHead>Has Serial Number</TableHead>
                                              <TableHead>Indent Qty</TableHead>
                                              <TableHead>Transferring Qty</TableHead>
                                              <TableHead>Count</TableHead>
                                              <TableHead>Serial Numbers</TableHead>
                                              <TableHead>Transferring Count</TableHead>
                                              <TableHead>Unit Price</TableHead>
                                            </TableRow>
                                          </TableHeader>
                                          <TableBody>
                                            {indent.IndentItems.map((item, index) => (
                                              <React.Fragment key={index}>
                                                <TableRow className="hover:bg-muted/30">
                                                  <TableCell className="font-medium">{item.PartNumber}</TableCell>
                                                  <TableCell>{item.Title}</TableCell>
                                                  <TableCell>
                                                    <div className="flex items-center">
                                                      {item.HasSerialNumber === 1 ? (
                                                        <>
                                                          <CheckCircle className="w-4 h-4 text-green-600 mr-1" />
                                                          <span className="text-green-600 font-semibold">Yes</span>
                                                        </>
                                                      ) : (
                                                        <>
                                                          <XCircle className="w-4 h-4 text-red-600 mr-1" />
                                                          <span className="text-red-600 font-semibold">No</span>
                                                        </>
                                                      )}
                                                    </div>
                                                  </TableCell>
                                                  <TableCell className="font-semibold text-green-600">
                                                    {item.HasSerialNumber === 1 ? '-' : item.IndentQty}
                                                  </TableCell>
                                                  <TableCell>
                                                    {item.HasSerialNumber === 0 ? (
                                                      <div>
                                                        <Input
                                                          type="text"
                                                          value={transferingQuantities[item.ProductCode]?.qty || ''}
                                                          onChange={(e) => handleTransferingQtyChange(item.ProductCode, e.target.value)}
                                                          placeholder="Enter qty"
                                                          className={`w-20 h-8 text-sm ${quantityErrors[item.ProductCode] ? 'border-red-500' : ''}`}
                                                        />
                                                        {quantityErrors[item.ProductCode] && (
                                                          <p className="text-xs text-red-600 mt-1">{quantityErrors[item.ProductCode]}</p>
                                                        )}
                                                      </div>
                                                    ) : (
                                                      <span className="text-muted-foreground">-</span>
                                                    )}
                                                  </TableCell>
                                                  <TableCell className="font-semibold text-blue-600">
                                                    {item.HasSerialNumber === 1 ? item.IndentQty : '-'}
                                                  </TableCell>
                                                  <TableCell>
                                                    {item.HasSerialNumber === 1 ? (
                                                      <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleOpenSerialDialog(item)}
                                                        className="text-primary border-primary hover:bg-primary/10"
                                                      >
                                                        Add Serial Numbers
                                                      </Button>
                                                    ) : (
                                                      <span className="text-muted-foreground">-</span>
                                                    )}
                                                  </TableCell>
                                                  <TableCell>
                                                    {item.HasSerialNumber === 1 ? (
                                                      <Input
                                                        type="text"
                                                        value={transferingQuantities[item.ProductCode]?.count || '0'}
                                                        readOnly
                                                        placeholder="Auto count"
                                                        className="w-20 h-8 text-sm bg-muted cursor-not-allowed"
                                                      />
                                                    ) : (
                                                      <span className="text-muted-foreground">-</span>
                                                    )}
                                                  </TableCell>
                                                  <TableCell className="font-semibold text-blue-600">₹{item.UnitPrice.toLocaleString()}</TableCell>
                                                </TableRow>
                                                
                                                {/* Display selected serial numbers as line items */}
                                                {item.HasSerialNumber === 1 && selectedSerialNumbers[item.ProductCode] && selectedSerialNumbers[item.ProductCode].length > 0 && (
                                                  <TableRow>
                                                    <TableCell colSpan={9} className="p-0">
                                                      <div className="bg-muted/20 p-4 border-l-4 border-primary/30">
                                                        <Label className="text-sm font-medium text-muted-foreground mb-2 block">
                                                          Selected Serial Numbers for {item.Title}:
                                                        </Label>
                                                        <div className="space-y-1">
                                                          {selectedSerialNumbers[item.ProductCode].map((serial, idx) => (
                                                            <div key={idx} className="flex items-center justify-between p-2 bg-white rounded border border-border">
                                                              <Badge variant="outline" className="font-mono">
                                                                {serial}
                                                              </Badge>
                                                              <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => handleSerialNumberSelection(item.ProductCode, serial, false)}
                                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                              >
                                                                <XCircle className="w-4 h-4" />
                                                              </Button>
                                                            </div>
                                                          ))}
                                                        </div>
                                                      </div>
                                                    </TableCell>
                                                  </TableRow>
                                                )}
                                              </React.Fragment>
                                            ))}
                                          </TableBody>
                                        </Table>
                                      </div>
                                    </div>
                                    
                                    {/* Not Returnable Checkbox */}
                                    <div className="mt-6 p-4 bg-secondary/10 rounded-lg border border-border">
                                      <div className="flex items-center space-x-3">
                                        <Checkbox
                                          id="not-returnable"
                                          checked={notReturnable}
                                          onCheckedChange={(checked) => setNotReturnable(checked as boolean)}
                                          className="h-5 w-5"
                                        />
                                        <label
                                          htmlFor="not-returnable"
                                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                        >
                                          Not Returnable
                                        </label>
                                      </div>
                                      <p className="text-xs text-muted-foreground mt-2 ml-8">
                                        Check this box if the transferred items are not expected to be returned
                                      </p>
                                    </div>
                                    
                                    {/* Carried By field */}
                                    <div className="mt-6 pt-6 border-t">
                                      <div className="space-y-2">
                                        <Label htmlFor="carriedBy-indent" className="text-sm font-medium">
                                          Material Carried by <span className="text-red-500">*</span>
                                        </Label>
                                        <Input
                                          id="carriedBy-indent"
                                          type="text"
                                          placeholder="Enter name of person carrying the items"
                                          value={carriedBy}
                                          onChange={(e) => setCarriedBy(e.target.value)}
                                          className="w-full"
                                          required
                                        />
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              </TableCell>
                            </TableRow>
                        </React.Fragment>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <Button
              variant="default"
              size="lg"
              disabled={(!selectedIndent && addedProducts.length === 0) || transferLoading || !filters.source || !filters.destination}
              onClick={createTransfer}
              className="shadow-lg hover:shadow-xl transition-all duration-300"
            >
              {transferLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Creating Transfer & Gate Pass...
                </>
              ) : (
                'Create Transfer & Gate Pass'
              )}
            </Button>
            
            {/* Show requirements message when button is disabled */}
            {((!selectedIndent && addedProducts.length === 0) || !filters.source || !filters.destination) && !transferLoading && (
              <div className="text-sm text-muted-foreground bg-secondary/30 p-3 rounded-md">
                <p className="font-medium mb-1">Required to create transfer:</p>
                <ul className="list-disc list-inside space-y-1">
                  {!filters.source && <li>Select a <strong>Source Project</strong></li>}
                  {!filters.destination && <li>Select a <strong>Destination Project</strong></li>}
                  {!selectedIndent && addedProducts.length === 0 && (
                    <li>Either select an <strong>Indent</strong> or add <strong>Products</strong> via search</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Serial Number Selection Dialog */}
      <Dialog open={showSerialDialog} onOpenChange={handleCloseSerialDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <CheckCircle className="w-5 h-5 mr-2 text-primary" />
              Select Serial Numbers - {currentSerialItem?.Title}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {currentSerialItem && (
              <>
                <div className="mb-4 p-3 bg-secondary/20 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <Label className="font-medium text-muted-foreground">Part Number:</Label>
                      <p className="font-semibold">{currentSerialItem.PartNumber}</p>
                    </div>
                    <div>
                      <Label className="font-medium text-muted-foreground">Available:</Label>
                      <p className="font-semibold">{currentSerialItem.SerialNumbers.length} serial numbers</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  <Label className="text-sm font-medium">Select serial numbers:</Label>
                  {currentSerialItem.SerialNumbers.map((serial, idx) => (
                    <div key={idx} className="flex items-center space-x-3 p-2 hover:bg-muted/50 rounded">
                      <input
                        type="checkbox"
                        id={`dialog-serial-${currentSerialItem.ProductCode}-${idx}`}
                        checked={selectedSerialNumbers[currentSerialItem.ProductCode]?.includes(serial) || false}
                        onChange={(e) => handleSerialNumberSelection(currentSerialItem.ProductCode, serial, e.target.checked)}
                        className="w-4 h-4 text-primary"
                      />
                      <label htmlFor={`dialog-serial-${currentSerialItem.ProductCode}-${idx}`} className="text-sm flex-1 cursor-pointer">
                        <Badge variant="outline" className="cursor-pointer font-mono">
                          {serial}
                        </Badge>
                      </label>
                    </div>
                  ))}
                </div>
                
                <div className="mt-4 p-3 bg-primary/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Selected: <span className="font-semibold text-primary">
                      {selectedSerialNumbers[currentSerialItem.ProductCode]?.length || 0}
                    </span> of {currentSerialItem.SerialNumbers.length} serial numbers
                  </p>
                </div>
              </>
            )}
          </div>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={handleCloseSerialDialog}>
              Cancel
            </Button>
            <Button onClick={handleSerialDialogOk} className="bg-primary hover:bg-primary/90">
              OK
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Serial Number Selection Dialog for Product Search */}
      <Dialog open={showSerialSelectionDialog} onOpenChange={handleCloseSerialSelectionDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Package className="w-5 h-5 mr-2 text-primary" />
              Select Serial Numbers - {currentProductForSerial?.ProductName}
            </DialogTitle>
          </DialogHeader>
          
          {loadingSerialNumbers ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">Loading serial numbers...</span>
            </div>
          ) : (
            <>
              <div className="py-4 flex-1 overflow-hidden flex flex-col">
                {currentProductForSerial && (
                  <>
                    <div className="mb-4 p-4 bg-secondary/20 rounded-lg">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <Label className="font-medium text-muted-foreground">Product Name:</Label>
                          <p className="font-semibold">{currentProductForSerial.ProductName}</p>
                        </div>
                        <div>
                          <Label className="font-medium text-muted-foreground">Part Number:</Label>
                          <p className="font-semibold">{currentProductForSerial.PartNumber}</p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <Label className="font-medium text-muted-foreground">Available Serial Numbers:</Label>
                        <p className="font-semibold text-primary">{availableSerialNumbers.length} serial numbers</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <Label className="text-sm font-medium">Select serial numbers to add:</Label>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={handleSelectAllSerialNumbers}
                      >
                        {selectedSerialNumbersForAdd.length === availableSerialNumbers.length ? 'Deselect All' : 'Select All'}
                      </Button>
                    </div>
                    
                    <div className="space-y-2 flex-1 overflow-y-auto border rounded-md p-3 bg-muted/10">
                      {availableSerialNumbers.map((serial, idx) => (
                        <div 
                          key={idx} 
                          className={cn(
                            "flex items-center space-x-3 p-3 rounded-md transition-colors cursor-pointer",
                            selectedSerialNumbersForAdd.includes(serial.SerialNumber) 
                              ? "bg-primary/10 border border-primary" 
                              : "bg-white hover:bg-muted/50 border border-border"
                          )}
                          onClick={() => handleSerialNumberToggle(serial.SerialNumber)}
                        >
                          <input
                            type="checkbox"
                            id={`serial-select-${idx}`}
                            checked={selectedSerialNumbersForAdd.includes(serial.SerialNumber)}
                            onChange={() => handleSerialNumberToggle(serial.SerialNumber)}
                            className="w-4 h-4 text-primary cursor-pointer"
                            onClick={(e) => e.stopPropagation()}
                          />
                          <label 
                            htmlFor={`serial-select-${idx}`} 
                            className="flex-1 cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <Badge variant="outline" className="font-mono text-sm">
                                {serial.SerialNumber}
                              </Badge>
                              <div className="flex gap-2 text-xs text-muted-foreground">
                                <span>Project: {serial.ProjectName}</span>
                                <Badge variant={serial.Status === "1" ? "default" : "secondary"} className="text-xs">
                                  {serial.Status === "1" ? "Available" : "Unavailable"}
                                </Badge>
                              </div>
                            </div>
                          </label>
                        </div>
                      ))}
                      
                      {availableSerialNumbers.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                          <p>No serial numbers available for this product</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-4 p-3 bg-primary/10 rounded-lg">
                      <p className="text-sm font-medium">
                        Selected: <span className="font-bold text-primary text-lg">
                          {selectedSerialNumbersForAdd.length}
                        </span> of {availableSerialNumbers.length} serial numbers
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button variant="outline" onClick={handleCloseSerialSelectionDialog}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleAddSelectedSerialNumbers} 
                  className="bg-primary hover:bg-primary/90"
                  disabled={selectedSerialNumbersForAdd.length === 0}
                >
                  <Package className="w-4 h-4 mr-2" />
                  Add to Table ({selectedSerialNumbersForAdd.length})
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-green-600">
              <CheckCircle className="w-6 h-6 mr-2" />
              Transfer & Gate Pass Created Successfully
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">{transferMessage}</p>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => {
              setShowSuccessDialog(false);
              navigate("/transfer-inventory");
            }} className="bg-green-600 hover:bg-green-700">
              OK
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Gate Pass Type Selection Dialog */}
      <Dialog open={showGatePassTypeDialog} onOpenChange={handleCloseGatePassTypeDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-primary">
              <CheckCircle className="w-6 h-6 mr-2" />
              Transfer Created Successfully!
            </DialogTitle>
          </DialogHeader>
          <div className="py-6">
            <p className="text-sm text-muted-foreground mb-6">
              Your transfer has been created successfully. Please select the type of gate pass you want to create for this transfer.
            </p>
            
            <div className="space-y-3">
              <Button 
                onClick={() => handleGatePassTypeSelection('internal')}
                className="w-full h-14 text-lg bg-blue-600 hover:bg-blue-700 flex items-center justify-center gap-3"
                size="lg"
              >
                <Package className="w-5 h-5" />
                Internal Gate Pass
              </Button>
              
              <Button 
                onClick={() => handleGatePassTypeSelection('external')}
                className="w-full h-14 text-lg bg-green-600 hover:bg-green-700 flex items-center justify-center gap-3"
                size="lg"
              >
                <Package className="w-5 h-5" />
                External Gate Pass
              </Button>
            </div>
          </div>
          <div className="flex justify-center pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={handleCloseGatePassTypeDialog}
              className="w-full"
            >
              Skip & Go Back to Transfer Inventory
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Error Dialog */}
      <Dialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-red-600">
              <XCircle className="w-6 h-6 mr-2" />
              Transfer Failed
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">{transferMessage}</p>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setShowErrorDialog(false)} variant="destructive">
              OK
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NewTransfer;
