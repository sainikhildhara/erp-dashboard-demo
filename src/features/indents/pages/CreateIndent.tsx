import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Textarea } from "@/shared/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/shared/components/ui/alert-dialog";
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Save, 
  Package, 
  Hash,
  MapPin,
  Search,
  Loader2,
  ChevronDown,
  Upload,
  FileSpreadsheet
} from "lucide-react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import AppBar from "@/shared/components/AppBar";
import { ProductsService, Product } from "@/features/products/services/products";
import { ProjectsService, Project } from "@/shared/lib/projects";
import { getApiUrl } from "@/shared/config/api";
import { AuthService } from "@/features/auth/services/auth";
import { cn } from "@/shared/lib/utils";
import { toast } from "sonner";
import { parseIndentExcelFile } from "@/shared/utils/indentImport";

// Simple Product Autocomplete Component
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

// IndentProduct interface
interface IndentProduct {
  id: number;
  productId: number;
  productCode: string;
  partNumber: string;
  productName: string;
  barcode?: string;
  indentQty: number;
  count: number;
  availableQty: number;
  hasSerialNumber: boolean;
}

export default function CreateIndent() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [searchParams] = useSearchParams();
  const indentType = searchParams.get('type') || 'asset';
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [newProduct, setNewProduct] = useState({
    partNumber: "",
    productName: "",
    indentQty: 0,
    count: 0,
    projectId: 0
  });
  const [indentDetails, setIndentDetails] = useState({
    isInternal: true,
    isExternal: false,
    // Origin Details
    originName: "",
    originLocality: "",
    originCompany: "",
    originState: "",
    originPhone: "",
    originGSTIN: "",
    originEmail: "",
    originBillingAddress: "",
    // Shipping Details
    shippingName: "",
    shippingLocality: "",
    shippingCompany: "",
    shippingState: "",
    shippingPhone: "",
    shippingGSTIN: "",
    shippingEmail: "",
    shippingBillingAddress: ""
  });
  const [indentProducts, setIndentProducts] = useState<IndentProduct[]>([]);

  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [dialogMessage, setDialogMessage] = useState("");
  const [indentNumber, setIndentNumber] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch projects on component mount
  useEffect(() => {
    const fetchProjects = async () => {
      setProjectsLoading(true);
      try {
        console.log("Fetching projects...");
        const response = await ProjectsService.getProjects();
        console.log("Projects received:", response);
        if (response.status === 0 && response.data) {
          setProjects(response.data.filter(project => project.IsActive));
        } else {
          console.error("Failed to fetch projects:", response.message);
          if (response.message && response.message.includes("Authorization")) {
            console.warn("Authentication required to fetch projects");
          }
          setProjects([]);
        }
      } catch (error) {
        console.error("Error fetching projects:", error);
        setProjects([]);
      } finally {
        setProjectsLoading(false);
      }
    };
    fetchProjects();
  }, []);

  const handleProductSelection = (productId: number, checked: boolean) => {
    if (checked) {
      setSelectedProducts(prev => [...prev, productId]);
    } else {
      setSelectedProducts(prev => prev.filter(id => id !== productId));
    }
  };

  const handleSelectAllProducts = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(indentProducts.map(p => p.id));
    } else {
      setSelectedProducts([]);
    }
  };

  const handleIndentDetailsChange = (field: string, value: string | boolean) => {
    if (field === 'isInternal' && value === true) {
      setIndentDetails(prev => ({ ...prev, isInternal: true, isExternal: false }));
    } else if (field === 'isExternal' && value === true) {
      setIndentDetails(prev => ({ ...prev, isInternal: false, isExternal: true }));
    } else if (field === 'isInternal' && value === false) {
      // If trying to uncheck Internal, force External to be checked
      setIndentDetails(prev => ({ ...prev, isInternal: false, isExternal: true }));
    } else if (field === 'isExternal' && value === false) {
      // If trying to uncheck External, force Internal to be checked
      setIndentDetails(prev => ({ ...prev, isInternal: true, isExternal: false }));
    } else {
      setIndentDetails(prev => ({ ...prev, [field]: value }));
    }
  };

  const addProduct = () => {
    const hasSerialNumber = selectedProduct && selectedProduct.HasSerialNumber;
    const isValidQuantity = hasSerialNumber ? newProduct.count > 0 : newProduct.indentQty > 0;
    
    if (selectedProduct && isValidQuantity) {
      // Check if product already exists in the indent
      const existingProduct = indentProducts.find(p => p.productId === selectedProduct.ProductId);
      if (existingProduct) {
        toast.error("This product is already added to the indent.");
        return;
      }

      const newId = indentProducts.length > 0 ? Math.max(...indentProducts.map(p => p.id)) + 1 : 1;
      const productToAdd: IndentProduct = {
        id: newId,
        productId: selectedProduct.ProductId,
        productCode: selectedProduct.ProductId.toString(),
        partNumber: selectedProduct.PartNumber,
        productName: selectedProduct.ProductName,
        barcode: selectedProduct.Barcode,
        indentQty: hasSerialNumber ? 0 : newProduct.indentQty,
        count: hasSerialNumber ? newProduct.count : 0,
        availableQty: selectedProduct.Available,
        hasSerialNumber: hasSerialNumber
      };

      setIndentProducts(prev => [...prev, productToAdd]);
      setSelectedProduct(null);
      // Preserve projectId when resetting product fields
      setNewProduct(prev => ({ ...prev, partNumber: "", productName: "", indentQty: 0, count: 0 }));
    }
  };

  const handleExcelImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      toast.error('Please select an Excel file (.xlsx or .xls)');
      return;
    }

    try {
      setIsImporting(true);

      // Fetch all products for matching
      const response = await ProductsService.getProducts('');
      if (response.status !== 0 || !response.data) {
        toast.error('Failed to fetch products. Please try again.');
        return;
      }

      // Parse Excel file
      const importResult = await parseIndentExcelFile(file, response.data);

      if (importResult.invalidRows > 0) {
        const errorMessages = importResult.rows
          .filter(row => row.errors.length > 0)
          .map(row => `Row ${row.rowNumber}: ${row.errors.join(', ')}`)
          .join('\n');
        
        toast.error(`Found ${importResult.invalidRows} invalid row(s). Please check the file.`, {
          description: errorMessages.substring(0, 200) + (errorMessages.length > 200 ? '...' : ''),
          duration: 5000,
        });
      }

      // Add valid products to indent
      const validRows = importResult.rows.filter(row => row.errors.length === 0 && row.product);
      let addedCount = 0;
      let skippedCount = 0;

      validRows.forEach((row) => {
        if (!row.product) return;

        // Check if product already exists in the indent
        const existingProduct = indentProducts.find(p => p.productId === row.product!.ProductId);
        if (existingProduct) {
          skippedCount++;
          return;
        }

        const hasSerialNumber = row.product.HasSerialNumber;
        const quantity = row.quantity || 0;
        const newId = indentProducts.length > 0 ? Math.max(...indentProducts.map(p => p.id)) + 1 : 1;
        const productToAdd: IndentProduct = {
          id: newId,
          productId: row.product.ProductId,
          productCode: row.product.ProductId.toString(),
          partNumber: row.product.PartNumber,
          productName: row.product.ProductName,
          barcode: row.product.Barcode,
          indentQty: hasSerialNumber ? 0 : quantity,
          count: hasSerialNumber ? quantity : 0,
          availableQty: row.product.Available,
          hasSerialNumber: hasSerialNumber
        };

        setIndentProducts(prev => [...prev, productToAdd]);
        addedCount++;
      });

      if (addedCount > 0) {
        toast.success(`Successfully imported ${addedCount} product(s)${skippedCount > 0 ? ` (${skippedCount} skipped - already in indent)` : ''}`);
      } else if (skippedCount > 0) {
        toast.info(`All products were already in the indent.`);
      }
    } catch (error: any) {
      console.error('Error importing Excel file:', error);
      toast.error(error.message || 'Failed to import Excel file. Please check the file format.');
    } finally {
      setIsImporting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const deleteSelectedProducts = () => {
    setIndentProducts(prev => prev.filter(p => !selectedProducts.includes(p.id)));
    setSelectedProducts([]);
  };

  const createIndent = async () => {
    // Validate External indent requirements
    if (indentDetails.isExternal) {
      const requiredOriginFields = [
        indentDetails.originName.trim(),
        indentDetails.originLocality.trim(),
        indentDetails.originCompany.trim(),
        indentDetails.originState.trim(),
        indentDetails.originPhone.trim(),
        indentDetails.originGSTIN.trim(),
        indentDetails.originEmail.trim(),
        indentDetails.originBillingAddress.trim()
      ];
      
      const requiredShippingFields = [
        indentDetails.shippingName.trim(),
        indentDetails.shippingLocality.trim(),
        indentDetails.shippingCompany.trim(),
        indentDetails.shippingState.trim(),
        indentDetails.shippingPhone.trim(),
        indentDetails.shippingGSTIN.trim(),
        indentDetails.shippingEmail.trim(),
        indentDetails.shippingBillingAddress.trim()
      ];
      
      if (requiredOriginFields.some(field => !field) || requiredShippingFields.some(field => !field)) {
        setDialogMessage("All Origin Details and Shipping Details fields are required for External indents."); 
      setShowErrorDialog(true);
      return;
      }
    }

    if (indentProducts.length === 0) {
      setDialogMessage("Please add at least one product to the indent."); 
      setShowErrorDialog(true);
      return;
    }

    if (newProduct.projectId === 0) {
      setDialogMessage("Please select a project.");
      setShowErrorDialog(true);
      return;
    }

    try {
      // Prepare IndentItems array
      const indentItems = indentProducts.map(product => ({
        ProductCode: product.productCode,
        PartNumber: product.partNumber,
        ProductName: product.productName,
        IndentQty: product.hasSerialNumber ? product.count : product.indentQty,
        Status: "1"
      }));

      // Get current timestamp in the required format
      const now = new Date();
      const createdOn = now.toISOString().replace(/\.\d{3}Z$/, ".607");

      // Prepare request body according to new API specification
      const requestBody = {
        IndentType: indentType,
        IsInternal: indentDetails.isInternal,
        IsExternal: indentDetails.isExternal,
        Company: "", // Keep empty as requested
        Address: "", // Keep empty as requested
        ProjectId: newProduct.projectId,
        origin_details: {
          name: indentDetails.originName || "",
          locality: indentDetails.originLocality || "",
          company: indentDetails.originCompany || "",
          state: indentDetails.originState || "",
          phone: indentDetails.originPhone || "",
          gstin: indentDetails.originGSTIN || "",
          email: indentDetails.originEmail || "",
          billing_address: indentDetails.originBillingAddress || ""
        },
        shipping_details: {
          name: indentDetails.shippingName || "",
          locality: indentDetails.shippingLocality || "",
          company: indentDetails.shippingCompany || "",
          state: indentDetails.shippingState || "",
          phone: indentDetails.shippingPhone || "",
          gstin: indentDetails.shippingGSTIN || "",
          email: indentDetails.shippingEmail || "",
          billing_address: indentDetails.shippingBillingAddress || ""
        },
        IndentItems: indentItems,
        CreatedBy: "sainikhil", // TODO: Get from auth context
        CreatedOn: createdOn
      };

      console.log("Creating indent with data:", requestBody);
      console.log("IndentItems details:", indentItems.map(item => ({
        ProductName: item.ProductName,
        IndentQty: item.IndentQty,
        PartNumber: item.PartNumber
      })));

      const response = await fetch(getApiUrl("/api/CreateIndent"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...AuthService.getAuthHeaders()
        },
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Indent creation response:", result);
        
        if (result.status === 0) {
          setIndentNumber(result.IndentNumber || "N/A");
          setShowSuccessDialog(true);
        } else {
          setDialogMessage(result.message || "Failed to create indent.");
          setShowErrorDialog(true);
        }
      } else {
        const errorData = await response.json();
        setDialogMessage(errorData.message || "Failed to create indent.");
        setShowErrorDialog(true);
      }
    } catch (error) {
      console.error("Error creating indent:", error);
      setDialogMessage("An error occurred while creating the indent.");
      setShowErrorDialog(true);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <AppBar 
        title={`Create Indent (${indentType === 'asset' ? 'Asset' : 'Consumable'})`}
        subtitle={indentType === 'asset' ? 'Asset Indent' : 'Consumable Indent'}
        showLogo={false}
        backButton={
          <Link to="/raise-indent">
            <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        }
      />

      {/* Main Content */}
      <main className={`bg-canvas ${isMobile ? 'h-[calc(100vh-120px)] pb-24' : 'h-[calc(100vh-120px)]'} overflow-y-auto`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Indent Type Section - First Section */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm mb-6">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center text-lg">
              <Package className="w-5 h-5 mr-2" />
              Indent Type
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex flex-row gap-6">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isInternal"
                    checked={indentDetails.isInternal}
                    onCheckedChange={(checked) => handleIndentDetailsChange("isInternal", !!checked)}
                  />
                  <Label htmlFor="isInternal" className="text-sm font-medium">
                    Internal
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isExternal"
                    checked={indentDetails.isExternal}
                    onCheckedChange={(checked) => handleIndentDetailsChange("isExternal", !!checked)}
                  />
                  <Label htmlFor="isExternal" className="text-sm font-medium">
                    External
                  </Label>
                </div>
              </div>
              
              {/* Definition Display */}
              {(indentDetails.isInternal || indentDetails.isExternal) && (
                <div className="mt-4 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-r-md">
                  {indentDetails.isInternal && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-blue-900">Internal:</p>
                      <p className="text-sm text-blue-800">
                        Internal Transfer refers to the movement of any material from stores or one department/section/Project to another inside the company premises (e.g., Stores - P35- MRES)
                      </p>
                    </div>
                  )}
                  {indentDetails.isExternal && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-blue-900">External:</p>
                      <p className="text-sm text-blue-800">
                        External Transfer refers to when material moves out of the company premises to any Vendor, Partner, Customer, or External Facility.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Project Section - Second Section */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm mb-6">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center text-lg">
              <MapPin className="w-5 h-5 mr-2" />
              Project Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`grid gap-6 ${indentDetails.isExternal ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-1'}`}>
              <div>
                <Label htmlFor="project" className="text-sm font-medium">Project *</Label>
                <Select
                  value={newProduct.projectId === 0 ? "" : newProduct.projectId.toString()}
                  onValueChange={(value) => setNewProduct(prev => ({ ...prev, projectId: parseInt(value) || 0 }))}
                >
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder={projectsLoading ? "Loading projects..." : "Select project"} />
                  </SelectTrigger>
                  <SelectContent>
                    {projectsLoading ? (
                      <SelectItem value="loading" disabled>
                        <div className="flex items-center">
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Loading projects...
                        </div>
                      </SelectItem>
                    ) : projects.length === 0 ? (
                      <SelectItem value="no-projects" disabled>
                        No projects available (Please log in to load projects)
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
              </div>
              
              {/* External Fields - Show only when External is checked */}
              {indentDetails.isExternal && (
                <>
                  {/* Origin Details Section */}
                  <div className="md:col-span-3">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800">Origin Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                        <Label htmlFor="originName" className="text-sm font-medium">
                          Name *
                        </Label>
                        <Input
                          id="originName"
                          type="text"
                          value={indentDetails.originName}
                          onChange={(e) => handleIndentDetailsChange("originName", e.target.value)}
                          placeholder="Enter origin name"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="originLocality" className="text-sm font-medium">
                          Locality *
                        </Label>
                        <Input
                          id="originLocality"
                          type="text"
                          value={indentDetails.originLocality}
                          onChange={(e) => handleIndentDetailsChange("originLocality", e.target.value)}
                          placeholder="Enter locality"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="originCompany" className="text-sm font-medium">
                      Company *
                    </Label>
                    <Input
                          id="originCompany"
                      type="text"
                          value={indentDetails.originCompany}
                          onChange={(e) => handleIndentDetailsChange("originCompany", e.target.value)}
                      placeholder="Enter company name"
                      className="mt-2"
                      required
                    />
                  </div>
                  <div>
                        <Label htmlFor="originState" className="text-sm font-medium">
                          State *
                        </Label>
                        <Select
                          value={indentDetails.originState}
                          onValueChange={(value) => handleIndentDetailsChange("originState", value)}
                        >
                          <SelectTrigger className="mt-2">
                            <SelectValue placeholder="Select state" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Andhra Pradesh">Andhra Pradesh</SelectItem>
                            <SelectItem value="Arunachal Pradesh">Arunachal Pradesh</SelectItem>
                            <SelectItem value="Assam">Assam</SelectItem>
                            <SelectItem value="Bihar">Bihar</SelectItem>
                            <SelectItem value="Chhattisgarh">Chhattisgarh</SelectItem>
                            <SelectItem value="Goa">Goa</SelectItem>
                            <SelectItem value="Gujarat">Gujarat</SelectItem>
                            <SelectItem value="Haryana">Haryana</SelectItem>
                            <SelectItem value="Himachal Pradesh">Himachal Pradesh</SelectItem>
                            <SelectItem value="Jharkhand">Jharkhand</SelectItem>
                            <SelectItem value="Karnataka">Karnataka</SelectItem>
                            <SelectItem value="Kerala">Kerala</SelectItem>
                            <SelectItem value="Madhya Pradesh">Madhya Pradesh</SelectItem>
                            <SelectItem value="Maharashtra">Maharashtra</SelectItem>
                            <SelectItem value="Manipur">Manipur</SelectItem>
                            <SelectItem value="Meghalaya">Meghalaya</SelectItem>
                            <SelectItem value="Mizoram">Mizoram</SelectItem>
                            <SelectItem value="Nagaland">Nagaland</SelectItem>
                            <SelectItem value="Odisha">Odisha</SelectItem>
                            <SelectItem value="Punjab">Punjab</SelectItem>
                            <SelectItem value="Rajasthan">Rajasthan</SelectItem>
                            <SelectItem value="Sikkim">Sikkim</SelectItem>
                            <SelectItem value="Tamil Nadu">Tamil Nadu</SelectItem>
                            <SelectItem value="Telangana">Telangana</SelectItem>
                            <SelectItem value="Tripura">Tripura</SelectItem>
                            <SelectItem value="Uttar Pradesh">Uttar Pradesh</SelectItem>
                            <SelectItem value="Uttarakhand">Uttarakhand</SelectItem>
                            <SelectItem value="West Bengal">West Bengal</SelectItem>
                            <SelectItem value="Andaman and Nicobar Islands">Andaman and Nicobar Islands</SelectItem>
                            <SelectItem value="Chandigarh">Chandigarh</SelectItem>
                            <SelectItem value="Dadra and Nagar Haveli and Daman and Diu">Dadra and Nagar Haveli and Daman and Diu</SelectItem>
                            <SelectItem value="Delhi">Delhi</SelectItem>
                            <SelectItem value="Jammu and Kashmir">Jammu and Kashmir</SelectItem>
                            <SelectItem value="Ladakh">Ladakh</SelectItem>
                            <SelectItem value="Lakshadweep">Lakshadweep</SelectItem>
                            <SelectItem value="Puducherry">Puducherry</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="originPhone" className="text-sm font-medium">
                          Phone *
                        </Label>
                        <Input
                          id="originPhone"
                          type="tel"
                          value={indentDetails.originPhone}
                          onChange={(e) => handleIndentDetailsChange("originPhone", e.target.value)}
                          placeholder="Enter phone number"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="originGSTIN" className="text-sm font-medium">
                          GSTIN *
                        </Label>
                        <Input
                          id="originGSTIN"
                          type="text"
                          value={indentDetails.originGSTIN}
                          onChange={(e) => handleIndentDetailsChange("originGSTIN", e.target.value)}
                          placeholder="Enter GSTIN"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="originEmail" className="text-sm font-medium">
                          Email *
                        </Label>
                        <Input
                          id="originEmail"
                          type="email"
                          value={indentDetails.originEmail}
                          onChange={(e) => handleIndentDetailsChange("originEmail", e.target.value)}
                          placeholder="Enter email address"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label htmlFor="originBillingAddress" className="text-sm font-medium">
                          Billing Address *
                    </Label>
                    <Textarea
                          id="originBillingAddress"
                          value={indentDetails.originBillingAddress}
                          onChange={(e) => handleIndentDetailsChange("originBillingAddress", e.target.value)}
                          placeholder="Enter billing address"
                      className="mt-2"
                      rows={2}
                      required
                    />
                      </div>
                    </div>
                  </div>

                  {/* Shipping Details Section */}
                  <div className="md:col-span-3">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800">Shipping Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="shippingName" className="text-sm font-medium">
                          Name *
                        </Label>
                        <Input
                          id="shippingName"
                          type="text"
                          value={indentDetails.shippingName}
                          onChange={(e) => handleIndentDetailsChange("shippingName", e.target.value)}
                          placeholder="Enter shipping name"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingLocality" className="text-sm font-medium">
                          Locality *
                        </Label>
                        <Input
                          id="shippingLocality"
                          type="text"
                          value={indentDetails.shippingLocality}
                          onChange={(e) => handleIndentDetailsChange("shippingLocality", e.target.value)}
                          placeholder="Enter locality"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingCompany" className="text-sm font-medium">
                          Company *
                        </Label>
                        <Input
                          id="shippingCompany"
                          type="text"
                          value={indentDetails.shippingCompany}
                          onChange={(e) => handleIndentDetailsChange("shippingCompany", e.target.value)}
                          placeholder="Enter company name"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingState" className="text-sm font-medium">
                          State *
                        </Label>
                        <Select
                          value={indentDetails.shippingState}
                          onValueChange={(value) => handleIndentDetailsChange("shippingState", value)}
                        >
                          <SelectTrigger className="mt-2">
                            <SelectValue placeholder="Select state" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Andhra Pradesh">Andhra Pradesh</SelectItem>
                            <SelectItem value="Arunachal Pradesh">Arunachal Pradesh</SelectItem>
                            <SelectItem value="Assam">Assam</SelectItem>
                            <SelectItem value="Bihar">Bihar</SelectItem>
                            <SelectItem value="Chhattisgarh">Chhattisgarh</SelectItem>
                            <SelectItem value="Goa">Goa</SelectItem>
                            <SelectItem value="Gujarat">Gujarat</SelectItem>
                            <SelectItem value="Haryana">Haryana</SelectItem>
                            <SelectItem value="Himachal Pradesh">Himachal Pradesh</SelectItem>
                            <SelectItem value="Jharkhand">Jharkhand</SelectItem>
                            <SelectItem value="Karnataka">Karnataka</SelectItem>
                            <SelectItem value="Kerala">Kerala</SelectItem>
                            <SelectItem value="Madhya Pradesh">Madhya Pradesh</SelectItem>
                            <SelectItem value="Maharashtra">Maharashtra</SelectItem>
                            <SelectItem value="Manipur">Manipur</SelectItem>
                            <SelectItem value="Meghalaya">Meghalaya</SelectItem>
                            <SelectItem value="Mizoram">Mizoram</SelectItem>
                            <SelectItem value="Nagaland">Nagaland</SelectItem>
                            <SelectItem value="Odisha">Odisha</SelectItem>
                            <SelectItem value="Punjab">Punjab</SelectItem>
                            <SelectItem value="Rajasthan">Rajasthan</SelectItem>
                            <SelectItem value="Sikkim">Sikkim</SelectItem>
                            <SelectItem value="Tamil Nadu">Tamil Nadu</SelectItem>
                            <SelectItem value="Telangana">Telangana</SelectItem>
                            <SelectItem value="Tripura">Tripura</SelectItem>
                            <SelectItem value="Uttar Pradesh">Uttar Pradesh</SelectItem>
                            <SelectItem value="Uttarakhand">Uttarakhand</SelectItem>
                            <SelectItem value="West Bengal">West Bengal</SelectItem>
                            <SelectItem value="Andaman and Nicobar Islands">Andaman and Nicobar Islands</SelectItem>
                            <SelectItem value="Chandigarh">Chandigarh</SelectItem>
                            <SelectItem value="Dadra and Nagar Haveli and Daman and Diu">Dadra and Nagar Haveli and Daman and Diu</SelectItem>
                            <SelectItem value="Delhi">Delhi</SelectItem>
                            <SelectItem value="Jammu and Kashmir">Jammu and Kashmir</SelectItem>
                            <SelectItem value="Ladakh">Ladakh</SelectItem>
                            <SelectItem value="Lakshadweep">Lakshadweep</SelectItem>
                            <SelectItem value="Puducherry">Puducherry</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="shippingPhone" className="text-sm font-medium">
                          Phone *
                        </Label>
                        <Input
                          id="shippingPhone"
                          type="tel"
                          value={indentDetails.shippingPhone}
                          onChange={(e) => handleIndentDetailsChange("shippingPhone", e.target.value)}
                          placeholder="Enter phone number"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingGSTIN" className="text-sm font-medium">
                          GSTIN *
                        </Label>
                        <Input
                          id="shippingGSTIN"
                          type="text"
                          value={indentDetails.shippingGSTIN}
                          onChange={(e) => handleIndentDetailsChange("shippingGSTIN", e.target.value)}
                          placeholder="Enter GSTIN"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingEmail" className="text-sm font-medium">
                          Email *
                        </Label>
                        <Input
                          id="shippingEmail"
                          type="email"
                          value={indentDetails.shippingEmail}
                          onChange={(e) => handleIndentDetailsChange("shippingEmail", e.target.value)}
                          placeholder="Enter email address"
                          className="mt-2"
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label htmlFor="shippingBillingAddress" className="text-sm font-medium">
                          Billing Address *
                        </Label>
                        <Textarea
                          id="shippingBillingAddress"
                          value={indentDetails.shippingBillingAddress}
                          onChange={(e) => handleIndentDetailsChange("shippingBillingAddress", e.target.value)}
                          placeholder="Enter billing address"
                          className="mt-2"
                          rows={2}
                          required
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Product Entry Section - Third Section */}
        <Card className="shadow-lg border-0 bg-white/50 mb-8">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between text-lg">
              <div className="flex items-center">
                <Plus className="w-5 h-5 mr-2" />
                Add Product to Indent
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleExcelImport}
                  className="hidden"
                  id="excel-import-input"
                  disabled={isImporting}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isImporting}
                  className="flex items-center gap-2"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className="w-4 h-4" />
                      Import Excel
                    </>
                  )}
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-800">
                <strong>Excel Import Format:</strong> The Excel file should have three columns: <strong>Part Number</strong>, <strong>Barcode</strong>, and <strong>Quantity</strong>.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div>
                <ProductAutocomplete
                  id="productSearch"
                  label="Search Product"
                  placeholder="Search by product name, part number, or barcode..."
                  value={newProduct.productName || newProduct.partNumber}
                  onChange={(value) => setNewProduct(prev => ({ ...prev, productName: value, partNumber: value }))}
                  onProductSelect={(product) => {
                    setSelectedProduct(product);
                    setNewProduct(prev => ({ ...prev, partNumber: product.PartNumber, productName: product.ProductName, indentQty: 0, count: 0 }));
                  }}
                />
              </div>
              {/* Conditional rendering based on product serial number status */}
              {selectedProduct && selectedProduct.HasSerialNumber ? (
                <div>
                  <Label htmlFor="count" className="text-sm font-medium">Indent Quantity</Label>
                  <Input
                    id="count"
                    type="number"
                    min="1"
                    value={newProduct.count}
                    onChange={(e) => setNewProduct(prev => ({ ...prev, count: parseInt(e.target.value) || 0 }))}
                    placeholder="Enter quantity"
                    className="mt-2"
                  />
                </div>
              ) : (
                <div>
                  <Label htmlFor="indentQty" className="text-sm font-medium">Indent Quantity</Label>
                  <Input
                    id="indentQty"
                    type="number"
                    min="1"
                    value={newProduct.indentQty}
                    onChange={(e) => setNewProduct(prev => ({ ...prev, indentQty: parseInt(e.target.value) || 0 }))}
                    placeholder="Enter quantity"
                    className="mt-2"
                  />
                </div>
              )}
              <div className="md:col-span-2">
                <Button
                  onClick={addProduct}
                  className="w-full"
                  disabled={!selectedProduct || (selectedProduct.HasSerialNumber ? !newProduct.count : !newProduct.indentQty)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Product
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
                    checked={selectedProducts.length === indentProducts.length && indentProducts.length > 0}
                    onCheckedChange={handleSelectAllProducts}
                  />
                  <label className="text-sm font-medium text-foreground">Select All</label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    checked={selectedProducts.length > 0 && selectedProducts.length < indentProducts.length}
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

        {/* Products Table */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Products in Indent</CardTitle>
          </CardHeader>
          <CardContent>
            {indentProducts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p className="text-lg font-medium">No products added yet</p>
                <p className="text-sm">Add products using the form above</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox 
                          checked={selectedProducts.length === indentProducts.length && indentProducts.length > 0}
                          onCheckedChange={handleSelectAllProducts}
                        />
                      </TableHead>
                      <TableHead className="min-w-[200px]">Part Number</TableHead>
                      <TableHead className="min-w-[250px]">Product Name</TableHead>
                      <TableHead className="min-w-[120px]">Barcode</TableHead>
                      <TableHead>Available Qty</TableHead>
                      <TableHead>Indent Qty</TableHead>
                      <TableHead>Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {indentProducts.map((product) => (
                      <TableRow
                        key={product.id}
                        className={selectedProducts.includes(product.id) ? 'bg-blue-50' : ''}
                      >
                        <TableCell>
                          <Checkbox 
                            checked={selectedProducts.includes(product.id)}
                            onCheckedChange={(checked) => handleProductSelection(product.id, checked === true)}
                          />
                        </TableCell>
                        <TableCell className="font-mono">{product.partNumber}</TableCell>
                        <TableCell className="font-medium">{product.productName}</TableCell>
                        <TableCell className="font-mono text-sm">{product.barcode || 'N/A'}</TableCell>
                        <TableCell>{product.availableQty}</TableCell>
                        <TableCell>{product.hasSerialNumber ? "-" : product.indentQty}</TableCell>
                        <TableCell>{product.hasSerialNumber ? product.count : "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        {isMobile ? (
          // Mobile: Fixed bottom bar
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-border shadow-lg z-50 px-4 py-3 safe-area-bottom">
            <div className="flex gap-3 max-w-7xl mx-auto">
              <Button 
                variant="destructive" 
                onClick={deleteSelectedProducts}
                disabled={selectedProducts.length === 0}
                className="flex-1 h-12 text-base font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                size="lg"
              >
                <Trash2 className="w-5 h-5 mr-2" />
                Delete
              </Button>
              <Button 
                onClick={createIndent}
                disabled={indentProducts.length === 0}
                className="flex-1 h-12 text-base font-semibold bg-primary hover:bg-primary/90 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                size="lg"
              >
                <Save className="w-5 h-5 mr-2" />
                Create Indent
              </Button>
            </div>
          </div>
        ) : (
          // Desktop: Inline buttons
          <div className="flex flex-row gap-4 mt-8">
            <Button 
              variant="destructive" 
              onClick={deleteSelectedProducts}
              disabled={selectedProducts.length === 0}
              className="flex-none"
              size="lg"
            >
              <Trash2 className="w-5 h-5 mr-2" />
              Delete
            </Button>
            <Button 
              onClick={createIndent}
              disabled={indentProducts.length === 0}
              className="flex-none"
              size="lg"
            >
              <Save className="w-5 h-5 mr-2" />
              Create Indent
            </Button>
          </div>
        )}
      </div>
      </main>

      {/* Success Dialog */}
      <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-green-600">Success!</AlertDialogTitle>
            <AlertDialogDescription>
              Indent created successfully! Indent Number: {indentNumber}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => {
              setShowSuccessDialog(false);
              navigate("/raise-indent");
            }}>
              OK
                        </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Error Dialog */}
      <AlertDialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600">Error</AlertDialogTitle>
            <AlertDialogDescription>
              {dialogMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowErrorDialog(false)}>
              OK
                        </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
