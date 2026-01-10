import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Package, ArrowLeft, Search, Trash2, Edit3, Hash, MapPin, Building2, Loader2, CheckCircle, XCircle, Package2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { useState, useEffect } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import AppBar from "@/components/AppBar";
import { API_CONFIG } from "@/config/api";
import ResultDialog from "@/components/ui/result-dialog";

interface Product {
  ProductId: number;
  ProductName: string;
  PartNumber: string;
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

interface UpdateQuantityResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: any;
  TotalRecords: number;
}

const Products = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingQuantity, setIsUpdatingQuantity] = useState(false);
  const [updateQuantityDialog, setUpdateQuantityDialog] = useState<{
    isOpen: boolean;
    product: Product | null;
    quantityChange: string;
    selectedProject: string;
  }>({
    isOpen: false,
    product: null,
    quantityChange: '',
    selectedProject: ''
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
  const isMobile = useIsMobile();

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch products from API with search
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Use the search query for filtering
        const searchValue = searchQuery.trim();
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=200&FilterValue=${encodeURIComponent(searchValue)}`, {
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
          setProducts(data.data || []);
        } else {
          setError(data.message || 'Failed to fetch products');
          setProducts([]);
        }
      } catch (err) {
        setError('Failed to fetch products. Please try again.');
        console.error('Error fetching products:', err);
      } finally {
        setLoading(false);
      }
    };

    // Debounce the API call to avoid too many requests
    const timeoutId = setTimeout(() => {
      fetchProducts();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Fetch projects for dropdown
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.status === 0) {
            setProjects(data.data || []);
          }
        }
      } catch (error) {
        console.error('Error fetching projects:', error);
      }
    };

    fetchProjects();
  }, []);

  const handleSelectProduct = (productId: number) => {
    setSelectedProducts(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSelectAll = () => {
    if (selectedProducts.length === products.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(products.map(p => p.ProductId));
    }
  };

  const handleUpdateQuantity = () => {
    if (selectedProducts.length === 1) {
      const product = products.find(p => p.ProductId === selectedProducts[0]);
      if (product) {
        // Only allow update quantity for products without serial numbers
        if (product.HasSerialNumber) {
          setResultDialog({
            isOpen: true,
            type: 'error',
            title: 'Cannot Update Quantity',
            message: 'This product has serial numbers. Quantity updates are not allowed for products with serial numbers.'
          });
          return;
        }

        setUpdateQuantityDialog({
          isOpen: true,
          product: product,
          quantityChange: '',
          selectedProject: ''
        });
      }
    }
  };

  const handleUpdateQuantitySubmit = async () => {
    if (!updateQuantityDialog.product || !updateQuantityDialog.quantityChange || !updateQuantityDialog.selectedProject) {
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Missing Information',
        message: 'Please provide quantity change and select a project.'
      });
      return;
    }

    setIsUpdatingQuantity(true);

    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.OP_UPDATE_QTY}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          ProductCode: updateQuantityDialog.product.ProductId,
          LocationID: parseInt(updateQuantityDialog.selectedProject),
          Qty: parseInt(updateQuantityDialog.quantityChange)
        }),
      });

      const data: UpdateQuantityResponse = await response.json();

      if (data.status === 0) {
        setResultDialog({
          isOpen: true,
          type: 'success',
          title: 'Success!',
          message: data.message || 'Quantity updated successfully!'
        });
        
        // Close dialog and refresh products
        setUpdateQuantityDialog({ isOpen: false, product: null, quantityChange: '', selectedProject: '' });
        
        // Refresh the products list
        const refreshResponse = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=200&FilterValue=`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });
        const refreshData: ApiResponse = await refreshResponse.json();
        if (refreshData.status === 0) {
          setProducts(refreshData.data || []);
        }
      } else {
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Error!',
          message: data.message || 'Failed to update quantity. Please try again.'
        });
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Network Error!',
        message: 'Failed to connect to the server. Please check your connection and try again.'
      });
    } finally {
      setIsUpdatingQuantity(false);
    }
  };

  const handleDelete = async () => {
    if (selectedProducts.length === 0) {
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'No Products Selected',
        message: 'Please select at least one product to delete.'
      });
      return;
    }

    setIsDeleting(true);

    try {
      // Delete each selected product
      const deletePromises = selectedProducts.map(productId => 
        fetch(`${API_CONFIG.BASE_URL}/api/DeleteProduct`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ ProductId: productId }),
        }).then(response => response.json())
      );

      const results = await Promise.all(deletePromises);
      
      // Check if all deletions were successful
      const allSuccessful = results.every(result => result.status === 0);
      
      if (allSuccessful) {
        // Success - show success dialog
        setResultDialog({
          isOpen: true,
          type: 'success',
          title: 'Products Deleted Successfully!',
          message: `Successfully deleted ${selectedProducts.length} product${selectedProducts.length > 1 ? 's' : ''}.`
        });
        
        // Clear selection and refresh products
        setSelectedProducts([]);
        // Refresh the products list
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=200&FilterValue=`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });
        const data: ApiResponse = await response.json();
        if (data.status === 0) {
          setProducts(data.data || []);
        }
      } else {
        // Some deletions failed
        const failedCount = results.filter(result => result.status !== 0).length;
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Partial Deletion Failure',
          message: `Failed to delete ${failedCount} out of ${selectedProducts.length} products. Please try again.`
        });
      }
    } catch (error) {
      console.error('Error deleting products:', error);
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Delete Error',
        message: 'Failed to delete products. Please check your connection and try again.'
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getProductType = (isAsset: boolean, isConsumable: boolean) => {
    if (isAsset) return 'Asset';
    if (isConsumable) return 'Consumable';
    return 'Unknown';
  };

  const filteredProducts = products.filter(product => 
    product.ProductName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.PartNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.ComponentValue.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.BinLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.HSNCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (product.CategoryName && product.CategoryName.toLowerCase().includes(searchQuery.toLowerCase())) ||
    product.ProjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.Division.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isAllSelected = selectedProducts.length === filteredProducts.length && filteredProducts.length > 0;
  const isIndeterminate = selectedProducts.length > 0 && selectedProducts.length < filteredProducts.length;

  return (
    <div className="min-h-screen bg-background">
      <style>{`
        .sticky {
          position: sticky !important;
          top: 0 !important;
          z-index: 10 !important;
          background: hsl(var(--secondary) / 0.3) !important;
        }
      `}</style>      {/* Header */}
      <AppBar 
        title="Products"
        subtitle="Manage your product catalog"
        showLogo={false}
        backButton={
          <Link to="/">
            <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        }
        actionButton={
          <Link to="/create-product">
            <Button variant="secondary" size="sm" className="shadow-lg">
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </Link>
        }
      />

      {/* Main Content */}
      <main className="bg-canvas h-[calc(100vh-120px)] flex flex-col">
        <div className="container mx-auto px-4 sm:px-6 py-8 flex flex-col h-full">
          {/* Search Section */}
          <div className="mb-8 flex-shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
              <Input
                placeholder="Search by product name, part number, value, location, HSN code, category, project, or division..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12 shadow-sm max-w-md bg-background"
              />
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <Card className="p-8 flex-shrink-0">
              <div className="text-center space-y-4">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                <p className="text-muted-foreground">Loading products...</p>
              </div>
            </Card>
          )}

          {/* Error State */}
          {error && !loading && (
            <Card className="p-6 border-destructive/20 bg-destructive/5 flex-shrink-0">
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
          )}

          {/* Products Table/Cards */}
          {!loading && !error && (
            <div className="flex flex-col h-full min-h-0">
              {/* Action Bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-3 flex-shrink-0">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isIndeterminate;
                    }}
                    onCheckedChange={handleSelectAll}
                  />
                  <span className="text-sm text-foreground">
                    {selectedProducts.length} of {filteredProducts.length} selected
                  </span>
                </div>
                {selectedProducts.length > 0 && (
                  <div className="flex gap-2">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={isDeleting}
                      onClick={handleDelete}
                    >
                      {isDeleting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Selected
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={selectedProducts.length !== 1}
                      onClick={handleUpdateQuantity}
                    >
                      <Package2 className="w-4 h-4 mr-2" />
                      Update Quantity
                    </Button>
                  </div>
                )}
              </div>

              {/* Products Display */}
              {isMobile ? (
                // Mobile Card Layout
                <div className="space-y-4 flex-1 overflow-y-auto">
                  {filteredProducts.map((product) => (
                    <Card key={product.ProductId} className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <Checkbox
                              checked={selectedProducts.includes(product.ProductId)}
                              onCheckedChange={() => handleSelectProduct(product.ProductId)}
                            />
                            <div>
                              <h3 className="text-lg font-semibold text-foreground">{product.ProductName}</h3>
                              <p className="text-sm text-hint">{product.PartNumber}</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {getProductType(product.IsAsset, product.IsConsumable)}
                          </Badge>
                        </div>
                        
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-hint">Value:</span>
                            <span>{product.ComponentValue} {product.ComponentUnits}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-hint">Location:</span>
                            <span>{product.BinLocation}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-hint">HSN Code:</span>
                            <span>{product.HSNCode}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-hint">Cost:</span>
                            <span>{formatCurrency(product.CostOfPurchase)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-hint">Stock:</span>
                            <span>{product.Available}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-hint">Project:</span>
                            <span>{product.ProjectName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-hint">Division:</span>
                            <span>{product.Division}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-hint">Serial Number:</span>
                            <span className="flex items-center">
                              {product.HasSerialNumber ? (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                              ) : (
                                <XCircle className="w-4 h-4 text-red-500" />
                              )}
                            </span>
                          </div>
                        </div>
                        
                        {/* Mobile Edit Button */}
                        <div className="mt-4 pt-4 border-t border-border/30">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/edit-product/${product.ProductId}`)}
                            className="w-full"
                          >
                            <Edit3 className="w-4 h-4 mr-2" />
                            Edit Product
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                // Desktop Table Layout
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm flex-1 overflow-hidden">
                  <CardContent className="p-0 h-full">
                    <div className="overflow-auto h-full">
                      <Table>
                        <TableHeader className="sticky top-0 z-10 bg-secondary/30">
                          <TableRow className="bg-secondary/30">
                            <TableHead className="w-12">
                              <Checkbox
                                checked={isAllSelected}
                                ref={(el) => {
                                  if (el) el.indeterminate = isIndeterminate;
                                }}
                                onCheckedChange={handleSelectAll}
                              />
                            </TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[200px]">Product Name</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[120px]">Part Number</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Value</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[80px]">Units</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Bin Location</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">HSN Code</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Purchase GST</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Cost</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Opening Stock</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Category</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[120px]">Project</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Division</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[80px]">ROL</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Type</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Serial Number</TableHead>
                            <TableHead className="w-24 bg-card font-semibold text-foreground min-w-[80px]">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredProducts.map((product) => (
                            <TableRow key={product.ProductId} className="hover:bg-secondary/20 transition-colors duration-200">
                              <TableCell>
                                <Checkbox
                                  checked={selectedProducts.includes(product.ProductId)}
                                  onCheckedChange={() => handleSelectProduct(product.ProductId)}
                                />
                              </TableCell>
                              <TableCell className="text-foreground font-medium border-r border-border/30 max-w-[200px] truncate">{product.ProductName}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.PartNumber}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.ComponentValue}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.ComponentUnits}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.BinLocation}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.HSNCode}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{`${product.PurchaseGST}%`}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{formatCurrency(product.CostOfPurchase)}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.Available}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.CategoryName || 'N/A'}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.ProjectName}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.Division}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.ROL}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">
                                <Badge variant="outline" className="text-xs">
                                  {getProductType(product.IsAsset, product.IsConsumable)}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-foreground border-r border-border/30">
                                <div className="flex items-center justify-center">
                                  {product.HasSerialNumber ? (
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                  ) : (
                                    <XCircle className="w-4 h-4 text-red-500" />
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => navigate(`/edit-product/${product.ProductId}`)}
                                    title="Edit Product"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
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

      {/* Update Quantity Dialog */}
      {updateQuantityDialog.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Update Quantity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="productName">Product</Label>
                <Input
                  id="productName"
                  value={updateQuantityDialog.product?.ProductName || ''}
                  disabled
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="currentQuantity">Current Quantity</Label>
                <Input
                  id="currentQuantity"
                  value={updateQuantityDialog.product?.Available || 0}
                  disabled
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="quantityChange">Quantity Change</Label>
                <Input
                  id="quantityChange"
                  type="number"
                  value={updateQuantityDialog.quantityChange}
                  onChange={(e) => setUpdateQuantityDialog(prev => ({ ...prev, quantityChange: e.target.value }))}
                  className="mt-1"
                  placeholder="Enter positive (add) or negative (subtract) quantity"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Positive numbers add to stock, negative numbers subtract from stock
                </p>
              </div>
              <div>
                <Label htmlFor="project">Project</Label>
                <Select
                  value={updateQuantityDialog.selectedProject}
                  onValueChange={(value) => setUpdateQuantityDialog(prev => ({ ...prev, selectedProject: value }))}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select a project" />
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
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setUpdateQuantityDialog({ isOpen: false, product: null, quantityChange: '', selectedProject: '' })}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUpdateQuantitySubmit}
                  disabled={isUpdatingQuantity || !updateQuantityDialog.quantityChange || !updateQuantityDialog.selectedProject}
                >
                  {isUpdatingQuantity ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Quantity'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Products;
