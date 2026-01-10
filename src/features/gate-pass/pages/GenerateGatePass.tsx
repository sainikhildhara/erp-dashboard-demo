import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { ArrowLeft, Plus, Trash2, FileText, Package, Search, Loader2 } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Badge } from "@/shared/components/ui/badge";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { generateGatePassNumber, getNextGatePassNumber } from "@/features/gate-pass/utils/gatePassNumberGenerator";
import { fetchProjects, transformProjectsForDropdown, Project } from "@/features/products/services/projectsService";
import { createExternalGatePass, transformFormDataToApiRequest } from "@/features/gate-pass/services/gatePassService";
import { ProductsService, Product } from "@/features/products/services/products";
import { cn } from "@/shared/lib/utils";
import { getApiUrl } from "@/shared/config/api";

// ProductAutocomplete Component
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
    <div className={cn("relative flex flex-col h-full", className)}>
      <Label htmlFor={id} className="text-sm font-medium mb-2 h-5 flex items-center">{label}</Label>
      <div className="relative flex-1">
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
          className="pr-10 h-10"
        />
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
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

interface Product {
  id: number;
  productName: string;
  partNumber: string;
  barcode?: string;
  hsn: string;
  rate: number;
  quantity: number;
  serialNumber: string;
  discountPercent: number;
  discount: number;
  sgst: number;
  cgst: number;
  igst: number;
  total: number;
}

interface OriginDetails {
  unknownUser: boolean;
  name: string;
  locality: string;
  company: string;
  state: string;
  phone: string;
  gstin: string;
  email: string;
  address: string;
}

interface ShippingDetails {
  sameAsOrigin: boolean;
  name: string;
  locality: string;
  company: string;
  state: string;
  phone: string;
  gstin: string;
  email: string;
  address: string;
}

const states = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi", "Jammu & Kashmir"
];

// Projects will be fetched from API
const representatives = ["John Doe", "Jane Smith", "Mike Johnson", "Sarah Wilson"];
const companies = ["Company A", "Company B", "Company C", "Company D"];

