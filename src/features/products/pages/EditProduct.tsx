import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { ArrowLeft, Loader2, Package, Save, RotateCcw, RefreshCw } from "lucide-react";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import AppBar from "@/shared/components/AppBar";
import { API_CONFIG } from "@/shared/config/api";
import ResultDialog from "@/shared/components/ui/result-dialog";

interface Product {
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
  ProjectName: string;
}

interface Project {
  ProjectId: number;
  ProjectName: string;
  ProjectCode: string;
  ProjectType: string;
  ProjectBudget: number;
  Address: string | null;
  ContactPerson: string | null;
  Phone: string | null;
  Company: string | null;
  CreatedDate: string;
  IsActive: boolean;
}

interface Category {
  CategoryId: number;
  CategoryName: string;
}

interface ApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Product[];
  TotalRecords: number;
}

const EditProduct = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { lockedProjectId?: number; lockCategoryToProduct?: boolean } };
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isGeneratingBarcode, setIsGeneratingBarcode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [originalProduct, setOriginalProduct] = useState<Product | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isProjectLocked, setIsProjectLocked] = useState<boolean>(false);
  const [isCategoryLocked, setIsCategoryLocked] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    productName: "",
    partNumber: "",
    barcode: "",
    componentValue: "",
    componentUnits: "",
    binLocation: "",
    hsnCode: "",
    purchaseGST: "",
    costOfPurchase: "",
    available: "",
    isAsset: false,
    isConsumable: false,
    hasSerialNumber: false,
    division: "",
    rol: "",
    categoryId: "",
    projectId: ""
  });
  const [resultDialog, setResultDialog] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'info';
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: 'info',
    title: '',
    message: ''
  });

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch product data
  useEffect(() => {
    const fetchProductData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch products to find the specific one - use a large MaxRecords to ensure we get all products
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000&FilterValue=`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data: ApiResponse = await response.json();
        
        if (data.status === 0) {
          const product = data.data?.find(p => p.ProductId === parseInt(id || '0'));
          if (product) {
            setOriginalProduct(product);
            setFormData({
              productName: product.ProductName,
              partNumber: product.PartNumber,
              barcode: product.Barcode || "",
              componentValue: product.ComponentValue,
              componentUnits: product.ComponentUnits,
              binLocation: product.BinLocation,
              hsnCode: product.HSNCode,
              purchaseGST: product.PurchaseGST.toString(),
              costOfPurchase: product.CostOfPurchase.toString(),
              available: product.Available.toString(),
              isAsset: product.IsAsset,
              isConsumable: product.IsConsumable,
              hasSerialNumber: product.HasSerialNumber,
              division: product.Division,
              rol: product.ROL.toString(),
              categoryId: "",
              projectId: ""
            });
          } else {
            setError('Product not found');
          }
        } else {
          setError(data.message || 'Failed to fetch product data');
        }
      } catch (err) {
        setError('Failed to fetch product data. Please try again.');
        console.error('Error fetching product data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProductData();
    }
  }, [id]);

  // Fetch projects and initialize categories
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        // Fetch projects
        const projectsResponse = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });

        if (projectsResponse.ok) {
          const projectsData = await projectsResponse.json();
          if (projectsData.status === 0) {
            setProjects(projectsData.data || []);
          }
        }

        // Set hardcoded categories list
        const hardcodedCategories: Category[] = [
          { CategoryId: 1, CategoryName: 'Active' },
          { CategoryId: 2, CategoryName: 'Passive' },
          { CategoryId: 3, CategoryName: 'Subsystems' },
          { CategoryId: 4, CategoryName: 'Other' }
        ];
        setCategories(hardcodedCategories);
      } catch (error) {
        console.error('Error fetching dropdown data:', error);
        // Even if API fails, set the hardcoded categories
        const hardcodedCategories: Category[] = [
          { CategoryId: 1, CategoryName: 'Active' },
          { CategoryId: 2, CategoryName: 'Passive' },
          { CategoryId: 3, CategoryName: 'Subsystems' },
          { CategoryId: 4, CategoryName: 'Other' }
        ];
        setCategories(hardcodedCategories);
      }
    };

    fetchDropdownData();
  }, []);

  // Apply locks from navigation state when data available
  useEffect(() => {
    const lockedProjectId = location.state?.lockedProjectId;
    const lockCategoryToProduct = location.state?.lockCategoryToProduct;

    if (lockedProjectId && projects.length > 0) {
      setFormData(prev => ({ ...prev, projectId: String(lockedProjectId) }));
      setIsProjectLocked(true);
    }

    // Map product's CategoryName to a CategoryId and optionally lock
    if (originalProduct && categories.length > 0) {
      const catName = (originalProduct.CategoryName || '').toLowerCase();
      const matched = categories.find(c => (c.CategoryName || '').toLowerCase() === catName);
      if (matched) {
        setFormData(prev => ({ ...prev, categoryId: String(matched.CategoryId) }));
        if (lockCategoryToProduct) {
          setIsCategoryLocked(true);
        }
      }
    }
  }, [location.state, projects, categories, originalProduct]);

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const generateUniqueBarcode = async () => {
    setIsGeneratingBarcode(true);
    try {
      // Fetch all products to check existing barcodes
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000&FilterValue=`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: ApiResponse = await response.json();
      
      if (data.status === 0 && data.data) {
        // Get all existing barcodes, excluding the current product's barcode
        const existingBarcodes = new Set(
          data.data
            .filter(p => p.ProductId !== parseInt(id || '0')) // Exclude current product
            .map(p => p.Barcode)
            .filter(barcode => barcode && barcode.trim() !== '')
        );

        // Generate a random 5-digit barcode (10000-99999)
        let attempts = 0;
        const maxAttempts = 1000; // Prevent infinite loop
        
        while (attempts < maxAttempts) {
          // Generate random number between 10000 and 99999
          const randomBarcode = Math.floor(Math.random() * 90000) + 10000;
          const barcodeString = randomBarcode.toString();
          
          // Check if barcode is unique
          if (!existingBarcodes.has(barcodeString)) {
            handleInputChange("barcode", barcodeString);
            setIsGeneratingBarcode(false);
            return;
          }
          
          attempts++;
        }
        
        // If we couldn't find a unique barcode after max attempts, show error
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Barcode Generation Error',
          message: 'Unable to generate a unique barcode. Please try again or enter manually.'
        });
      } else {
        // If API call failed, generate a random barcode anyway (best effort)
        const randomBarcode = Math.floor(Math.random() * 90000) + 10000;
        handleInputChange("barcode", randomBarcode.toString());
      }
    } catch (error) {
      console.error('Error generating barcode:', error);
      // On error, still generate a random barcode (best effort)
      const randomBarcode = Math.floor(Math.random() * 90000) + 10000;
      handleInputChange("barcode", randomBarcode.toString());
    } finally {
      setIsGeneratingBarcode(false);
    }
  };

  const handleReset = () => {
    if (originalProduct) {
      setFormData({
        productName: originalProduct.ProductName,
        partNumber: originalProduct.PartNumber,
        barcode: originalProduct.Barcode || "",
        componentValue: originalProduct.ComponentValue,
        componentUnits: originalProduct.ComponentUnits,
        binLocation: originalProduct.BinLocation,
        hsnCode: originalProduct.HSNCode,
        purchaseGST: originalProduct.PurchaseGST.toString(),
        costOfPurchase: originalProduct.CostOfPurchase.toString(),
        available: originalProduct.Available.toString(),
        isAsset: originalProduct.IsAsset,
        isConsumable: originalProduct.IsConsumable,
        hasSerialNumber: originalProduct.HasSerialNumber,
        division: originalProduct.Division,
        rol: originalProduct.ROL.toString(),
        categoryId: originalProduct.CategoryName || "",
        projectId: originalProduct.ProjectName || ""
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate mandatory fields
    if (!formData.categoryId || formData.categoryId.trim() === '') {
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Validation Error!',
        message: 'Please select a Category. Category is a mandatory field.'
      });
      return;
    }

    if (!formData.projectId || formData.projectId.trim() === '') {
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Validation Error!',
        message: 'Please select a Project. Project is a mandatory field.'
      });
      return;
    }

    setSaving(true);

    try {
      const requestBody = {
        ProductId: parseInt(id || '0'),
        ProductName: formData.productName,
        PartNumber: formData.partNumber,
        Barcode: formData.barcode,
        ComponentValue: formData.componentValue,
        ComponentUnits: formData.componentUnits,
        BinLocation: formData.binLocation,
        HSNCode: formData.hsnCode,
        PurchaseGST: parseFloat(formData.purchaseGST) || 0,
        CostOfPurchase: parseFloat(formData.costOfPurchase) || 0,
        Available: parseFloat(formData.available) || 0,
        IsAsset: formData.isAsset,
        IsConsumable: formData.isConsumable,
        HasSerialNumber: formData.hasSerialNumber,
        Division: formData.division,
        ROL: parseFloat(formData.rol) || 0,
        CategoryId: formData.categoryId ? parseInt(formData.categoryId) : null,
        ProjectId: formData.projectId ? parseInt(formData.projectId) : null
      };

      const response = await fetch(`${API_CONFIG.BASE_URL}/api/UpdateProduct`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(requestBody),
      });

      const updateResponse = await response.json();

      if (updateResponse.status === 0) {
        setResultDialog({
          isOpen: true,
          type: 'success',
          title: 'Success!',
          message: updateResponse.message || 'Product updated successfully!'
        });
        setTimeout(() => {
          navigate("/products");
        }, 2000);
      } else {
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Error!',
          message: data.message || 'Failed to update product. Please try again.'
        });
      }
    } catch (error) {
      console.error('Error updating product:', error);
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Network Error!',
        message: 'Failed to connect to the server. Please check your connection and try again.'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <AppBar 
          title="Edit Product"
          subtitle="Loading product data..."
          showLogo={false}
          backButton={
            <Link to="/products">
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
          }
        />
        <main className="bg-canvas h-[calc(100vh-120px)] flex items-center justify-center">
          <Card className="p-8">
            <div className="text-center space-y-4">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
              <p className="text-muted-foreground">Loading product data...</p>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <AppBar 
          title="Edit Product"
          subtitle="Error loading product"
          showLogo={false}
          backButton={
            <Link to="/products">
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
          }
        />
        <main className="bg-canvas h-[calc(100vh-120px)] flex items-center justify-center">
          <Card className="p-6 border-destructive/20 bg-destructive/5">
            <div className="text-center space-y-4">
              <p className="text-destructive font-medium">{error}</p>
              <Button 
                variant="outline" 
                onClick={() => window.location.reload()}
                className="border-destructive/20 text-destructive hover:bg-destructive/10"
              >
                Try Again
              </Button>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <AppBar 
        title="Edit Product"
        subtitle="Update product information"
        showLogo={false}
        backButton={
          <Link to="/products">
            <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        }
        actionButton={
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={saving}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        }
      />

      {/* Main Content */}
      <main className="bg-canvas h-[calc(100vh-120px)] overflow-y-auto">
        <div className="container mx-auto px-4 sm:px-6 py-8">
          <div className="max-w-4xl mx-auto">
            <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Edit Product
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Form Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Product Name */}
                    <div className="space-y-2">
                      <Label htmlFor="productName">Product Name *</Label>
                      <Input
                        id="productName"
                        value={formData.productName}
                        onChange={(e) => handleInputChange("productName", e.target.value)}
                        placeholder="Enter product name"
                        required
                      />
                    </div>

                    {/* Part Number */}
                    <div className="space-y-2">
                      <Label htmlFor="partNumber">Part Number *</Label>
                      <Input
                        id="partNumber"
                        value={formData.partNumber}
                        onChange={(e) => handleInputChange("partNumber", e.target.value)}
                        placeholder="Enter part number"
                        required
                      />
                    </div>

                    {/* Barcode */}
                    <div className="space-y-2">
                      <Label htmlFor="barcode">Barcode *</Label>
                      <div className="flex gap-2">
                        <Input
                          id="barcode"
                          value={formData.barcode}
                          onChange={(e) => {
                            // Only allow numeric input, max 5 digits
                            const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 5);
                            handleInputChange("barcode", value);
                          }}
                          placeholder="Enter barcode (5 digits)"
                          className="flex-1"
                          required
                          maxLength={5}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={generateUniqueBarcode}
                          disabled={isGeneratingBarcode}
                          title="Auto-generate unique barcode"
                        >
                          {isGeneratingBarcode ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <RefreshCw className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Component Value */}
                    <div className="space-y-2">
                      <Label htmlFor="componentValue">Component Value</Label>
                      <Input
                        id="componentValue"
                        value={formData.componentValue}
                        onChange={(e) => handleInputChange("componentValue", e.target.value)}
                        placeholder="Enter component value"
                      />
                    </div>

                    {/* Component Units */}
                    <div className="space-y-2">
                      <Label htmlFor="componentUnits">Component Units</Label>
                      <Input
                        id="componentUnits"
                        value={formData.componentUnits}
                        onChange={(e) => handleInputChange("componentUnits", e.target.value)}
                        placeholder="Enter component units"
                      />
                    </div>

                    {/* Bin Location */}
                    <div className="space-y-2">
                      <Label htmlFor="binLocation">Bin Location</Label>
                      <Input
                        id="binLocation"
                        value={formData.binLocation}
                        onChange={(e) => handleInputChange("binLocation", e.target.value)}
                        placeholder="Enter bin location"
                      />
                    </div>

                    {/* HSN Code */}
                    <div className="space-y-2">
                      <Label htmlFor="hsnCode">HSN Code</Label>
                      <Input
                        id="hsnCode"
                        value={formData.hsnCode}
                        onChange={(e) => handleInputChange("hsnCode", e.target.value)}
                        placeholder="Enter HSN code"
                      />
                    </div>

                    {/* Purchase GST */}
                    <div className="space-y-2">
                      <Label htmlFor="purchaseGST">Purchase GST</Label>
                      <Input
                        id="purchaseGST"
                        type="number"
                        step="0.01"
                        value={formData.purchaseGST}
                        onChange={(e) => handleInputChange("purchaseGST", e.target.value)}
                        placeholder="Enter purchase GST"
                      />
                    </div>

                    {/* Cost of Purchase */}
                    <div className="space-y-2">
                      <Label htmlFor="costOfPurchase">Cost of Purchase</Label>
                      <Input
                        id="costOfPurchase"
                        type="number"
                        step="0.01"
                        value={formData.costOfPurchase}
                        onChange={(e) => handleInputChange("costOfPurchase", e.target.value)}
                        placeholder="Enter cost of purchase"
                      />
                    </div>

                    {/* Available Quantity */}
                    <div className="space-y-2">
                      <Label htmlFor="available">Available Quantity</Label>
                      <Input
                        id="available"
                        type="number"
                        value={formData.available}
                        onChange={(e) => handleInputChange("available", e.target.value)}
                        placeholder="Enter available quantity"
                      />
                    </div>

                    {/* Division */}
                    <div className="space-y-2">
                      <Label htmlFor="division">Division</Label>
                      <Input
                        id="division"
                        value={formData.division}
                        onChange={(e) => handleInputChange("division", e.target.value)}
                        placeholder="Enter division"
                      />
                    </div>

                    {/* ROL (Reorder Level) */}
                    <div className="space-y-2">
                      <Label htmlFor="rol">Reorder Level (ROL)</Label>
                      <Input
                        id="rol"
                        type="number"
                        value={formData.rol}
                        onChange={(e) => handleInputChange("rol", e.target.value)}
                        placeholder="Enter reorder level"
                      />
                    </div>

                    {/* Category */}
                    <div className="space-y-2">
                      <Label htmlFor="categoryId">Category <span className="text-red-500">*</span></Label>
                      <Select
                        value={formData.categoryId}
                        onValueChange={(value) => handleInputChange("categoryId", value)}
                        disabled={isCategoryLocked}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.CategoryId} value={category.CategoryId.toString()}>
                              {category.CategoryName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Project */}
                    <div className="space-y-2">
                      <Label htmlFor="projectId">Project <span className="text-red-500">*</span></Label>
                      <Select
                        value={formData.projectId}
                        onValueChange={(value) => handleInputChange("projectId", value)}
                        disabled={isProjectLocked}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select project" />
                        </SelectTrigger>
                        <SelectContent>
                          {projects.map((project) => (
                            <SelectItem key={project.ProjectId} value={project.ProjectId.toString()}>
                              {project.ProjectName} ({project.ProjectCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Checkboxes */}
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="isAsset"
                        checked={formData.isAsset}
                        onChange={(e) => handleInputChange("isAsset", e.target.checked)}
                        className="rounded"
                      />
                      <Label htmlFor="isAsset">Is Asset</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="isConsumable"
                        checked={formData.isConsumable}
                        onChange={(e) => handleInputChange("isConsumable", e.target.checked)}
                        className="rounded"
                      />
                      <Label htmlFor="isConsumable">Is Consumable</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="hasSerialNumber"
                        checked={formData.hasSerialNumber}
                        onChange={(e) => handleInputChange("hasSerialNumber", e.target.checked)}
                        className="rounded"
                      />
                      <Label htmlFor="hasSerialNumber">Has Serial Number</Label>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end space-x-4 pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/products")}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={saving}
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Update Product
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Result Dialog */}
      <ResultDialog
        isOpen={resultDialog.isOpen}
        onClose={() => setResultDialog(prev => ({ ...prev, isOpen: false }))}
        type={resultDialog.type}
        title={resultDialog.title}
        message={resultDialog.message}
      />
    </div>
  );
};

export default EditProduct;
