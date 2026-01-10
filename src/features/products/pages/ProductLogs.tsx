import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Label } from "@/shared/components/ui/label";
import { Calendar } from "@/shared/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Badge } from "@/shared/components/ui/badge";
import { ArrowLeft, CalendarIcon, Loader2, ScrollText } from "lucide-react";
import { Link, useParams, useLocation } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { cn } from "@/shared/lib/utils";
import AppBar from "@/shared/components/AppBar";
import { API_CONFIG } from "@/shared/config/api";
import { fetchProjects, Project } from "@/features/products/services/projectsService";

interface Product {
  ProductId: number;
  ProductName: string;
  PartNumber: string;
  Barcode?: string;
}

interface ProductQuantityLog {
  Id: number;
  ProductCode: number;
  LocationID: number;
  LocationName: string;
  CreatedBy: string;
  CreatedOn: string;
  Qty: number;
  Operation: string;
  ProductName: string;
  PartNumber: string;
  Barcode: string | null;
}

interface ProductQuantityLogsResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: ProductQuantityLog[];
  TotalRecords: number;
}

interface IndentLog {
  Id: number;
  IndentNo: string;
  ProductCode: string;
  ProductId: number;
  ProductName: string;
  PartNumber: string;
  Barcode: string;
  CreatedOn: string;
  IndentQty: number;
  ProjectId: number;
  ProjectName: string;
  IsAsset: boolean;
  IsConsumable: boolean;
  IsInternal: boolean;
  IsExternal: boolean;
  CreatedBy: string;
  Status: string;
}

interface IndentLogsResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: IndentLog[];
  TotalRecords: number;
}

interface TransferLog {
  Id: number;
  ProductId: number;
  ProductName: string;
  PartNumber: string;
  Barcode: string | null;
  FromProjectID: number;
  FromProjectName: string;
  ToProjectID: number;
  ToProjectName: string;
  CreatedOn: string;
  CreatedBy: string;
  InTransit: number;
  Transfered: number;
  Rejected: number;
  SerialNumber: string | null;
  STNNo: number;
  IndentNo: string;
}

interface TransferLogsResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: TransferLog[];
  TotalRecords: number;
}

interface SupplierQuantityLog {
  Id: number;
  ProductCode: string;
  ProductId: number;
  ProductName: string;
  PartNumber: string;
  Barcode: string | null;
  Quantity: number;
  CostOfPurchase: number;
  PurchaseGST: number;
  HSNCode: string;
  CompVal: string;
  CompUnit: string;
  BinLoc: string;
  Division: string;
  TotalCost: number;
  HasSerialNumber: boolean;
  SupplierID: number;
  SupplierInvoiceID: number;
  Company: number;
  CreatedOn: string;
  UpdatedOn: string;
}

interface SupplierQuantityLogsResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: SupplierQuantityLog[];
  TotalRecords: number;
}

// Unified interface for all operations
interface UnifiedOperation {
  id: string;
  operationType: 'quantity' | 'indent' | 'transfer' | 'supplier';
  productName: string;
  partNumber: string;
  barcode: string | null;
  createdOn: string;
  createdBy?: string;
  updatedOn?: string;
  // Quantity specific
  locationName?: string;
  qty?: number;
  operation?: string;
  // Indent specific
  indentNo?: string;
  indentQty?: number;
  projectName?: string;
  status?: string;
  isAsset?: boolean;
  isConsumable?: boolean;
  isInternal?: boolean;
  isExternal?: boolean;
  // Transfer specific
  fromProject?: string;
  toProject?: string;
  inTransit?: number;
  transferred?: number;
  rejected?: number;
  serialNumber?: string | null;
  stnNo?: number;
  // Supplier specific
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

const ProductLogs = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const today = new Date();
  const [startDate, setStartDate] = useState<Date>(today);
  const [endDate, setEndDate] = useState<Date>(today);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [selectedProject, setSelectedProject] = useState<string>("all");
  const [unifiedOperations, setUnifiedOperations] = useState<UnifiedOperation[]>([]);
  const [unifiedLoading, setUnifiedLoading] = useState(false);
  const [unifiedError, setUnifiedError] = useState<string | null>(null);

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Get product ID from location state or URL param
  const productId = location.state?.productId || (id && parseInt(id)) || null;