const GenerateGatePass = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const transferData = location.state?.transferData;
  const fromTransfer = location.state?.fromTransfer;

  // Convert transfer products to gate pass products format
  const convertTransferProductsToGatePassProducts = (transferProducts: any[]) => {
    console.log('=== CONVERSION DEBUG ===');
    console.log('Input transferProducts:', transferProducts);
    console.log('Number of products:', transferProducts?.length);
    
    if (!transferProducts || transferProducts.length === 0) {
      console.log('No products found in transfer data');
      return [];
    }
    
    // Log each product to see its structure
    transferProducts.forEach((product, index) => {
      console.log(`Product ${index}:`, {
        Id: product.Id,
        ProductName: product.ProductName,
        PartNumber: product.PartNumber,
        UnitPrice: product.UnitPrice,
        Total: product.Total,
        IndentQty: product.IndentQty,
        Transfered: product.Transfered,
        Transferred: product.Transferred,
        TransferredQty: product.TransferredQty,
        InTransit: product.InTransit,
        Rejected: product.Rejected,
        SerialNumbers: product.SerialNumbers
      });
    });
    
    // Filter products that have been transferred (quantity > 0)
    const filteredProducts = transferProducts.filter(product => {
      // Only consider products that have explicit transferred values
      // Don't fall back to IndentQty unless we're sure it represents transferred quantity
      const hasExplicitTransfer = product.Transfered > 0 || product.Transferred > 0 || product.TransferredQty > 0;
      
      console.log(`Product ${product.ProductName}:`, {
        Transfered: product.Transfered,
        Transferred: product.Transferred,
        TransferredQty: product.TransferredQty,
        IndentQty: product.IndentQty,
        hasExplicitTransfer: hasExplicitTransfer
      });
      
      return hasExplicitTransfer;
    });
    
    console.log('Filtered products (with transferred quantity > 0):', filteredProducts.length);
    
    // Convert filtered products to gate pass format
    const convertedProducts = filteredProducts.map((product, index) => {
      // Use only explicit transferred values, don't fall back to IndentQty
      const transferredQty = product.Transfered || product.Transferred || product.TransferredQty || 1;
      
      // Generate a simple ID for gate pass (not using serial numbers from transfer)
      const gatePassId = product.Id || Date.now() + index;
      
      // Handle serial numbers - check if it's an array, object, or string
      let serialNumberString = '';
      if (product.SerialNumbers) {
        if (Array.isArray(product.SerialNumbers) && product.SerialNumbers.length > 0) {
          // If it's an array
          if (typeof product.SerialNumbers[0] === 'object') {
            // Array of objects - extract the serial number property
            serialNumberString = product.SerialNumbers.map((sn: any) => sn.SerialNumber || sn.serialNumber || sn).join(', ');
          } else {
            // Array of strings
            serialNumberString = product.SerialNumbers.join(', ');
          }
        } else if (typeof product.SerialNumbers === 'object') {
          // Single object
          serialNumberString = product.SerialNumbers.SerialNumber || product.SerialNumbers.serialNumber || '';
        } else {
          // String
          serialNumberString = product.SerialNumbers.toString();
        }
      } else if (product.SerialNumber) {
        // Fallback to SerialNumber field
        serialNumberString = typeof product.SerialNumber === 'string' ? product.SerialNumber : '';
      }
      
      console.log(`Product ${product.ProductName} serial numbers:`, {
        SerialNumbers: product.SerialNumbers,
        SerialNumber: product.SerialNumber,
        Final: serialNumberString
      });
      
      return {
        id: gatePassId,
        productName: product.ProductName || 'Unknown Product',
        partNumber: product.PartNumber || '',
        barcode: product.Barcode || '',
        hsn: product.HSNCode || '', // Get HSN code from product data
        rate: product.UnitPrice || 0,
        quantity: transferredQty,
        serialNumber: serialNumberString,
        discountPercent: 0,
        discount: 0,
        sgst: 0,
        cgst: 0,
        igst: 0,
        total: (product.UnitPrice || 0) * transferredQty
      };
    });
    
    console.log('Converted products:', convertedProducts);
    console.log('=== END CONVERSION DEBUG ===');
    
    return convertedProducts;
  };
  const [billingDetails, setBillingDetails] = useState<OriginDetails>({
    unknownUser: false,
    name: "",
    locality: "",
    company: "",
    state: "",
    phone: "",
    gstin: "",
    email: "",
    address: ""
  });

  const [shippingDetails, setShippingDetails] = useState<ShippingDetails>({
    sameAsOrigin: false,
    name: "",
    locality: "",
    company: "",
    state: "",
    phone: "",
    gstin: "",
    email: "",
    address: ""
  });

  const [invoiceDetails, setInvoiceDetails] = useState({
    partNo: "",
    productName: "",
    carriedBy: "",
    quantity: 1
  });

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [projectDetails, setProjectDetails] = useState({
    fromProject: "",
    toProject: ""
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [gatePassDate, setGatePassDate] = useState(new Date().toISOString().split('T')[0]);
  const [gatePassNumber, setGatePassNumber] = useState("");
  const [notReturnable, setNotReturnable] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  // Function to fetch HSN code from ShowProducts API
  const fetchProductHSNCode = async (partNumber: string): Promise<string> => {
    if (!partNumber || partNumber === '-') return '';
    
    try {
      const token = localStorage.getItem('constelli_access_token');
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "Accept": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const url = getApiUrl(`/api/ShowProducts?PageStart=0&MaxRecords=10000&FilterValue=${encodeURIComponent(partNumber)}`);
      const response = await fetch(url, {
        method: "GET",
        headers,
        mode: "cors",
        credentials: "omit",
      });

      if (response.ok) {
        const productsResponse = await response.json();
        if (productsResponse.status === 0 && Array.isArray(productsResponse.data)) {
          const product = productsResponse.data.find((productItem: any) => productItem.PartNumber === partNumber);
          if (product?.HSNCode && product.HSNCode.trim() !== '') {
            return product.HSNCode;
          }
        }
      }
    } catch (error) {
      console.error('Error fetching product HSN code:', error);
    }
    
    return '';
  };

  // Add product function
  const addProduct = async () => {
    if (selectedProduct && invoiceDetails.quantity > 0) {
      // Check if product already exists in the products list
      const existingProduct = products.find(p => p.partNumber === selectedProduct.PartNumber);
      if (existingProduct) {
        alert("This product is already added to the gate pass.");
        return;
      }

      // Fetch HSN code from ShowProducts API
      const hsnCode = await fetchProductHSNCode(selectedProduct.PartNumber);
      const finalHsnCode = hsnCode || selectedProduct.HSNCode || "";

      const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
      const productToAdd: Product = {
        id: newId,
        productName: selectedProduct.ProductName,
        partNumber: selectedProduct.PartNumber,
        barcode: selectedProduct.Barcode,
        hsn: finalHsnCode,
        rate: selectedProduct.CostOfPurchase || 0,
        quantity: invoiceDetails.quantity,
        serialNumber: "",
        discountPercent: 0,
        discount: 0,
        sgst: 0,
        cgst: 0,
        igst: 0,
        total: (selectedProduct.CostOfPurchase || 0) * invoiceDetails.quantity
      };

      setProducts(prev => [...prev, productToAdd]);
      setSelectedProduct(null);
      setInvoiceDetails({ partNo: "", productName: "", carriedBy: invoiceDetails.carriedBy, quantity: 1 });
    }
  };
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const isMobile = useIsMobile();

  // Handle transfer data when component mounts
  useEffect(() => {
    console.log('=== USEEFFECT DEBUG ===');
    console.log('fromTransfer:', fromTransfer);
    console.log('transferData:', transferData);
    console.log('transferData?.Products:', transferData?.Products);
    console.log('Current products state:', products);
    
    if (fromTransfer && transferData?.Products) {
      console.log('Loading transfer data:', transferData);
      console.log('STN Number:', transferData.STNNo);
      console.log('Number of products in transfer:', transferData.Products.length);
      
      const convertedProducts = convertTransferProductsToGatePassProducts(transferData.Products);
      console.log('Final converted products count:', convertedProducts.length);
      console.log('Setting products state with:', convertedProducts);
      
      // Force update the products state
      setProducts(convertedProducts);
      
      // Pre-fill project details if available from transfer
      if (location.state?.sourceProject && location.state?.destinationProject) {
        console.log('Pre-filling project details from transfer');
        console.log('Source Project:', location.state.sourceProject);
        console.log('Destination Project:', location.state.destinationProject);
        
        setProjectDetails({
          fromProject: location.state.sourceProject.ProjectId?.toString() || "",
          toProject: location.state.destinationProject.ProjectId?.toString() || ""
        });
      }

      // Pre-fill notReturnable if available from transfer
      if (location.state?.notReturnable !== undefined) {
        console.log('Pre-filling notReturnable from transfer:', location.state.notReturnable);
        setNotReturnable(location.state.notReturnable);
      }

      // Pre-fill carriedBy if available from transfer
      if (location.state?.carriedBy) {
        console.log('Pre-filling carriedBy from transfer:', location.state.carriedBy);
        setInvoiceDetails(prev => ({...prev, carriedBy: location.state.carriedBy}));
      }
    } else if (!fromTransfer) {
      // If not coming from transfer, set default products for new gate pass
      console.log('Starting with empty products list for new gate pass');
      setProducts([]);
    } else {
      console.log('Not loading transfer data. Reasons:');
      console.log('- fromTransfer:', fromTransfer);
      console.log('- transferData exists:', !!transferData);
      console.log('- transferData.Products exists:', !!transferData?.Products);
      console.log('Keeping current products:', products);
    }
    console.log('=== END USEEFFECT DEBUG ===');
  }, [fromTransfer, transferData]);

  // Preview next gate pass number when component mounts (doesn't increment counter)
  useEffect(() => {
    // Show preview of next gate pass number without incrementing the counter
    const previewNumber = getNextGatePassNumber('external');
    setGatePassNumber(previewNumber);
    console.log('Preview of next external gate pass number:', previewNumber);
  }, []); // Empty dependency array ensures this runs only once when component mounts

  // Fetch projects from API
  useEffect(() => {
    const loadProjects = async () => {
      try {
        setProjectsLoading(true);
        setProjectsError(null);
        const fetchedProjects = await fetchProjects();
        setProjects(fetchedProjects);
        console.log('Loaded projects for external gate pass:', fetchedProjects);
      } catch (error) {
        console.error('Error loading projects:', error);
        setProjectsError(error instanceof Error ? error.message : 'Failed to load projects');
        setProjects([]);
      } finally {
        setProjectsLoading(false);
      }
    };

    loadProjects();
  }, []);

  // Calculate totals
  const totals = products.reduce((acc, product) => {
    acc.total += product.total;
    acc.discount += product.discount;
    acc.sgst += product.sgst;
    acc.cgst += product.cgst;
    acc.igst += product.igst;
    return acc;
  }, { total: 0, discount: 0, sgst: 0, cgst: 0, igst: 0 });

  const grandTotal = totals.total - totals.discount + totals.sgst + totals.cgst + totals.igst;

  // Handle same as origin address
  useEffect(() => {
    if (shippingDetails.sameAsOrigin) {
      setShippingDetails({
        ...shippingDetails,
        name: billingDetails.name,
        locality: billingDetails.locality,
        company: billingDetails.company,
        state: billingDetails.state,
        phone: billingDetails.phone,
        gstin: billingDetails.gstin,
        email: billingDetails.email,
        address: billingDetails.address
      });
    }
  }, [shippingDetails.sameAsOrigin, billingDetails]);

  const clearBillingDetails = () => {
    setBillingDetails({
      unknownUser: false,
      name: "",
      locality: "",
      company: "",
      state: "",
      phone: "",
      gstin: "",
      email: "",
      address: ""
    });
  };

  const clearShippingDetails = () => {
    setShippingDetails({
      sameAsOrigin: false,
      name: "",
      locality: "",
      company: "",
      state: "",
      phone: "",
      gstin: "",
      email: "",
      address: ""
    });
  };

  // Delete product function
  const deleteProduct = (productId: number) => {
    setProducts(products.filter(product => product.id !== productId));
  };

  const createAndPrint = async () => {
    await handleCreateGatePass(true);
  };

  const createGP = async () => {
    await handleCreateGatePass(false);
  };

  const handleCreateGatePass = async (shouldPrint: boolean) => {
    try {
      setIsCreating(true);
      setCreateError(null);
      setCreateSuccess(null);

      // Validate required fields
      if (!billingDetails.name || !billingDetails.company) {
        throw new Error('Please fill in all required origin details (Name and Company are required)');
      }

      if (!shippingDetails.name || !shippingDetails.company) {
        throw new Error('Please fill in all required shipping details (Name and Company are required)');
      }

      if (!projectDetails.fromProject || !projectDetails.toProject) {
        throw new Error('Please select both From Project and To Project');
      }

      if (products.length === 0) {
        throw new Error('Please add at least one product');
      }

      if (!gatePassNumber) {
        throw new Error('Please enter a gate pass number');
      }

      if (!gatePassDate) {
        throw new Error('Please select a gate pass date');
      }

      // Generate the actual gate pass number now (increments the counter)
      // This ensures the number is only incremented when the gate pass is actually created
      const actualGatePassNumber = generateGatePassNumber('external');
      
      // Transform form data to API request format
      const apiRequest = transformFormDataToApiRequest({
        billingDetails,
        shippingDetails,
        projectDetails,
        products,
        gatePassDate: new Date(gatePassDate).toISOString(),
        gatePassNumber: actualGatePassNumber, // Use the newly generated number
        notReturnable,
        carriedBy: invoiceDetails.carriedBy || '',
      });

      console.log('Creating gate pass with data:', apiRequest);

      // Call the API
      const result = await createExternalGatePass(apiRequest);

      if (result && result.length > 0) {
        const createdGatePass = result[0];
        setCreateSuccess(`Gate pass created successfully! Gate Pass ID: ${createdGatePass.GatePassID}, Gate Pass Number: ${createdGatePass.GatePassNo}`);
        
        if (shouldPrint) {
          // TODO: Implement printing functionality
          console.log('Printing gate pass:', createdGatePass);
        }

        // Navigate to Gate Pass page after successful creation
        setTimeout(() => {
          navigate('/gate-pass');
        }, 1500); // Wait 1.5 seconds to show success message
      } else {
        throw new Error('Gate pass was created but no data was returned');
      }
    } catch (error) {
      console.error('Error creating gate pass:', error);
      setCreateError(error instanceof Error ? error.message : 'Failed to create gate pass');
    } finally {
      setIsCreating(false);
    }
  };

  const handleBackClick = () => {
    if (fromTransfer) {
      // If coming from transfer, go back to transfer inventory
      navigate('/transfer-inventory');
    } else {
      // If coming from gate pass page, go back to gate pass list
      navigate('/gate-pass');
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
                onClick={handleBackClick}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                  Generate Gate Pass
                </h1>
                <p className="text-primary-foreground/80 text-sm">
                  {fromTransfer ? `Creating gate pass for transfer STN-${transferData?.STNNo}` : 'Create new gate pass with billing and shipping details'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Origin and Shipping Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Origin Details */}
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Origin Details
                <Button variant="outline" size="sm" onClick={clearBillingDetails}>
                  Clear All
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="unknown-user"
                  checked={billingDetails.unknownUser}
                  onCheckedChange={(checked) => setBillingDetails({...billingDetails, unknownUser: checked as boolean})}
                />
                <Label htmlFor="unknown-user">Unknown User</Label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="billing-name">Name</Label>
                  <Input
                    id="billing-name"
                    value={billingDetails.name}
                    onChange={(e) => setBillingDetails({...billingDetails, name: e.target.value})}
                    placeholder="Enter name"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-locality">Locality</Label>
                  <Input
                    id="billing-locality"
                    value={billingDetails.locality}
                    onChange={(e) => setBillingDetails({...billingDetails, locality: e.target.value})}
                    placeholder="Enter locality"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="billing-company">Company</Label>
                  <Input
                    id="billing-company"
                    value={billingDetails.company}
                    onChange={(e) => setBillingDetails({...billingDetails, company: e.target.value})}
                    placeholder="Enter company"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-state">State</Label>
                  <Select value={billingDetails.state} onValueChange={(value) => setBillingDetails({...billingDetails, state: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {states.map((state) => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="billing-phone">Phone</Label>
                  <Input
                    id="billing-phone"
                    type="tel"
                    value={billingDetails.phone}
                    onChange={(e) => setBillingDetails({...billingDetails, phone: e.target.value})}
                    placeholder="Enter phone number"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-gstin">GSTIN</Label>
                  <Input
                    id="billing-gstin"
                    value={billingDetails.gstin}
                    onChange={(e) => setBillingDetails({...billingDetails, gstin: e.target.value})}
                    placeholder="Enter GSTIN"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="billing-email">Email</Label>
                <Input
                  id="billing-email"
                  type="email"
                  value={billingDetails.email}
                  onChange={(e) => setBillingDetails({...billingDetails, email: e.target.value})}
                  placeholder="Enter email"
                />
              </div>

              <div>
                <Label htmlFor="billing-address">Billing Address</Label>
                <Textarea
                  id="billing-address"
                  value={billingDetails.address}
                  onChange={(e) => setBillingDetails({...billingDetails, address: e.target.value})}
                  placeholder="Enter billing address"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Shipping Details */}
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Shipping Details
                <Button variant="outline" size="sm" onClick={clearShippingDetails}>
                  Clear All
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="same-as-origin"
                  checked={shippingDetails.sameAsOrigin}
                  onCheckedChange={(checked) => setShippingDetails({...shippingDetails, sameAsOrigin: checked as boolean})}
                />
                <Label htmlFor="same-as-origin">Same as Origin Address</Label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="shipping-name">Name</Label>
                  <Input
                    id="shipping-name"
                    value={shippingDetails.name}
                    onChange={(e) => setShippingDetails({...shippingDetails, name: e.target.value})}
                    placeholder="Enter name"
                    disabled={shippingDetails.sameAsOrigin}
                  />
                </div>
                <div>
                  <Label htmlFor="shipping-locality">Locality</Label>
                  <Input
                    id="shipping-locality"
                    value={shippingDetails.locality}
                    onChange={(e) => setShippingDetails({...shippingDetails, locality: e.target.value})}
                    placeholder="Enter locality"
                    disabled={shippingDetails.sameAsOrigin}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="shipping-company">Company</Label>
                  <Input
                    id="shipping-company"
                    value={shippingDetails.company}
                    onChange={(e) => setShippingDetails({...shippingDetails, company: e.target.value})}
                    placeholder="Enter company"
                    disabled={shippingDetails.sameAsOrigin}
                  />
                </div>
                <div>
                  <Label htmlFor="shipping-state">State</Label>
                  <Select 
                    value={shippingDetails.state} 
                    onValueChange={(value) => setShippingDetails({...shippingDetails, state: value})}
                    disabled={shippingDetails.sameAsOrigin}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {states.map((state) => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="shipping-phone">Phone</Label>
                  <Input
                    id="shipping-phone"
                    type="tel"
                    value={shippingDetails.phone}
                    onChange={(e) => setShippingDetails({...shippingDetails, phone: e.target.value})}
                    placeholder="Enter phone number"
                    disabled={shippingDetails.sameAsOrigin}
                  />
                </div>
                <div>
                  <Label htmlFor="shipping-gstin">GSTIN</Label>
                  <Input
                    id="shipping-gstin"
                    value={shippingDetails.gstin}
                    onChange={(e) => setShippingDetails({...shippingDetails, gstin: e.target.value})}
                    placeholder="Enter GSTIN"
                    disabled={shippingDetails.sameAsOrigin}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="shipping-email">Email</Label>
                <Input
                  id="shipping-email"
                  type="email"
                  value={shippingDetails.email}
                  onChange={(e) => setShippingDetails({...shippingDetails, email: e.target.value})}
                  placeholder="Enter email"
                  disabled={shippingDetails.sameAsOrigin}
                />
              </div>

              <div>
                <Label htmlFor="shipping-address">Shipping Address</Label>
                <Textarea
                  id="shipping-address"
                  value={shippingDetails.address}
                  onChange={(e) => setShippingDetails({...shippingDetails, address: e.target.value})}
                  placeholder="Enter shipping address"
                  rows={3}
                  disabled={shippingDetails.sameAsOrigin}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Project Selection */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Project Selection</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="from-project">From Project</Label>
                <Select 
                  value={projectDetails.fromProject} 
                  onValueChange={(value) => setProjectDetails({...projectDetails, fromProject: value})}
                  disabled={projectsLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={projectsLoading ? "Loading projects..." : "Select project"} />
                  </SelectTrigger>
                  <SelectContent>
                    {projectsError ? (
                      <SelectItem value="error" disabled>
                        Error loading projects
                      </SelectItem>
                    ) : projects.length === 0 && !projectsLoading ? (
                      <SelectItem value="no-projects" disabled>
                        No projects available
                      </SelectItem>
                    ) : (
                      projects.map((project) => (
                        <SelectItem key={project.ProjectId} value={project.ProjectId.toString()}>
                          {project.ProjectName}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {projectsError && (
                  <p className="text-sm text-red-500 mt-1">{projectsError}</p>
                )}
              </div>
              <div>
                <Label htmlFor="to-project">To Project</Label>
                <Select 
                  value={projectDetails.toProject} 
                  onValueChange={(value) => setProjectDetails({...projectDetails, toProject: value})}
                  disabled={projectsLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={projectsLoading ? "Loading projects..." : "Select project"} />
                  </SelectTrigger>
                  <SelectContent>
                    {projectsError ? (
                      <SelectItem value="error" disabled>
                        Error loading projects
                      </SelectItem>
                    ) : projects.length === 0 && !projectsLoading ? (
                      <SelectItem value="no-projects" disabled>
                        No projects available
                      </SelectItem>
                    ) : (
                      projects.map((project) => (
                        <SelectItem key={project.ProjectId} value={project.ProjectId.toString()}>
                          {project.ProjectName}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {projectsError && (
                  <p className="text-sm text-red-500 mt-1">{projectsError}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Product Details Section */}
        <Card className="shadow-lg border-0 bg-white/50">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Package className="w-5 h-5 mr-2" />
              Product Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div>
                <ProductAutocomplete
                  id="product-search"
                  label="Search Product"
                  placeholder="Search by product name, part number, or barcode..."
                  value={invoiceDetails.productName || invoiceDetails.partNo}
                  onChange={(value) => setInvoiceDetails({...invoiceDetails, productName: value, partNo: value})}
                  onProductSelect={(product) => {
                    setSelectedProduct(product);
                    setInvoiceDetails({...invoiceDetails, partNo: product.PartNumber, productName: product.ProductName});
                  }}
                />
              </div>
              <div className="flex flex-col h-full">
                <Label htmlFor="quantity" className="text-sm font-medium mb-2 h-5 flex items-center">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={invoiceDetails.quantity}
                  onChange={(e) => setInvoiceDetails({...invoiceDetails, quantity: parseInt(e.target.value) || 1})}
                  placeholder="Enter quantity"
                  className="h-10"
                />
              </div>
            </div>
            
            {/* Add Product Button */}
            <div className="flex justify-center mt-4">
              <Button 
                onClick={addProduct}
                className="bg-primary hover:bg-primary/90"
                disabled={!invoiceDetails.productName}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Product
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Products Table */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isMobile ? (
              /* Mobile Cards Layout */
              <div className="space-y-4">
                {products.length === 0 ? (
                  <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                    <CardContent className="p-6 text-center">
                      <div className="text-muted-foreground">
                        <p className="text-lg font-medium">No products added</p>
                        <p className="text-sm">Add products to see them here</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  products.map((product) => (
                    <Card
                      key={product.id}
                      className="transition-all duration-200 hover:shadow-xl shadow-lg"
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline" className="text-xs">
                              ID: {product.id}
                            </Badge>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteProduct(product.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <p className="text-sm font-medium text-gray-500">Product Name</p>
                            <p className="text-base font-semibold">{product.productName}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs font-medium text-gray-500">Part Number</p>
                              <p className="text-sm">{product.partNumber || '-'}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500">Quantity</p>
                              <p className="text-sm">{product.quantity}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs font-medium text-gray-500">Serial Number</p>
                              <p className="text-sm">{product.serialNumber || '-'}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500">HSN Code</p>
                              <p className="text-sm">{product.hsn || '-'}</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            ) : (
              /* Desktop Table Layout */
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product Name</TableHead>
                      <TableHead>Part Number</TableHead>
                      <TableHead>Barcode</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Serial Number</TableHead>
                      <TableHead>HSN Code</TableHead>
                      <TableHead className="w-20">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.productName}</TableCell>
                        <TableCell className="font-mono text-sm">{product.partNumber}</TableCell>
                        <TableCell className="font-mono text-sm">{product.barcode || 'N/A'}</TableCell>
                        <TableCell>{product.quantity}</TableCell>
                        <TableCell>{product.serialNumber || '-'}</TableCell>
                        <TableCell>{product.hsn || '-'}</TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteProduct(product.id)}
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
            )}
          </CardContent>
        </Card>

        {/* Gate Pass Date */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="max-w-xs">
              <Label htmlFor="gate-pass-date">Gate Pass Date</Label>
              <Input
                id="gate-pass-date"
                type="date"
                value={gatePassDate}
                onChange={(e) => setGatePassDate(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Summary & Final Inputs */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Summary & Final Inputs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="gate-pass-number">Gate Pass #</Label>
                <Input
                  id="gate-pass-number"
                  value={gatePassNumber}
                  onChange={(e) => setGatePassNumber(e.target.value)}
                  placeholder="Enter gate pass number"
                />
              </div>
              <div>
                <Label htmlFor="carried-by">Material Carried by</Label>
                <Input
                  id="carried-by"
                  value={invoiceDetails.carriedBy}
                  onChange={(e) => setInvoiceDetails({...invoiceDetails, carriedBy: e.target.value})}
                  placeholder="Enter carrier name"
                />
              </div>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="not-returnable"
                    checked={notReturnable}
                    onCheckedChange={(checked) => setNotReturnable(checked as boolean)}
                  />
                  <Label htmlFor="not-returnable">Not Returnable</Label>
                </div>
                <Badge variant={notReturnable ? "destructive" : "secondary"} className="text-sm px-3 py-1">
                  {notReturnable ? "Not Returnable" : "Returnable"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardContent className="p-6">
            {/* Success/Error Messages */}
            {createSuccess && (
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md">
                <p className="text-green-800 text-sm">{createSuccess}</p>
              </div>
            )}
            {createError && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-red-800 text-sm">{createError}</p>
              </div>
            )}
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={createGP} 
                variant="outline"
                disabled={isCreating}
              >
                <FileText className="w-4 h-4 mr-2" />
                {isCreating ? 'Creating...' : 'Create GP'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GenerateGatePass; 