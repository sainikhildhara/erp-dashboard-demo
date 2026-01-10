import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { ArrowLeft, Save, Package, Loader2, RefreshCw } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { ProductsService, AddProductRequest, AddProductResponse, Product } from "@/features/products/services/products";
import ResultDialog from "@/shared/components/ui/result-dialog";

const CreateProduct = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    description: "",
    partNumber: "",
    barcode: "",
    compValue: "",
    compUnits: "",
    bin: "",
    hsn: "",
    purchaseGST: "",
    costOfPurchase: "",
    isAsset: false,
    hasSerialNumber: false,
    category: "",
    project: "1", // Default to "Inventory Vault"
    opStock: "",
    division: "",
    rol: ""
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingBarcode, setIsGeneratingBarcode] = useState(false);
  const [createdProductResponse, setCreatedProductResponse] = useState<AddProductResponse | null>(null);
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

  // Check if we're coming from Supplier Quantities
  const isFromSupplierQuantities = location.state?.returnTo === 'supplier-quantities';
  const supplierId = location.state?.supplierId;
  const invoiceId = location.state?.invoiceId;

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      // Handle "Has Serial Number" logic
      if (field === "hasSerialNumber") {
        if (value === true) {
          // When checked, reset OP Stock to 0 and disable the field
          newData.opStock = "0";
        }
      }
      
      return newData;
    });
  };

  const handleNumericInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9.]/g, '');
    handleInputChange(e.target.name, value);
  };

  const handleAlphanumericInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
    handleInputChange(e.target.name, value);
  };

  const generateUniqueBarcode = async () => {
    setIsGeneratingBarcode(true);
    try {
      // Fetch all products to check existing barcodes
      const response = await ProductsService.getProducts('');
      
      if (response.status === 0 && response.data) {
        // Get all existing barcodes (filter out empty/null values)
        const existingBarcodes = new Set(
          response.data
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.description || !formData.partNumber || !formData.barcode || !formData.hsn || !formData.purchaseGST || !formData.costOfPurchase || !formData.category) {
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Validation Error',
        message: 'Please fill in all required fields marked with *.'
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare the API request data
      const apiData: AddProductRequest = {
        product_desc: formData.description,
        part_num: formData.partNumber,
        Barcode: formData.barcode,
        comp_val: formData.compValue,
        comp_unit: formData.compUnits,
        bin_loc: formData.bin,
        OP_stock: parseInt(formData.opStock) || 0,
        hsn_code: formData.hsn,
        purchase_gst: parseFloat(formData.purchaseGST),
        cost_of_purchase: parseFloat(formData.costOfPurchase),
        Category: formData.category,
        project: formData.project,
        asset: formData.isAsset,
        consumable: !formData.isAsset,
        has_serial_number: formData.hasSerialNumber,
        Division: formData.division,
        ROL: parseInt(formData.rol) || 0
      };

      // Call the API
      const response = await ProductsService.addProduct(apiData);

      // Check if the API call was successful
      if (response.status === 0) {
        // Store the response for later use
        setCreatedProductResponse(response);
        // Success
        setResultDialog({
          isOpen: true,
          type: 'success',
          title: 'Product Created Successfully!',
          message: 'Your new product has been added to the catalog.'
        });
      } else {
        // API returned an error
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'API Error',
          message: response.message || 'Failed to create product. Please try again.'
        });
      }
    } catch (error) {
      console.error('Error creating product:', error);
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Network Error',
        message: 'Failed to connect to the server. Please check your connection and try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessAction = async () => {
    setResultDialog(prev => ({ ...prev, isOpen: false }));
    
    // If coming from Supplier Quantities, fetch the newly created product and navigate back
    if (isFromSupplierQuantities) {
      try {
        let newProduct: Product | null = null;
        
        // Try to get ProductId from response if available
        const productId = createdProductResponse?.data?.[0]?.Column1;
        
        // Try fetching by part number with retries (product might not be immediately searchable)
        let retries = 3;
        let productsResponse = null;
        
        while (retries > 0 && !newProduct) {
          try {
            productsResponse = await ProductsService.getProducts(formData.partNumber);
            if (productsResponse.status === 0 && productsResponse.data && productsResponse.data.length > 0) {
              // Find the exact product by part number (in case there are multiple matches)
              newProduct = productsResponse.data.find(
                p => p.PartNumber === formData.partNumber
              ) || productsResponse.data[0];
              
              // If we have a ProductId from response, verify it matches
              if (productId && newProduct.ProductId !== productId) {
                // Try to find by ProductId
                const productById = productsResponse.data.find(p => p.ProductId === productId);
                if (productById) {
                  newProduct = productById;
                }
              }
            }
          } catch (error) {
            console.warn(`Attempt ${4 - retries} failed to fetch product:`, error);
          }
          
          if (!newProduct && retries > 1) {
            // Wait a bit before retrying (product might need time to be indexed)
            await new Promise(resolve => setTimeout(resolve, 500));
          }
          retries--;
        }
        
        // If we still don't have the product, construct it from form data as fallback
        if (!newProduct) {
          console.warn('Could not fetch newly created product from API, constructing from form data');
          newProduct = {
            ProductId: productId || 0,
            ProductName: formData.description,
            PartNumber: formData.partNumber,
            Barcode: formData.barcode || undefined,
            ComponentValue: formData.compValue,
            ComponentUnits: formData.compUnits,
            BinLocation: formData.bin,
            HSNCode: formData.hsn,
            PurchaseGST: parseFloat(formData.purchaseGST) || 0,
            CostOfPurchase: parseFloat(formData.costOfPurchase) || 0,
            Available: parseInt(formData.opStock) || 0,
            IsAsset: formData.isAsset,
            IsConsumable: !formData.isAsset,
            HasSerialNumber: formData.hasSerialNumber,
            Division: formData.division,
            ROL: parseInt(formData.rol) || 0,
            CategoryName: null,
            ProjectName: null
          };
        }
        
        // Navigate back to Supplier Quantities with the new product
        navigate(`/supplier-quantities/${supplierId}/${invoiceId}`, {
          state: { newProduct }
        });
      } catch (error) {
        console.error('Error fetching newly created product:', error);
        // Construct product from form data as fallback
        const fallbackProduct: Product = {
          ProductId: createdProductResponse?.data?.[0]?.Column1 || 0,
          ProductName: formData.description,
          PartNumber: formData.partNumber,
          Barcode: formData.barcode || undefined,
          ComponentValue: formData.compValue,
          ComponentUnits: formData.compUnits,
          BinLocation: formData.bin,
          HSNCode: formData.hsn,
          PurchaseGST: parseFloat(formData.purchaseGST) || 0,
          CostOfPurchase: parseFloat(formData.costOfPurchase) || 0,
          Available: parseInt(formData.opStock) || 0,
          IsAsset: formData.isAsset,
          IsConsumable: !formData.isAsset,
          HasSerialNumber: formData.hasSerialNumber,
          Division: formData.division,
          ROL: parseInt(formData.rol) || 0,
          CategoryName: null,
          ProjectName: null
        };
        navigate(`/supplier-quantities/${supplierId}/${invoiceId}`, {
          state: { newProduct: fallbackProduct }
        });
      }
    } else {
      // Default behavior - navigate to products page
      navigate('/products');
    }
  };

  // Handle back navigation
  const handleBackNavigation = () => {
    if (isFromSupplierQuantities) {
      navigate(`/supplier-quantities/${supplierId}/${invoiceId}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-primary shadow-lg">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-primary-foreground hover:bg-primary-foreground/10"
              onClick={handleBackNavigation}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-primary-foreground">
                Create Product
              </h1>
              <p className="text-primary-foreground/80 text-sm">
                {isFromSupplierQuantities 
                  ? 'Add a new product for this supplier invoice' 
                  : 'Add a new product to your catalog'
                }
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-6 py-8">
          <div className="max-w-4xl mx-auto">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Package className="w-5 h-5 mr-2 text-primary" />
                    Basic Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <Label htmlFor="description" className="text-foreground">
                        Product Description *
                      </Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => handleInputChange("description", e.target.value)}
                        placeholder="Enter detailed product description..."
                        className="mt-2"
                        rows={3}
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="partNumber" className="text-foreground">
                        Part Number *
                      </Label>
                      <Input
                        id="partNumber"
                        value={formData.partNumber}
                        onChange={(e) => handleInputChange("partNumber", e.target.value)}
                        placeholder="Enter part number"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="barcode" className="text-foreground">
                        Barcode *
                      </Label>
                      <div className="flex gap-2 mt-2">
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

                    <div>
                      <Label htmlFor="compUnits" className="text-foreground">
                        Component Units
                      </Label>
                      <Input
                        id="compUnits"
                        value={formData.compUnits}
                        onChange={(e) => handleInputChange("compUnits", e.target.value)}
                        placeholder="Enter units (e.g., pcs, kg, m)"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="bin" className="text-foreground">
                        Bin Location
                      </Label>
                      <Input
                        id="bin"
                        value={formData.bin}
                        onChange={(e) => handleInputChange("bin", e.target.value)}
                        placeholder="Enter bin location"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="opStock" className="text-foreground">
                        Opening stock (Quantity)
                      </Label>
                      <Input
                        id="opStock"
                        value={formData.opStock || ""}
                        onChange={(e) => handleInputChange("opStock", e.target.value)}
                        placeholder="Enter opening stock"
                        className="mt-2"
                        disabled={formData.hasSerialNumber}
                      />
                    </div>

                    <div>
                      <Label htmlFor="division" className="text-foreground">
                        Division
                      </Label>
                      <Input
                        id="division"
                        value={formData.division}
                        onChange={(e) => handleInputChange("division", e.target.value)}
                        placeholder="Enter division"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="rol" className="text-foreground">
                        ROL
                      </Label>
                      <Input
                        id="rol"
                        value={formData.rol}
                        onChange={(e) => handleInputChange("rol", e.target.value)}
                        placeholder="Enter ROL"
                        className="mt-2"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Financial Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Financial Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <Label htmlFor="hsn" className="text-foreground">
                        HSN Code *
                      </Label>
                      <Input
                        id="hsn"
                        name="hsn"
                        value={formData.hsn}
                        onChange={handleNumericInput}
                        placeholder="Enter HSN code (numbers only)"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="purchaseGST" className="text-foreground">
                        Purchase GST% *
                      </Label>
                      <Input
                        id="purchaseGST"
                        name="purchaseGST"
                        value={formData.purchaseGST}
                        onChange={handleNumericInput}
                        placeholder="Enter GST percentage"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="costOfPurchase" className="text-foreground">
                        Cost of Purchase (Excl GST) *
                      </Label>
                      <Input
                        id="costOfPurchase"
                        name="costOfPurchase"
                        value={formData.costOfPurchase}
                        onChange={handleNumericInput}
                        placeholder="Enter cost excluding GST"
                        className="mt-2"
                        required
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Classification */}
              <Card>
                <CardHeader>
                  <CardTitle>Classification</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="category" className="text-foreground">
                        Category *
                      </Label>
                      <Select value={formData.category} onValueChange={(value) => handleInputChange("category", value)}>
                        <SelectTrigger className="mt-2">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">Passive</SelectItem>
                          <SelectItem value="2">Active</SelectItem>
                          <SelectItem value="3">Subsystems</SelectItem>
                          <SelectItem value="4">Others</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="compValue" className="text-foreground">
                        Component Value
                      </Label>
                      <Input
                        id="compValue"
                        value={formData.compValue}
                        onChange={(e) => handleInputChange("compValue", e.target.value)}
                        placeholder="Enter component value"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="project" className="text-foreground">
                        Project
                      </Label>
                      <Select value={formData.project} onValueChange={(value) => handleInputChange("project", value)} disabled>
                        <SelectTrigger className="mt-2">
                          <SelectValue placeholder="Select project" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">Inventory Vault</SelectItem>
                          <SelectItem value="2">Project Alpha</SelectItem>
                          <SelectItem value="3">Project Beta</SelectItem>
                          <SelectItem value="4">Main Warehouse</SelectItem>
                          <SelectItem value="5">R&D Laboratory</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Checkboxes */}
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="isAsset"
                        checked={formData.isAsset}
                        onCheckedChange={(checked) => handleInputChange("isAsset", !!checked)}
                      />
                      <Label htmlFor="isAsset" className="text-foreground">
                        Is Asset
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="hasSerialNumber"
                        checked={formData.hasSerialNumber}
                        onCheckedChange={(checked) => handleInputChange("hasSerialNumber", !!checked)}
                      />
                      <Label htmlFor="hasSerialNumber" className="text-foreground">
                        Has Serial Number
                      </Label>
                    </div>
                    <div>
                      <Label htmlFor="typePreview" className="text-foreground">
                        Type
                      </Label>
                      <Input
                        id="typePreview"
                        value={formData.isAsset ? "Asset" : "Consumable"}
                        disabled
                        className="mt-2"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-end">
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="w-full sm:w-auto"
                  onClick={handleBackNavigation}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  variant="hero" 
                  size="lg" 
                  className="w-full sm:w-auto"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Creating Product...
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5 mr-2" />
                      Create Product
                    </>
                  )}
                </Button>
              </div>
            </form>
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
        onAction={resultDialog.type === 'success' ? handleSuccessAction : undefined}
        actionText={resultDialog.type === 'success' ? 'Continue' : undefined}
      />
    </div>
  );
};

export default CreateProduct;