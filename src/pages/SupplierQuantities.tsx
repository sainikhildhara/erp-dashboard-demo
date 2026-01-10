import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  ArrowLeft, 
  Save, 
  Trash2, 
  Package, 
  Hash, 
  Percent,
  Calculator,
  Search,
  Plus,
  Loader2
} from "lucide-react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useRef, useCallback } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { ProductsService, Product } from "@/lib/products";
import { cn } from "@/lib/utils";
import { getApiUrl, API_CONFIG, apiFetch } from "@/config/api";
import { toast } from "sonner";

// Product Autocomplete Component
const ProductAutocomplete: React.FC<{
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onProductSelect: (product: Product) => void;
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
  const [options, setOptions] = useState<Product[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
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
          const response = await ProductsService.getProducts(newValue);
          if (response.status === 0 && response.data) {
            setOptions(response.data);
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
  const handleProductSelect = (product: Product) => {
    onChange(product.PartNumber);
    onProductSelect(product);
    setIsOpen(false);
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev < options.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && options[highlightedIndex]) {
          handleProductSelect(options[highlightedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setHighlightedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  // Handle input blur
  const handleInputBlur = () => {
    setTimeout(() => {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }, 150);
  };

  // Handle input focus
  const handleInputFocus = () => {
    if (value.length >= 2 && options.length > 0) {
      setIsOpen(true);
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className={cn("relative", className)}>
      <Label htmlFor={id} className="text-sm font-medium">{label}</Label>
      <div className="relative">
        <Input
          ref={inputRef}
          id={id}
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onKeyDown={handleKeyDown}
          className="mt-2 pr-10"
        />
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 mt-1">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : (
            <Search className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </div>
      
      {/* Dropdown */}
      {isOpen && (
        <div 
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
          {options.map((product, index) => (
            <div
              key={product.ProductId}
              onClick={() => handleProductSelect(product)}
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
                  {product.ProductName}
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
                  Part No: {product.PartNumber}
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
                  {product.Barcode ? `Barcode: ${product.Barcode}` : 'Barcode: N/A'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Supplier Product interface for table rows
interface SupplierProduct {
  id: number;
  productId: number;
  productName: string;
  partNumber: string;
  barcode?: string;
  quantity: number;
  costOfPurchase: number;
  purchaseGST: number;
  hsnCode: string;
  compVal: string;
  compUnit: string;
  binLoc: string;
  division: string;
  totalCost: number;
  hasSerial: boolean;
  serialNumber?: string; // For products with serial numbers
}

const SupplierQuantities = () => {
  const { supplierId, invoiceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchValue, setSearchValue] = useState("");
  const [supplierProducts, setSupplierProducts] = useState<SupplierProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newProduct, setNewProduct] = useState({
    partNumber: "",
    productName: ""
  });
  
  // Ref to store newly created product from Create Product page
  const pendingNewProductRef = useRef<Product | null>(null);
  
  // Dialog state for serial number entry
  const [showSerialDialog, setShowSerialDialog] = useState(false);
  const [serialEntries, setSerialEntries] = useState<Array<{
    serialNumber: string;
    quantity: number;
    unitCost: number;
  }>>([{ serialNumber: "", quantity: 1, unitCost: 0 }]);
  const [quantityOptions, setQuantityOptions] = useState({
    overwriteExisting: true,
    averageWithPrevious: false
  });

  // Invoice data state
  const [invoiceData, setInvoiceData] = useState<{
    id: string | undefined;
    number: string;
    date: string;
  }>({
    id: invoiceId,
    number: "",
    date: ""
  });

  // Fetch invoice details
  const fetchInvoiceDetails = useCallback(async () => {
    if (!supplierId || !invoiceId) return;

    try {
      const response = await apiFetch(
        getApiUrl(`${API_CONFIG.ENDPOINTS.GET_SUPPLIER_INVOICES}?supplierId=${supplierId}`)
      );
      
      const data = await response.json();
      
      if (data.status === 0 && Array.isArray(data.data)) {
        // Find the specific invoice by ID
        const invoice = data.data.find((inv: any) => inv.ID === parseInt(invoiceId));
        if (invoice) {
          setInvoiceData({
            id: invoiceId,
            number: invoice.InvRefNo,
            date: invoice.InvDateGen || ""
          });
        }
      }
    } catch (error) {
      console.error('Error fetching invoice details:', error);
    }
  }, [supplierId, invoiceId]);

  // Helper function to add a new product to the table
  const addNewProductToTable = useCallback((product: Product) => {
    if (product.HasSerialNumber) {
      // For products with serial numbers, open dialog
      setSelectedProduct(product);
      setSerialEntries([{ serialNumber: "", quantity: 1, unitCost: product.CostOfPurchase }]);
      setShowSerialDialog(true);
    } else {
      // For non-serial products, add directly to table
      setSupplierProducts(prev => {
        const existingProduct = prev.find(
          p => p.productId === product.ProductId && !p.hasSerial
        );
        
        if (existingProduct) {
          toast.error("This product is already added to the table.");
          return prev;
        }

        const defaultQuantity = 1;
        const newId = prev.length > 0 ? Math.max(...prev.map(p => p.id)) + 1 : 1;
        const totalCost = (product.CostOfPurchase * defaultQuantity) + 
                         (product.CostOfPurchase * defaultQuantity * product.PurchaseGST / 100);
        
        const productToAdd: SupplierProduct = {
          id: newId,
          productId: product.ProductId,
          productName: product.ProductName,
          partNumber: product.PartNumber,
          barcode: product.Barcode,
          quantity: defaultQuantity,
          costOfPurchase: product.CostOfPurchase,
          purchaseGST: product.PurchaseGST,
          hsnCode: product.HSNCode,
          compVal: product.ComponentValue,
          compUnit: product.ComponentUnits,
          binLoc: product.BinLocation,
          division: product.Division,
          totalCost: totalCost,
          hasSerial: false
        };

        console.log('Adding product to table:', productToAdd);
        toast.success(`Added ${product.ProductName} to the table`);
        return [...prev, productToAdd];
      });
    }
  }, []);

  // Fetch existing supplier quantities by invoice
  const fetchSupplierQuantities = async () => {
    if (!invoiceId) return;

    setIsLoadingProducts(true);
    try {
      const url = getApiUrl(`${API_CONFIG.ENDPOINTS.GET_SUPPLIER_QUANTITIES_BY_INVOICE}?supplierInvoiceId=${invoiceId}`);
      const response = await apiFetch(url, {
        method: 'GET'
      });

      if (!response.ok) {
        console.error('Error fetching supplier quantities:', response.status);
        setIsLoadingProducts(false);
        return;
      }

      const data = await response.json();
      
      // Extract invoice information from the response
      if (data.Quantities) {
        if (data.Quantities.InvoiceNumber) {
          setInvoiceData({
            id: invoiceId,
            number: data.Quantities.InvoiceNumber,
            date: data.Quantities.InvoiceDate || ""
          });
        }
      }
      
      if (data.Quantities && data.Quantities.QuantityDetails && data.Quantities.QuantityDetails.length > 0) {
        let productIdCounter = 1;
        const products: SupplierProduct[] = [];
        const partNumbers = new Set<string>();

        // First pass: collect all PartNumbers (ignore the ID field - it's not the product ID)
        data.Quantities.QuantityDetails.forEach((detail: any) => {
          if (detail.PartNumber) {
            partNumbers.add(detail.PartNumber);
          }
        });

        // Fetch all products to get actual ProductIds by PartNumber
        let productMap = new Map<string, Product>();
        try {
          console.log('Fetching products to get ProductIds for PartNumbers:', Array.from(partNumbers));
          const productsResponse = await ProductsService.getProducts();
          if (productsResponse.status === 0 && productsResponse.data) {
            // Create a map of PartNumber to Product (to get the actual ProductId)
            productsResponse.data.forEach((product: Product) => {
              if (product.PartNumber) {
                productMap.set(product.PartNumber, product);
              }
            });
          }
        } catch (error) {
          console.error('Error fetching products for ProductId lookup:', error);
        }

        // Second pass: create supplier products using actual ProductId from product lookup
        data.Quantities.QuantityDetails.forEach((detail: any) => {
          // Look up the actual ProductId by PartNumber (ignore detail.ID)
          const product = productMap.get(detail.PartNumber);
          const actualProductId = product ? product.ProductId : 0; // Use 0 if product not found
          
          if (!actualProductId) {
            console.warn(`Could not find ProductId for PartNumber: ${detail.PartNumber}. Skipping this product.`);
            return; // Skip products we can't find
          }

          if (detail.HasSerial && detail.SerialDetails && detail.SerialDetails.length > 0) {
            // For products with serial numbers, create a row for each serial number
            detail.SerialDetails.forEach((serial: any) => {
              products.push({
                id: productIdCounter++,
                productId: actualProductId, // Use the actual ProductId from product lookup
                productName: product?.ProductName || detail.ProductName || '',
                partNumber: detail.PartNumber,
                quantity: serial.Quantity || 1,
                costOfPurchase: serial.Rate || detail.CostOfPurchase,
                purchaseGST: detail.PurchaseGST,
                hsnCode: detail.HSNCode,
                compVal: detail.CompVal,
                compUnit: detail.CompUnit,
                binLoc: detail.BinLoc,
                division: detail.Division,
                totalCost: (serial.Rate || detail.CostOfPurchase) * (serial.Quantity || 1) * (1 + detail.PurchaseGST / 100),
                hasSerial: true,
                serialNumber: serial.SerialNumber
              });
            });
          } else {
            // For products without serial numbers
            products.push({
              id: productIdCounter++,
              productId: actualProductId, // Use the actual ProductId from product lookup
              productName: product?.ProductName || detail.ProductName || '',
              partNumber: detail.PartNumber,
              quantity: detail.Quantity,
              costOfPurchase: detail.CostOfPurchase,
              purchaseGST: detail.PurchaseGST,
              hsnCode: detail.HSNCode,
              compVal: detail.CompVal,
              compUnit: detail.CompUnit,
              binLoc: detail.BinLoc,
              division: detail.Division,
              totalCost: detail.TotalCost,
              hasSerial: false
            });
          }
        });

        setSupplierProducts(products);
        
        // Set quantity options if they exist in the response
        if (data.Quantities.QuantityDetails[0]) {
          const firstDetail = data.Quantities.QuantityDetails[0];
          if (firstDetail.Overwrite_Existing !== undefined || firstDetail.Average_with_Previous !== undefined) {
            const overwrite = firstDetail.Overwrite_Existing || false;
            const average = firstDetail.Average_with_Previous || false;
            
            // Ensure at least one option is always checked
            if (!overwrite && !average) {
              // If both are false, default to overwriteExisting
              setQuantityOptions({
                overwriteExisting: true,
                averageWithPrevious: false
              });
            } else {
              setQuantityOptions({
                overwriteExisting: overwrite,
                averageWithPrevious: average
              });
            }
          }
        }
      } else {
        // No products found
        setSupplierProducts([]);
      }
      
      // After fetching is complete, check if we have a pending new product to add
      if (pendingNewProductRef.current) {
        const newProduct = pendingNewProductRef.current;
        pendingNewProductRef.current = null; // Clear the ref
        
        // Add the new product to the table using the helper function
        setTimeout(() => {
          addNewProductToTable(newProduct);
        }, 100);
      }
    } catch (error) {
      console.error('Error fetching supplier quantities:', error);
      toast.error('Failed to load supplier quantities');
    } finally {
      setIsLoadingProducts(false);
    }
  };

  // Handle adding serial numbers from dialog to table
  const handleAddSerialsToTable = () => {
    if (!selectedProduct) return;

    // Filter out empty serial entries
    const validEntries = serialEntries.filter(entry => entry.serialNumber.trim() !== "");
    
    if (validEntries.length === 0) {
      toast.error("Please add at least one serial number");
      return;
    }

    // Check for duplicates within the new entries
    const newSerialNumbers = validEntries.map(entry => entry.serialNumber.trim().toLowerCase());
    const duplicatesInNew = newSerialNumbers.filter((serial, index) => 
      newSerialNumbers.indexOf(serial) !== index
    );
    
    if (duplicatesInNew.length > 0) {
      const uniqueDuplicates = [...new Set(duplicatesInNew)];
      toast.error(`Duplicate serial numbers found in your entries: ${uniqueDuplicates.join(', ')}`);
      return;
    }

    // Check for duplicates against existing serial numbers in the table
    const existingSerialNumbers = supplierProducts
      .filter(p => p.hasSerial && p.serialNumber)
      .map(p => p.serialNumber!.toLowerCase());
    
    const duplicatesInTable = validEntries.filter(entry => 
      existingSerialNumbers.includes(entry.serialNumber.trim().toLowerCase())
    );
    
    if (duplicatesInTable.length > 0) {
      const duplicateSerials = duplicatesInTable.map(e => e.serialNumber.trim());
      toast.error(`The following serial number(s) already exist in the table: ${duplicateSerials.join(', ')}`);
      return;
    }

    // Create table rows for each serial entry
    const baseId = supplierProducts.length > 0 ? Math.max(...supplierProducts.map(p => p.id)) : 0;
    
    const newRows: SupplierProduct[] = validEntries.map((entry, index) => {
      const unitCost = entry.unitCost > 0 ? entry.unitCost : selectedProduct.CostOfPurchase;
      // Serial numbers always have quantity of 1
      const quantity = 1;
      const totalCost = (unitCost * quantity) + (unitCost * quantity * selectedProduct.PurchaseGST / 100);
      
      return {
        id: baseId + index + 1,
        productId: selectedProduct.ProductId,
        productName: selectedProduct.ProductName,
        partNumber: selectedProduct.PartNumber,
        barcode: selectedProduct.Barcode,
        quantity: quantity,
        costOfPurchase: unitCost,
        purchaseGST: selectedProduct.PurchaseGST,
        hsnCode: selectedProduct.HSNCode,
        compVal: selectedProduct.ComponentValue,
        compUnit: selectedProduct.ComponentUnits,
        binLoc: selectedProduct.BinLocation,
        division: selectedProduct.Division,
        totalCost: totalCost,
        hasSerial: true,
        serialNumber: entry.serialNumber.trim()
      };
    });

    setSupplierProducts(prev => [...prev, ...newRows]);
    toast.success(`Added ${validEntries.length} serial number(s) to the table`);
    
    // Reset dialog state
    setShowSerialDialog(false);
    setSerialEntries([{ serialNumber: "", quantity: 1, unitCost: 0 }]);
    setSelectedProduct(null);
    setSearchValue("");
  };

  // Add a new serial entry row in dialog
  const addSerialEntry = () => {
    setSerialEntries(prev => [...prev, { serialNumber: "", quantity: 1, unitCost: selectedProduct?.CostOfPurchase || 0 }]);
  };

  // Remove a serial entry row
  const removeSerialEntry = (index: number) => {
    if (serialEntries.length > 1) {
      setSerialEntries(prev => prev.filter((_, i) => i !== index));
    }
  };

  // Update serial entry field
  const updateSerialEntry = (index: number, field: 'serialNumber' | 'quantity' | 'unitCost', value: string | number) => {
    // Prevent quantity changes - serial numbers must always have quantity of 1
    if (field === 'quantity') {
      return;
    }
    setSerialEntries(prev => prev.map((entry, i) => 
      i === index ? { ...entry, [field]: value } : entry
    ));
  };

  // Add product to table directly (for non-serial products)
  const addProductToTableDirectly = (product: Product) => {
    // Check if product already exists in table (non-serial products)
    const existingProduct = supplierProducts.find(
      p => p.productId === product.ProductId && !p.hasSerial
    );
    
    if (existingProduct) {
      toast.error("This product is already added to the table. Please update the quantity directly in the table.");
      // Reset form
      setSelectedProduct(null);
      setSearchValue("");
      return;
    }

    const defaultQuantity = 1;
    const newId = supplierProducts.length > 0 ? Math.max(...supplierProducts.map(p => p.id)) + 1 : 1;
    const totalCost = (product.CostOfPurchase * defaultQuantity) + 
                     (product.CostOfPurchase * defaultQuantity * product.PurchaseGST / 100);
    
    const productToAdd: SupplierProduct = {
      id: newId,
      productId: product.ProductId,
      productName: product.ProductName,
      partNumber: product.PartNumber,
      barcode: product.Barcode,
      quantity: defaultQuantity,
      costOfPurchase: product.CostOfPurchase,
      purchaseGST: product.PurchaseGST,
      hsnCode: product.HSNCode,
      compVal: product.ComponentValue,
      compUnit: product.ComponentUnits,
      binLoc: product.BinLocation,
      division: product.Division,
      totalCost: totalCost,
      hasSerial: false
    };

    setSupplierProducts(prev => [...prev, productToAdd]);
    toast.success(`Added ${product.ProductName} to the table`);

    // Reset form
    setSelectedProduct(null);
    setNewProduct({
      partNumber: "",
      productName: ""
    });
    setSearchValue("");
  };


  // Handle navigation to Create Product page
  const handleCreateProduct = () => {
    navigate('/create-product', { 
      state: { 
        returnTo: 'supplier-quantities',
        supplierId,
        invoiceId 
      } 
    });
  };

  // Fetch supplier quantities and invoice details when component mounts
  useEffect(() => {
    fetchInvoiceDetails();
    fetchSupplierQuantities();
  }, [fetchInvoiceDetails, invoiceId]); // Re-fetch if invoiceId changes

  // Handle newly created product from Create Product page
  useEffect(() => {
    const newProduct = location.state?.newProduct as Product | undefined;
    if (newProduct) {
      console.log('New product received from Create Product page:', newProduct);
      
      // Store the new product in a ref
      pendingNewProductRef.current = newProduct;
      
      // If fetchSupplierQuantities is not currently loading, add the product immediately
      // Otherwise, it will be added when fetchSupplierQuantities completes
      if (!isLoadingProducts) {
        // Add the product after a small delay to ensure state is ready
        setTimeout(() => {
          if (pendingNewProductRef.current) {
            addNewProductToTable(pendingNewProductRef.current);
            pendingNewProductRef.current = null;
          }
        }, 100);
      }
      // If fetchSupplierQuantities is loading, it will check the ref and add the product when it completes
      
      // Clear the state to prevent re-adding on re-render
      setTimeout(() => {
        window.history.replaceState({}, document.title);
      }, 100);
    }
  }, [location.state, isLoadingProducts, addNewProductToTable]);

  const handleSelectProduct = (productId: number) => {
    setSelectedProducts(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSelectAll = () => {
    if (selectedProducts.length === supplierProducts.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(supplierProducts.map(p => p.id));
    }
  };

  const deleteSelectedProducts = () => {
    setSupplierProducts(prev => prev.filter(p => !selectedProducts.includes(p.id)));
    setSelectedProducts([]);
  };

  // Handle field updates in the table
  const handleQuantityChange = (productId: number, value: string) => {
    const numValue = parseFloat(value) || 0;
    setSupplierProducts(prev => prev.map(p => {
      if (p.id === productId) {
        // Prevent quantity changes for serial number products - they must always be 1
        if (p.hasSerial) {
          return p;
        }
        const totalCost = (p.costOfPurchase * numValue) + (p.costOfPurchase * numValue * p.purchaseGST / 100);
        return { ...p, quantity: numValue, totalCost };
      }
      return p;
    }));
  };

  const handleCostOfPurchaseChange = (productId: number, value: string) => {
    const numValue = parseFloat(value) || 0;
    setSupplierProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const totalCost = (numValue * p.quantity) + (numValue * p.quantity * p.purchaseGST / 100);
        return { ...p, costOfPurchase: numValue, totalCost };
      }
      return p;
    }));
  };

  const handlePurchaseGSTChange = (productId: number, value: string) => {
    const numValue = parseFloat(value) || 0;
    setSupplierProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const totalCost = (p.costOfPurchase * p.quantity) + (p.costOfPurchase * p.quantity * numValue / 100);
        return { ...p, purchaseGST: numValue, totalCost };
      }
      return p;
    }));
  };

  const handleQuantityOptionChange = (option: string, checked: boolean) => {
    // Ensure only one option can be selected at a time
    // At least one option must always be checked
    if (checked) {
      // If checking one option, uncheck the other
      if (option === 'overwriteExisting') {
        setQuantityOptions({
          overwriteExisting: true,
          averageWithPrevious: false
        });
      } else if (option === 'averageWithPrevious') {
        setQuantityOptions({
          overwriteExisting: false,
          averageWithPrevious: true
        });
      }
    } else {
      // If trying to uncheck, automatically check the other option instead
      // This ensures at least one option is always selected
      if (option === 'overwriteExisting') {
        setQuantityOptions({
          overwriteExisting: false,
          averageWithPrevious: true
        });
      } else if (option === 'averageWithPrevious') {
        setQuantityOptions({
          overwriteExisting: true,
          averageWithPrevious: false
        });
      }
    }
  };

  const handleSave = async () => {
    // Prevent multiple simultaneous saves - CRITICAL to prevent duplicates
    if (isSaving) {
      console.warn('Save already in progress, ignoring duplicate save request');
      return;
    }

    setIsSaving(true);
    try {
      // Validate all products have valid productId before proceeding
      const invalidProducts = supplierProducts.filter(p => !p.productId || p.productId <= 0);
      if (invalidProducts.length > 0) {
        toast.error('Some products have invalid Product IDs. Please remove and re-add them.');
        setIsSaving(false);
        return;
      }

      // Additional validation: Ensure all products have valid ProductCodes
      const productsWithInvalidCodes = supplierProducts.filter(p => {
        const code = String(p.productId).trim();
        return !code || code === '0' || isNaN(Number(code));
      });
      
      if (productsWithInvalidCodes.length > 0) {
        toast.error('Some products have invalid Product Codes. Please remove and re-add them.');
        setIsSaving(false);
        return;
      }

      // Group products by their ID (for non-serial products) or keep separate (for serial products)
      const quantityDetailsMap = new Map<number, any>();

      supplierProducts.forEach(product => {
        // Ensure productId is valid and ProductCode is a clean string (must match Postman format exactly)
        // ProductCode must be a string representation of the numeric ProductId
        const productIdNum = Number(product.productId);
        if (isNaN(productIdNum) || productIdNum <= 0) {
          console.error('Invalid productId for product:', product);
          return; // Skip invalid products
        }
        
        // Convert to string - this MUST match the format in Postman (e.g., "17433")
        const productCode = String(productIdNum);
        
        if (!productCode || productCode === '0') {
          console.error('Invalid productCode for product:', product);
          return; // Skip invalid products
        }

        if (product.hasSerial) {
          // For serial products, create separate entries
          if (!quantityDetailsMap.has(product.productId)) {
            quantityDetailsMap.set(product.productId, {
              ProductCode: productCode, // String format matching Postman
              PartNumber: product.partNumber || '',
              Quantity: 0,
              CostOfPurchase: Number(product.costOfPurchase) || 0,
              PurchaseGST: Number(product.purchaseGST) || 0,
              HSNCode: product.hsnCode || '',
              CompVal: product.compVal || '',
              CompUnit: product.compUnit || '',
              BinLoc: product.binLoc || '',
              Division: product.division || '',
              TotalCost: 0,
              HasSerial: true,
              SerialDetails: [],
              Overwrite_Existing: quantityOptions.overwriteExisting,
              Average_with_Previous: quantityOptions.averageWithPrevious
            });
          }

          const details = quantityDetailsMap.get(product.productId);
          details.Quantity += product.quantity;
          details.TotalCost += product.totalCost;
          details.SerialDetails.push({
            SerialNumber: product.serialNumber || '',
            Quantity: product.quantity,
            Rate: product.costOfPurchase
          });
        } else {
          // For non-serial products, aggregate by productId
          if (quantityDetailsMap.has(product.productId)) {
            const existing = quantityDetailsMap.get(product.productId);
            existing.Quantity += product.quantity;
            existing.TotalCost += product.totalCost;
          } else {
            quantityDetailsMap.set(product.productId, {
              ProductCode: productCode, // String format matching Postman
              PartNumber: product.partNumber || '',
              Quantity: Number(product.quantity) || 0,
              CostOfPurchase: Number(product.costOfPurchase) || 0,
              PurchaseGST: Number(product.purchaseGST) || 0,
              HSNCode: product.hsnCode || '',
              CompVal: product.compVal || '',
              CompUnit: product.compUnit || '',
              BinLoc: product.binLoc || '',
              Division: product.division || '',
              TotalCost: Number(product.totalCost) || 0,
              HasSerial: false,
              SerialDetails: [],
              Overwrite_Existing: quantityOptions.overwriteExisting,
              Average_with_Previous: quantityOptions.averageWithPrevious
            });
          }
        }
      });

      const quantityDetails = Array.from(quantityDetailsMap.values());

      // Log each product's ProductCode for debugging (if any products exist)
      if (quantityDetails.length > 0) {
        console.log('Products being saved with ProductCodes:');
        quantityDetails.forEach((detail, index) => {
          console.log(`Product ${index + 1}: ProductCode="${detail.ProductCode}", PartNumber="${detail.PartNumber}", ProductId from table=${supplierProducts.find(p => String(p.productId) === detail.ProductCode)?.productId}`);
        });
      } else {
        console.log('Saving with empty QuantityDetails array');
      }

      const requestBody = {
        Quantities: {
          SupplierInvoiceId: parseInt(invoiceId || '0'),
          SupplierID: parseInt(supplierId || '0'),
          Company: 1,
          QuantityDetails: quantityDetails
        }
      };

      // Log the exact request body that will be sent
      console.log('Saving supplier quantities - Full request body:', JSON.stringify(requestBody, null, 2));

      const response = await apiFetch(
        getApiUrl(API_CONFIG.ENDPOINTS.SUPPLIER_QUANTITIES),
        {
          method: 'POST',
          body: JSON.stringify(requestBody)
        }
      );

      const data = await response.json();

      if (data.status === 0) {
        toast.success(data.message || 'Supplier quantities processed successfully');
        // Navigate back to invoices page after successful save
        setTimeout(() => {
          navigate(`/supplier-invoices/${supplierId}`);
        }, 1500);
      } else {
        toast.error(data.message || 'Failed to save supplier quantities');
        setIsSaving(false);
      }
    } catch (error) {
      console.error('Error saving supplier quantities:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save supplier quantities');
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary to-primary/90 shadow-xl">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-primary-foreground hover:bg-primary-foreground/10 backdrop-blur-sm"
                onClick={() => navigate(-1)}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                  Supplier Quantities
                </h1>
                <p className="text-primary-foreground/80 text-sm">
                  {invoiceData.number ? `Invoice: ${invoiceData.number}` : 'Loading invoice...'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8 max-w-full">
          {/* Product Search and Add Section */}
          <Card className="mb-8 shadow-lg border-0 bg-white/50">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center text-lg">
                <Plus className="w-5 h-5 mr-2" />
                Add Product
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="max-w-4xl">
                <div className="flex flex-col sm:flex-row gap-4 items-end">
                  <div className="flex-1">
                    <ProductAutocomplete
                      id="productSearch"
                      label="Search Product"
                      placeholder="Search by name or part number..."
                      value={searchValue}
                      onChange={(value) => setSearchValue(value)}
                      onProductSelect={(product) => {
                        setSelectedProduct(product);
                        setNewProduct(prev => ({ 
                          ...prev, 
                          partNumber: product.PartNumber, 
                          productName: product.ProductName 
                        }));
                        
                        // If product has serial numbers, open dialog for serial entry
                        if (product.HasSerialNumber) {
                          // Initialize serial entries with product's unit cost
                          setSerialEntries([{ serialNumber: "", quantity: 1, unitCost: product.CostOfPurchase }]);
                          setShowSerialDialog(true);
                        } else {
                          // For non-serial products, add directly to table
                          addProductToTableDirectly(product);
                        }
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCreateProduct}
                    className="flex items-center gap-2 whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Create New Product
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Selection Controls for Mobile */}
          {isMobile && (
            <Card className="mb-6 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      checked={selectedProducts.length === supplierProducts.length && supplierProducts.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                    <label className="text-sm font-medium text-foreground">Select All</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      checked={selectedProducts.length > 0 && selectedProducts.length < supplierProducts.length}
                      onCheckedChange={() => setSelectedProducts([])}
                    />
                    <label className="text-sm font-medium text-foreground">Select</label>
                  </div>
                  {selectedProducts.length > 0 && (
                    <Badge variant="secondary" className="text-sm">
                      {selectedProducts.length} selected
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Products Display */}
          {isMobile ? (
            // Mobile Card Layout
            <div className="space-y-4 mb-8">
              {isLoadingProducts ? (
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                  <CardContent className="p-8 text-center">
                    <Loader2 className="w-16 h-16 mx-auto text-primary mb-4 animate-spin" />
                    <p className="text-lg font-medium text-gray-600">Loading products...</p>
                  </CardContent>
                </Card>
              ) : supplierProducts.length === 0 ? (
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                  <CardContent className="p-8 text-center">
                    <Package className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                    <p className="text-lg font-medium text-gray-600">No products added yet</p>
                    <p className="text-sm text-gray-500 mt-2">Search and add products using the form above</p>
                  </CardContent>
                </Card>
              ) : (
                supplierProducts.map((product) => (
                  <Card 
                    key={product.id} 
                    className={`shadow-lg border-0 transition-all duration-300 hover:shadow-xl ${
                      selectedProducts.includes(product.id) 
                        ? 'ring-2 ring-primary bg-primary/5' 
                        : 'bg-white/50 backdrop-blur-sm'
                    }`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <Checkbox 
                            checked={selectedProducts.includes(product.id)}
                            onCheckedChange={() => handleSelectProduct(product.id)}
                          />
                          <div>
                            <h3 className="text-lg font-semibold text-foreground">{product.productName}</h3>
                            <p className="text-sm text-hint">{product.partNumber}</p>
                            {product.serialNumber && (
                              <Badge variant="secondary" className="mt-1 text-xs">
                                SN: {product.serialNumber}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {product.hsnCode}
                        </Badge>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <Label className="text-hint text-xs">Quantity</Label>
                            <Input
                              type="number"
                              value={product.hasSerial ? 1 : product.quantity}
                              onChange={(e) => handleQuantityChange(product.id, e.target.value)}
                              className={`h-8 font-semibold mt-1 ${product.hasSerial ? 'bg-gray-100 cursor-not-allowed text-gray-600' : 'text-green-600'}`}
                              min="0"
                              step="1"
                              disabled={product.hasSerial}
                            />
                          </div>
                          <div>
                            <Label className="text-hint text-xs">Unit Cost</Label>
                            <Input
                              type="number"
                              value={product.costOfPurchase}
                              onChange={(e) => handleCostOfPurchaseChange(product.id, e.target.value)}
                              className="h-8 text-blue-600 font-semibold mt-1"
                              min="0"
                              step="0.01"
                            />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <Label className="text-hint text-xs">GST%</Label>
                            <Input
                              type="number"
                              value={product.purchaseGST}
                              onChange={(e) => handlePurchaseGSTChange(product.id, e.target.value)}
                              className="h-8 text-purple-600 mt-1"
                              min="0"
                              max="100"
                              step="0.1"
                            />
                          </div>
                          <div>
                            <p className="text-hint">Total Cost</p>
                            <p className="font-semibold text-green-600">₹{product.totalCost.toFixed(2)}</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-hint">Comp Val</p>
                            <p className="font-medium">{product.compVal}</p>
                          </div>
                          <div>
                            <p className="text-hint">Comp Unit</p>
                            <p className="font-medium">{product.compUnit}</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-hint">Bin Location</p>
                            <p className="font-medium">{product.binLoc}</p>
                          </div>
                          <div>
                            <p className="text-hint">Division</p>
                            <p className="font-medium">{product.division}</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-4 text-sm">
                          <div>
                            <p className="text-hint">Has Serial</p>
                            <Badge variant={product.hasSerial ? "default" : "secondary"} className="text-xs">
                              {product.hasSerial ? "Yes" : "No"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          ) : (
            // Desktop Table Layout
            <Card className="mb-8 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="w-5 h-5 mr-2 text-primary" />
                  Products for Quantity Management
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {isLoadingProducts ? (
                  <div className="p-12 text-center">
                    <Loader2 className="w-20 h-20 mx-auto text-primary mb-4 animate-spin" />
                    <p className="text-lg font-medium text-gray-600">Loading products...</p>
                  </div>
                ) : supplierProducts.length === 0 ? (
                  <div className="p-12 text-center">
                    <Package className="w-20 h-20 mx-auto text-gray-400 mb-4" />
                    <p className="text-lg font-medium text-gray-600">No products added yet</p>
                    <p className="text-sm text-gray-500 mt-2">Search and add products using the form above</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-secondary/30">
                          <TableHead className="w-12">
                            <Checkbox 
                              checked={selectedProducts.length === supplierProducts.length && supplierProducts.length > 0}
                              onCheckedChange={handleSelectAll}
                            />
                          </TableHead>
                          <TableHead className="min-w-[200px]">Product Name</TableHead>
                          <TableHead className="min-w-[120px]">Part Number</TableHead>
                          <TableHead className="min-w-[120px]">Barcode</TableHead>
                          <TableHead className="min-w-[80px]">Quantity</TableHead>
                          <TableHead className="min-w-[120px]">Unit Cost</TableHead>
                          <TableHead className="min-w-[100px]">GST%</TableHead>
                          <TableHead className="min-w-[100px]">HSN Code</TableHead>
                          <TableHead className="min-w-[100px]">Comp Val</TableHead>
                          <TableHead className="min-w-[100px]">Comp Unit</TableHead>
                          <TableHead className="min-w-[100px]">Bin Loc</TableHead>
                          <TableHead className="min-w-[100px]">Division</TableHead>
                          <TableHead className="min-w-[120px]">Total Cost</TableHead>
                          <TableHead className="min-w-[100px]">Has Serial</TableHead>
                          <TableHead className="min-w-[150px]">Serial Number</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {supplierProducts.map((product) => (
                          <TableRow 
                            key={product.id}
                            className={`transition-colors duration-200 ${
                              selectedProducts.includes(product.id) 
                                ? "bg-primary/10" 
                                : "hover:bg-secondary/20"
                            }`}
                          >
                            <TableCell>
                              <Checkbox 
                                checked={selectedProducts.includes(product.id)}
                                onCheckedChange={() => handleSelectProduct(product.id)}
                              />
                            </TableCell>
                            <TableCell className="font-medium">{product.productName}</TableCell>
                            <TableCell className="font-mono text-sm">{product.partNumber}</TableCell>
                            <TableCell className="font-mono text-sm">{product.barcode || 'N/A'}</TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                value={product.hasSerial ? 1 : product.quantity}
                                onChange={(e) => handleQuantityChange(product.id, e.target.value)}
                                className={`w-20 h-8 font-semibold ${product.hasSerial ? 'bg-gray-100 cursor-not-allowed text-gray-600' : 'text-green-600'}`}
                                min="0"
                                step="1"
                                disabled={product.hasSerial}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                value={product.costOfPurchase}
                                onChange={(e) => handleCostOfPurchaseChange(product.id, e.target.value)}
                                className="w-24 h-8 text-blue-600 font-semibold"
                                min="0"
                                step="0.01"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                value={product.purchaseGST}
                                onChange={(e) => handlePurchaseGSTChange(product.id, e.target.value)}
                                className="w-20 h-8 text-purple-600"
                                min="0"
                                max="100"
                                step="0.1"
                              />
                            </TableCell>
                            <TableCell className="font-mono text-sm">{product.hsnCode}</TableCell>
                            <TableCell>{product.compVal}</TableCell>
                            <TableCell>{product.compUnit}</TableCell>
                            <TableCell>{product.binLoc}</TableCell>
                            <TableCell>{product.division}</TableCell>
                            <TableCell className="text-green-600 font-semibold">₹{product.totalCost.toFixed(2)}</TableCell>
                            <TableCell>
                              <Badge variant={product.hasSerial ? "default" : "secondary"} className="text-xs">
                                {product.hasSerial ? "Yes" : "No"}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-sm">
                              {product.serialNumber ? (
                                <Badge variant="outline" className="font-mono">
                                  {product.serialNumber}
                                </Badge>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Summary Totals */}
          <Card className="mb-8 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="w-5 h-5 mr-2 text-primary" />
                Summary Totals
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                  <Label className="text-sm font-medium text-blue-700 mb-2 block">Total Quantity</Label>
                  <p className="text-2xl font-bold text-blue-900">
                    {supplierProducts.reduce((sum, product) => sum + product.quantity, 0)}
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                  <Label className="text-sm font-medium text-green-700 mb-2 block">Total Unit Cost</Label>
                  <p className="text-2xl font-bold text-green-900">
                    ₹{supplierProducts.reduce((sum, product) => sum + (product.costOfPurchase * product.quantity), 0).toFixed(2)}
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                  <Label className="text-sm font-medium text-purple-700 mb-2 block">Total GST Amount</Label>
                  <p className="text-2xl font-bold text-purple-900">
                    ₹{supplierProducts.reduce((sum, product) => {
                      const gstAmount = (product.costOfPurchase * product.quantity * product.purchaseGST) / 100;
                      return sum + gstAmount;
                    }, 0).toFixed(2)}
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-4 rounded-lg border border-emerald-200">
                  <Label className="text-sm font-medium text-emerald-700 mb-2 block">Total Cost of Products</Label>
                  <p className="text-2xl font-bold text-emerald-900">
                    ₹{supplierProducts.reduce((sum, product) => sum + product.totalCost, 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  variant="destructive" 
                  size="lg"
                  onClick={deleteSelectedProducts}
                  disabled={selectedProducts.length === 0}
                  className="flex items-center gap-2 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                >
                  <Trash2 className="w-5 h-5" />
                  Delete ({selectedProducts.length})
                </Button>
                <Button 
                  variant="hero" 
                  size="lg"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center gap-2 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5" />
                      Save
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Serial Number Entry Dialog */}
      <Dialog open={showSerialDialog} onOpenChange={setShowSerialDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Serial Numbers</DialogTitle>
            <DialogDescription>
              Enter serial numbers for <strong>{selectedProduct?.ProductName}</strong> ({selectedProduct?.PartNumber})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-2 font-semibold text-sm bg-gray-100 p-2 rounded">
              <div className="col-span-5">Serial Number</div>
              <div className="col-span-3">Quantity</div>
              <div className="col-span-3">Unit Cost (₹)</div>
              <div className="col-span-1">Action</div>
            </div>

            {/* Serial Entry Rows */}
            {serialEntries.map((entry, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5">
                  <Input
                    type="text"
                    value={entry.serialNumber}
                    onChange={(e) => updateSerialEntry(index, 'serialNumber', e.target.value)}
                    placeholder={`Serial number ${index + 1}`}
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    value={1}
                    disabled
                    className="bg-gray-100 cursor-not-allowed"
                    placeholder="Quantity"
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={entry.unitCost}
                    onChange={(e) => updateSerialEntry(index, 'unitCost', parseFloat(e.target.value) || 0)}
                    placeholder="Unit cost"
                  />
                </div>
                <div className="col-span-1">
                  {serialEntries.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeSerialEntry(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}

            {/* Add More Button */}
            <Button
              type="button"
              variant="outline"
              onClick={addSerialEntry}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Another Serial Number
            </Button>
          </div>

          <DialogFooter className="mt-6">
            <Button
              variant="outline"
              onClick={() => {
                setShowSerialDialog(false);
                setSerialEntries([{ serialNumber: "", quantity: 1, unitCost: 0 }]);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="default"
              onClick={handleAddSerialsToTable}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add to Table
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SupplierQuantities; 