  // Fetch product data
  useEffect(() => {
    const fetchProduct = async () => {
      if (!productId) {
        setError('No product selected');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000&FilterValue=`,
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

        const productResponse = await response.json();
        
        if (productResponse.status === 0 && Array.isArray(productResponse.data)) {
          const foundProduct = productResponse.data.find((productItem: Product) => productItem.ProductId === productId);
          if (foundProduct) {
            setProduct(foundProduct);
          } else {
            setError('Product not found');
          }
        } else {
          setError(productResponse.message || 'Failed to fetch product data');
        }
      } catch (err) {
        setError('Failed to fetch product. Please try again.');
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId]);

  // Fetch projects data
  useEffect(() => {
    const loadProjects = async () => {
      setProjectsLoading(true);
      try {
        const fetchedProjects = await fetchProjects();
        setProjects(fetchedProjects);
      } catch (err) {
        console.error('Error fetching projects:', err);
        setProjects([]);
      } finally {
        setProjectsLoading(false);
      }
    };

    loadProjects();
  }, []);

  // Fetch all logs for the selected product
  const fetchAllLogs = useCallback(async () => {
    if (!startDate || !endDate || !productId) {
      setUnifiedOperations([]);
      return;
    }

    setUnifiedLoading(true);
    setUnifiedError(null);

    try {
      const startDateStr = format(startDate, 'yyyy-MM-dd');
      const endDateStr = format(endDate, 'yyyy-MM-dd');
      const projectIdParam = selectedProject === 'all' ? '0' : selectedProject;

      // Fetch all four types of logs in parallel
      const [quantityResponse, indentResponse, transferResponse, supplierResponse] = await Promise.all([
        // Quantity Logs
        fetch(`${API_CONFIG.BASE_URL}/api/UpdateQtyLogs?startdate=${startDateStr}&enddate=${endDateStr}&search=&productCode=${productId}&projectId=${projectIdParam}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }),
        // Indent Logs
        fetch(`${API_CONFIG.BASE_URL}/api/ShowIndentLogs?startdate=${startDateStr}&enddate=${endDateStr}&FilterValue=&projectId=${projectIdParam}&productCode=${productId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }),
        // Transfer Logs
        fetch(`${API_CONFIG.BASE_URL}/api/ShowDatatransferLogs?startdate=${startDateStr}&enddate=${endDateStr}&ProjectId=${projectIdParam}&FilterValue=&productCode=${productId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }),
        // Supplier Quantities Logs
        fetch(`${API_CONFIG.BASE_URL}/api/SupplierQuantitiesLogs?startdate=${startDateStr}&enddate=${endDateStr}&FilterValue=&projectId=${projectIdParam}&productCode=${productId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }),
      ]);

      // Parse responses
      const quantityData: ProductQuantityLogsResponse = await quantityResponse.json();
      const indentData: IndentLogsResponse = await indentResponse.json();
      const transferData: TransferLogsResponse = await transferResponse.json();
      const supplierData: SupplierQuantityLogsResponse = await supplierResponse.json();

      const operations: UnifiedOperation[] = [];

      // Add quantity operations
      const quantityLogs = quantityData.status === 0 && Array.isArray(quantityData.data)
        ? quantityData.data
        : Array.isArray(quantityData) ? quantityData : [];
      
      quantityLogs.forEach((log) => {
        operations.push({
          id: `quantity-${log.Id}`,
          operationType: 'quantity',
          productName: log.ProductName,
          partNumber: log.PartNumber,
          barcode: log.Barcode,
          createdOn: log.CreatedOn,
          createdBy: log.CreatedBy,
          locationName: log.LocationName,
          qty: log.Qty,
          operation: log.Operation,
        });
      });

      // Add indent operations
      const indentLogs = indentData.status === 0 && Array.isArray(indentData.data)
        ? indentData.data
        : Array.isArray(indentData) ? indentData : [];
      
      indentLogs.forEach((log) => {
        operations.push({
          id: `indent-${log.Id}`,
          operationType: 'indent',
          productName: log.ProductName,
          partNumber: log.PartNumber,
          barcode: log.Barcode,
          createdOn: log.CreatedOn,
          createdBy: log.CreatedBy,
          indentNo: log.IndentNo,
          indentQty: log.IndentQty,
          projectName: log.ProjectName,
          status: log.Status,
          isAsset: log.IsAsset,
          isConsumable: log.IsConsumable,
          isInternal: log.IsInternal,
          isExternal: log.IsExternal,
        });
      });

      // Add transfer operations
      const transferLogs = transferData.status === 0 && Array.isArray(transferData.data)
        ? transferData.data
        : Array.isArray(transferData) ? transferData : [];
      
      transferLogs.forEach((log) => {
        operations.push({
          id: `transfer-${log.Id}`,
          operationType: 'transfer',
          productName: log.ProductName,
          partNumber: log.PartNumber,
          barcode: log.Barcode,
          createdOn: log.CreatedOn,
          createdBy: log.CreatedBy,
          indentNo: log.IndentNo,
          fromProject: log.FromProjectName,
          toProject: log.ToProjectName,
          inTransit: log.InTransit,
          transferred: log.Transfered,
          rejected: log.Rejected,
          serialNumber: log.SerialNumber,
          stnNo: log.STNNo,
        });
      });

      // Add supplier quantity operations
      const supplierLogs = supplierData.status === 0 && Array.isArray(supplierData.data)
        ? supplierData.data
        : Array.isArray(supplierData) ? supplierData : [];
      
      supplierLogs.forEach((log) => {
        operations.push({
          id: `supplier-${log.Id}`,
          operationType: 'supplier',
          productName: log.ProductName,
          partNumber: log.PartNumber,
          barcode: log.Barcode,
          createdOn: log.CreatedOn,
          updatedOn: log.UpdatedOn,
          supplierQuantity: log.Quantity,
          costOfPurchase: log.CostOfPurchase,
          purchaseGST: log.PurchaseGST,
          hsnCode: log.HSNCode,
          compVal: log.CompVal,
          compUnit: log.CompUnit,
          binLoc: log.BinLoc,
          division: log.Division,
          totalCost: log.TotalCost,
          hasSerialNumber: log.HasSerialNumber,
          supplierID: log.SupplierID,
          supplierInvoiceID: log.SupplierInvoiceID,
          company: log.Company,
        });
      });

      // Sort by created date (newest first)
      operations.sort((a, b) => {
        const dateA = new Date(a.createdOn || a.updatedOn || 0).getTime();
        const dateB = new Date(b.createdOn || b.updatedOn || 0).getTime();
        return dateB - dateA;
      });

      setUnifiedOperations(operations);
    } catch (error) {
      console.error('Error fetching unified logs:', error);
      setUnifiedError(error instanceof Error ? error.message : 'Failed to fetch logs');
      setUnifiedOperations([]);
    } finally {
      setUnifiedLoading(false);
    }
  }, [startDate, endDate, selectedProject, productId]);

  // Fetch logs when dates or project changes
  useEffect(() => {
    if (startDate && endDate && productId) {
      fetchAllLogs();
    } else {
      setUnifiedOperations([]);
    }
  }, [startDate, endDate, selectedProject, productId, fetchAllLogs]);

  const getStatusBadge = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('pending') || status === '0') {
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>;
    } else if (statusLower.includes('completed') || statusLower.includes('transferred') || status === '1') {
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
    } else if (statusLower.includes('rejected')) {
      return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Rejected</Badge>;
    } else if (statusLower.includes('in transit') || statusLower.includes('intransit')) {
      return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">In Transit</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'dd MMM yyyy');
    } catch {
      return dateString;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppBar 
        title="Product Logs"
        subtitle={product ? `Logs for ${product.ProductName}` : "View product activity logs"}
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

      <main className="bg-canvas h-[calc(100vh-120px)] overflow-y-auto">
        <div className="container mx-auto px-4 sm:px-6 py-8">
          {loading && (
            <Card className="p-8">
              <div className="text-center space-y-4">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                <p className="text-muted-foreground">Loading product information...</p>
              </div>
            </Card>
          )}

          {error && !loading && (
            <Card className="p-6 border-destructive/20 bg-destructive/5">
              <div className="text-center space-y-4">
                <p className="text-destructive font-medium">{error}</p>
                <Link to="/products">
                  <Button variant="outline" className="border-destructive/20 text-destructive hover:bg-destructive/10">
                    Back
                  </Button>
                </Link>
              </div>
            </Card>
          )}

          {!loading && !error && product && (
            <div className="space-y-6">
              {/* Product Information Card */}
              <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <ScrollText className="w-5 h-5 mr-2 text-primary" />
                    Product Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">Product Name</Label>
                      <p className="text-lg font-semibold">{product.ProductName}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Part Number</Label>
                      <p className="text-lg font-mono">{product.PartNumber}</p>
                    </div>
                    {product.Barcode && (
                      <div>
                        <Label className="text-sm text-muted-foreground">Barcode</Label>
                        <p className="text-lg font-mono">{product.Barcode}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Date Range Selection Card */}
              <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CalendarIcon className="w-5 h-5 mr-2 text-primary" />
                    Select Date Range
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="project">Project</Label>
                      <Select
                        value={selectedProject}
                        onValueChange={setSelectedProject}
                        disabled={projectsLoading}
                      >
                        <SelectTrigger id="project" className="h-12">
                          <SelectValue placeholder={projectsLoading ? "Loading projects..." : "Select project"} />
                        </SelectTrigger>
                        <SelectContent>
                          {projectsLoading ? (
                            <SelectItem value="loading" disabled>
                              Loading projects...
                            </SelectItem>
                          ) : (
                            <>
                              <SelectItem value="all">All</SelectItem>
                              {projects.length === 0 ? (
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
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="startDate">Start Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="startDate"
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal h-12",
                              !startDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {startDate ? format(startDate, "PPP") : <span>Pick a start date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={startDate}
                            onSelect={setStartDate}
                            initialFocus
                            className={cn("p-3 pointer-events-auto")}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="endDate"
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal h-12",
                              !endDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {endDate ? format(endDate, "PPP") : <span>Pick an end date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={endDate}
                            onSelect={setEndDate}
                            initialFocus
                            className={cn("p-3 pointer-events-auto")}
                            disabled={(date) => {
                              if (startDate) {
                                return date < startDate;
                              }
                              return false;
                            }}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Unified Logs Display Area */}
              <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle>All Operations History</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Showing all operations (Quantity Updates, Indents, Transfers, Supplier Quantities) for the selected product
                  </p>
                </CardHeader>
                <CardContent>
                  {unifiedLoading ? (
                    <div className="text-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary mb-4" />
                      <p className="text-muted-foreground">Loading logs...</p>
                    </div>
                  ) : unifiedError ? (
                    <div className="text-center py-8 text-destructive">
                      <p className="font-medium">{unifiedError}</p>
                    </div>
                  ) : unifiedOperations.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <ScrollText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No logs found for the selected criteria.</p>
                      {(!startDate || !endDate) && (
                        <p className="text-sm mt-2">Please select start date and end date</p>
                      )}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-secondary/30">
                            <TableHead className="min-w-[100px]">Type</TableHead>
                            <TableHead className="min-w-[200px]">Product Name</TableHead>
                            <TableHead className="min-w-[120px]">Part Number</TableHead>
                            <TableHead className="min-w-[100px]">Barcode</TableHead>
                            <TableHead className="min-w-[120px]">Serial Number</TableHead>
                            <TableHead className="min-w-[150px]">Operation Details</TableHead>
                            <TableHead className="min-w-[150px]">Location/Project</TableHead>
                            <TableHead className="min-w-[100px]">Quantity</TableHead>
                            <TableHead className="min-w-[100px]">Status</TableHead>
                            <TableHead className="min-w-[120px]">Created On</TableHead>
                            <TableHead className="min-w-[100px]">Created By</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {unifiedOperations.map((op) => (
                            <TableRow key={op.id} className="hover:bg-secondary/20">
                              <TableCell>
                                {op.operationType === 'quantity' && (
                                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                                    Quantity
                                  </Badge>
                                )}
                                {op.operationType === 'indent' && (
                                  <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                                    Indent
                                  </Badge>
                                )}
                                {op.operationType === 'transfer' && (
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                    Transfer
                                  </Badge>
                                )}
                                {op.operationType === 'supplier' && (
                                  <Badge variant="outline" className="bg-cyan-50 text-cyan-700 border-cyan-200">
                                    Supplier
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="font-medium">{op.productName}</TableCell>
                              <TableCell className="font-mono text-sm">{op.partNumber}</TableCell>
                              <TableCell className="font-mono text-sm">{op.barcode || '-'}</TableCell>
                              <TableCell className="font-mono text-sm">{op.serialNumber || '-'}</TableCell>
                              <TableCell>
                                {op.operationType === 'quantity' && (
                                  <div>
                                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                                      {op.operation}
                                    </Badge>
                                    {op.locationName && (
                                      <p className="text-xs text-muted-foreground mt-1">{op.locationName}</p>
                                    )}
                                  </div>
                                )}
                                {op.operationType === 'indent' && (
                                  <div>
                                    <p className="font-mono text-sm font-medium">{op.indentNo}</p>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {op.isAsset && (
                                        <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                                          Asset
                                        </Badge>
                                      )}
                                      {op.isConsumable && (
                                        <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                                          Consumable
                                        </Badge>
                                      )}
                                      {op.isInternal && (
                                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                                          Internal
                                        </Badge>
                                      )}
                                      {op.isExternal && (
                                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                          External
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                )}
                                {op.operationType === 'transfer' && (
                                  <div>
                                    <p className="font-mono text-sm font-medium">{op.indentNo}</p>
                                    {op.stnNo && (
                                      <p className="text-xs text-muted-foreground mt-1">STN: {op.stnNo}</p>
                                    )}
                                  </div>
                                )}
                                {op.operationType === 'supplier' && (
                                  <div>
                                    <Badge variant="outline" className="bg-cyan-50 text-cyan-700 border-cyan-200 text-xs">
                                      Supplier Qty Update
                                    </Badge>
                                    {op.supplierInvoiceID && (
                                      <p className="text-xs text-muted-foreground mt-1">Invoice ID: {op.supplierInvoiceID}</p>
                                    )}
                                    {op.supplierID && (
                                      <p className="text-xs text-muted-foreground">Supplier ID: {op.supplierID}</p>
                                    )}
                                  </div>
                                )}
                              </TableCell>
                              <TableCell>
                                {op.operationType === 'quantity' && op.locationName && (
                                  <span>{op.locationName}</span>
                                )}
                                {op.operationType === 'indent' && op.projectName && (
                                  <span>{op.projectName}</span>
                                )}
                                {op.operationType === 'transfer' && (
                                  <div className="text-sm">
                                    <p className="text-xs text-muted-foreground">From:</p>
                                    <p>{op.fromProject}</p>
                                    <p className="text-xs text-muted-foreground mt-1">To:</p>
                                    <p>{op.toProject}</p>
                                  </div>
                                )}
                                {op.operationType === 'supplier' && (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                {op.operationType === 'quantity' && op.qty !== undefined && (
                                  <Badge 
                                    variant="outline" 
                                    className={cn(
                                      op.qty > 0 
                                        ? "bg-green-50 text-green-700 border-green-200" 
                                        : "bg-red-50 text-red-700 border-red-200"
                                    )}
                                  >
                                    {op.qty > 0 ? '+' : ''}{op.qty}
                                  </Badge>
                                )}
                                {op.operationType === 'indent' && op.indentQty !== undefined && (
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                    {op.indentQty}
                                  </Badge>
                                )}
                                {op.operationType === 'transfer' && (
                                  <div className="flex flex-col gap-1">
                                    {op.inTransit !== undefined && op.inTransit > 0 && (
                                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                        In Transit: {op.inTransit}
                                      </Badge>
                                    )}
                                    {op.transferred !== undefined && op.transferred > 0 && (
                                      <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                                        Transferred: {op.transferred}
                                      </Badge>
                                    )}
                                    {op.rejected !== undefined && op.rejected > 0 && (
                                      <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                                        Rejected: {op.rejected}
                                      </Badge>
                                    )}
                                  </div>
                                )}
                                {op.operationType === 'supplier' && op.supplierQuantity !== undefined && (
                                  <div className="flex flex-col gap-1">
                                    <Badge variant="outline" className="bg-cyan-50 text-cyan-700 border-cyan-200">
                                      Qty: {op.supplierQuantity}
                                    </Badge>
                                    {op.costOfPurchase !== undefined && (
                                      <p className="text-xs text-muted-foreground">
                                        Cost: ₹{op.costOfPurchase.toFixed(2)}
                                      </p>
                                    )}
                                    {op.totalCost !== undefined && (
                                      <p className="text-xs text-muted-foreground">
                                        Total: ₹{op.totalCost.toFixed(2)}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </TableCell>
                              <TableCell>
                                {op.operationType === 'indent' && op.status && (
                                  getStatusBadge(op.status === '1' ? 'Completed' : op.status === '0' ? 'Pending' : op.status)
                                )}
                                {op.operationType === 'transfer' && (
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                    Active
                                  </Badge>
                                )}
                                {op.operationType === 'quantity' && (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                                {op.operationType === 'supplier' && (
                                  <div className="flex flex-col gap-1">
                                    {op.purchaseGST !== undefined && (
                                      <Badge variant="outline" className="text-xs bg-cyan-50 text-cyan-700 border-cyan-200">
                                        GST: {op.purchaseGST}%
                                      </Badge>
                                    )}
                                    {op.hasSerialNumber && (
                                      <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                                        Has Serial
                                      </Badge>
                                    )}
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="text-sm">
                                {formatDate(op.createdOn || op.updatedOn)}
                              </TableCell>
                              <TableCell>{op.createdBy || '-'}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      {unifiedOperations.length > 0 && (
                        <div className="mt-4 text-sm text-muted-foreground">
                          Total Records: {unifiedOperations.length}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ProductLogs;
