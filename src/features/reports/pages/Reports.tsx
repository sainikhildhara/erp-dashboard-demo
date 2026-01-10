import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Calendar } from "@/shared/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/shared/components/ui/pagination";
import { Package, FileText, Truck, ShoppingCart, Loader2, Building2, User, CalendarIcon, Search, ArrowLeft, Calculator, FileSpreadsheet } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import AppBar from "@/shared/components/AppBar";
import { API_CONFIG, getApiUrl, apiFetch } from "@/shared/config/api";
import { format } from "date-fns";
import { cn } from "@/shared/lib/utils";
import { exportReportsToExcel } from "@/shared/utils/productExport";
import { toast } from "sonner";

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
  CreatedDate?: string;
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

interface ProductsApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Product[];
  TotalRecords: number;
}

interface Indent {
  IndentNo: string;
  IndentNumber: string;
  CreatedOn: string;
  CreatedBy: string;
  Status: string;
  LocationID: number;
  IsAsset: boolean;
  IsConsumable: boolean;
  IsInternal: boolean;
  IsExternal: boolean;
  Company?: string;
  Address?: string;
}

interface TransferProduct {
  InTransit: number;
  Transfered: number;
  Rejected: number;
}

interface Transfer {
  IndentNo: string;
  STNNo: number;
  FromProjectID: number;
  ToProjectID: number;
  TransferDate: string;
  carriedby?: string;
  Products: TransferProduct[];
}

interface Project {
  ProjectId: number;
  ProjectName: string;
}

interface SupplierInvoice {
  ID: number;
  InvDateGen: string;
  InvRefNo: string;
  GRNNo: string;
  PayableAmount: number;
  CompanyName: string;
  SupplierName: string;
  ProjectName: string;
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
  Status: number;
  LastUpdatedDate: string;
  STNNo: number;
  SerialNumber: string | null;
  UnitPrice: number;
  GstPer: number;
  Total: number;
  RejectDump: number;
  InvRef: string;
  IndentNo: string;
  IndentQty: number;
  IsAsset: boolean;
  IsConsumable: boolean;
  IsInternal: boolean;
  IsExternal: boolean;
  Company: string;
  CompanyAddress: string;
  NonReturnable: boolean;
  carriedby: string;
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
  Company: string;
  Address: string;
  CreatedBy: string;
  Status: string;
  OriginName: string;
  OriginLocality: string;
  OriginCompany: string;
  OriginState: string;
  OriginPhone: string;
  OriginGSTIN: string;
  OriginEmail: string;
  OriginBillingAddress: string;
  ShipName: string;
  ShipLocality: string;
  ShipCompany: string;
  ShipState: string;
  ShipPhone: string;
  ShipGSTIN: string;
  ShipEmail: string;
  ShipBillingAddress: string;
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
  id: string; // Unique ID combining type and original ID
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

const Reports = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [indents, setIndents] = useState<Indent[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [supplierInvoices, setSupplierInvoices] = useState<SupplierInvoice[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  
  const [productsLoading, setProductsLoading] = useState(true);
  const [indentsLoading, setIndentsLoading] = useState(true);
  const [transfersLoading, setTransfersLoading] = useState(true);
  const [supplierInvoicesLoading, setSupplierInvoicesLoading] = useState(true);
  
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [projectFilter, setProjectFilter] = useState<string>("All");
  
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'products' | 'costing'>('products');
  
  // Project Costing tab state
  const [costingProjects, setCostingProjects] = useState<Project[]>([]);
  const [costingProducts, setCostingProducts] = useState<Product[]>([]);
  const [costingAllProducts, setCostingAllProducts] = useState<Product[]>([]); // All products for cost calculation
  const [costingSearchQuery, setCostingSearchQuery] = useState<string>("");
  const [costingProjectFilter, setCostingProjectFilter] = useState<string>("All");
  const [costingLoading, setCostingLoading] = useState(false);
  const [costingError, setCostingError] = useState<string | null>(null);
  const [costingCurrentPage, setCostingCurrentPage] = useState(1);
  const [costingTotalRecords, setCostingTotalRecords] = useState(0);
  const costingRecordsPerPage = 100;
  const [productsWithStock, setProductsWithStock] = useState<Product[]>([]);
  const [productsWithStockLoading, setProductsWithStockLoading] = useState(false);
  const [transferLogs, setTransferLogs] = useState<TransferLog[]>([]);
  const [transferLogsLoading, setTransferLogsLoading] = useState(false);
  const [transferLogsError, setTransferLogsError] = useState<string | null>(null);
  
  const [productQuantityLogs, setProductQuantityLogs] = useState<ProductQuantityLog[]>([]);
  const [productQuantityLogsLoading, setProductQuantityLogsLoading] = useState(false);
  const [productQuantityLogsError, setProductQuantityLogsError] = useState<string | null>(null);
  
  const [indentLogs, setIndentLogs] = useState<IndentLog[]>([]);
  const [indentLogsLoading, setIndentLogsLoading] = useState(false);
  const [indentLogsError, setIndentLogsError] = useState<string | null>(null);
  
  const [unifiedOperations, setUnifiedOperations] = useState<UnifiedOperation[]>([]);
  const [unifiedLoading, setUnifiedLoading] = useState(false);
  const [unifiedError, setUnifiedError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch recent products
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setProductsLoading(true);
        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10`,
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

        const productsResponse = await response.json();
        
        if (productsResponse.status === 0 && Array.isArray(productsResponse.data)) {
          setProducts(productsResponse.data.slice(0, 5)); // Get latest 5
        } else {
          setProducts([]);
        }
      } catch (err) {
        console.error('Error fetching products:', err);
        setProducts([]);
      } finally {
        setProductsLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Fetch recent indents
  useEffect(() => {
    const fetchIndents = async () => {
      try {
        setIndentsLoading(true);
        const today = new Date();
        const startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 30); // Last 30 days
        
        const url = `${getApiUrl(API_CONFIG.ENDPOINTS.GET_INDENT_LIST)}?StartDate=${format(startDate, 'yyyy-MM-dd')}&EndDate=${format(today, 'yyyy-MM-dd')}&ProjectId=0`;
        
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            ...API_CONFIG.REQUEST_CONFIG.headers,
            ...getAuthHeaders(),
          },
          mode: API_CONFIG.REQUEST_CONFIG.mode,
          credentials: API_CONFIG.REQUEST_CONFIG.credentials,
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const responseData = await response.json();
        
        let indentsData: Indent[] = [];
        if (responseData.status === 1 && responseData.data && Array.isArray(responseData.data)) {
          indentsData = responseData.data;
        } else if (Array.isArray(responseData)) {
          indentsData = responseData;
        }
        
        // Sort by date and get latest 5
        indentsData.sort((a, b) => {
          const dateA = new Date(a.CreatedOn || 0).getTime();
          const dateB = new Date(b.CreatedOn || 0).getTime();
          return dateB - dateA;
        });
        
        setIndents(indentsData.slice(0, 5));
      } catch (err) {
        console.error('Error fetching indents:', err);
        setIndents([]);
      } finally {
        setIndentsLoading(false);
      }
    };

    fetchIndents();
  }, []);

  // Fetch projects first
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
          }
        );

        if (response.ok) {
          const projectsResponse = await response.json();
          if (projectsResponse.status === 0 && Array.isArray(projectsResponse.data)) {
            setProjects(projectsResponse.data);
          }
        }
      } catch (err) {
        console.error('Error fetching projects:', err);
      }
    };

    fetchProjects();
  }, []);

  // Fetch recent transfers
  useEffect(() => {
    const fetchTransfers = async () => {
      try {
        setTransfersLoading(true);
        const today = new Date();
        const startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 30); // Last 30 days
        
        const url = getApiUrl(`/api/GetTransfers?StartDate=${format(startDate, 'yyyy-MM-dd')}&EndDate=${format(today, 'yyyy-MM-dd')}&FromProjectID=0&ToProjectID=0`);
        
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

        const data: Transfer[] = await response.json();
        
        if (Array.isArray(data)) {
          // Sort by date and get latest 5
          const sortedData = data.sort((a, b) => {
            const dateA = new Date(a.TransferDate || 0).getTime();
            const dateB = new Date(b.TransferDate || 0).getTime();
            return dateB - dateA;
          });
          setTransfers(sortedData.slice(0, 5));
        } else {
          setTransfers([]);
        }
      } catch (error) {
        console.error("Error fetching transfers:", error);
        setTransfers([]);
      } finally {
        setTransfersLoading(false);
      }
    };

    fetchTransfers();
  }, []);

  // Fetch recent supplier invoices
  useEffect(() => {
    const fetchSupplierInvoices = async () => {
      try {
        setSupplierInvoicesLoading(true);
        // Fetch all suppliers first, then get invoices for the first one
        const suppliersResponse = await apiFetch(
          getApiUrl(API_CONFIG.ENDPOINTS.SUPPLIERS)
        );
        
        if (!suppliersResponse.ok) {
          throw new Error(`HTTP error! status: ${suppliersResponse.status}`);
        }

        const suppliersData = await suppliersResponse.json();
        
        if (suppliersData.status === 0 && Array.isArray(suppliersData.data) && suppliersData.data.length > 0) {
          // Get invoices for the first supplier as a sample
          const firstSupplierId = suppliersData.data[0].ID;
          
          const invoicesResponse = await apiFetch(
            getApiUrl(`${API_CONFIG.ENDPOINTS.GET_SUPPLIER_INVOICES}?supplierId=${firstSupplierId}`)
          );
          
          if (invoicesResponse.ok) {
            const invoicesData = await invoicesResponse.json();
            
            if (invoicesData.status === 0 && Array.isArray(invoicesData.data)) {
              // Sort by date and get latest 5
              const sortedInvoices = invoicesData.data.sort((a: SupplierInvoice, b: SupplierInvoice) => {
                const dateA = new Date(a.InvDateGen || 0).getTime();
                const dateB = new Date(b.InvDateGen || 0).getTime();
                return dateB - dateA;
              });
              setSupplierInvoices(sortedInvoices.slice(0, 5));
            } else {
              setSupplierInvoices([]);
            }
          } else {
            setSupplierInvoices([]);
          }
        } else {
          setSupplierInvoices([]);
        }
      } catch (error) {
        console.error('Error fetching supplier invoices:', error);
        setSupplierInvoices([]);
      } finally {
        setSupplierInvoicesLoading(false);
      }
    };

    fetchSupplierInvoices();
  }, []);

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'dd MMM yyyy');
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getProjectName = (projectId: number): string => {
    const project = projects.find(p => p.ProjectId === projectId);
    return project ? project.ProjectName : `Project ${projectId}`;
  };

  const getTransferStatus = (transfer: Transfer): string => {
    if (!transfer.Products || transfer.Products.length === 0) {
      return 'Unknown';
    }
    
    // Check all products to determine overall status
    let hasInTransit = false;
    let hasTransferred = false;
    let hasRejected = false;
    
    transfer.Products.forEach(product => {
      if (product.InTransit > 0) hasInTransit = true;
      if (product.Transfered > 0) hasTransferred = true;
      if (product.Rejected > 0) hasRejected = true;
    });
    
    if (hasInTransit) return 'In Transit';
    if (hasTransferred && !hasInTransit && !hasRejected) return 'Transferred';
    if (hasRejected) return 'Rejected';
    return 'Pending';
  };

  const getStatusBadge = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('pending')) {
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>;
    } else if (statusLower.includes('completed') || statusLower.includes('transferred')) {
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
    } else if (statusLower.includes('rejected')) {
      return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Rejected</Badge>;
    } else if (statusLower.includes('in transit') || statusLower.includes('intransit')) {
      return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">In Transit</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  // Fetch transfer logs
  const fetchTransferLogs = useCallback(async () => {
    if (!startDate || !endDate) {
      setTransferLogsError("Please select both start date and end date");
      return;
    }

    setTransferLogsLoading(true);
    setTransferLogsError(null);

    try {
      const startDateStr = format(startDate, 'yyyy-MM-dd');
      const endDateStr = format(endDate, 'yyyy-MM-dd');
      const filterValue = searchQuery.trim() || '';
      
      const url = `${API_CONFIG.BASE_URL}/api/ShowDatatransferLogs?startdate=${startDateStr}&enddate=${endDateStr}&FilterValue=${encodeURIComponent(filterValue)}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: TransferLogsResponse = await response.json();
      
      if (data.status === 0 && Array.isArray(data.data)) {
        setTransferLogs(data.data);
      } else if (Array.isArray(data)) {
        // Handle case where API returns array directly
        setTransferLogs(data);
      } else {
        setTransferLogs([]);
      }
    } catch (error) {
      console.error('Error fetching transfer logs:', error);
      setTransferLogsError(error instanceof Error ? error.message : 'Failed to fetch transfer logs');
      setTransferLogs([]);
    } finally {
      setTransferLogsLoading(false);
    }
  }, [startDate, endDate, searchQuery]);

  // Fetch product quantity logs
  const fetchProductQuantityLogs = useCallback(async () => {
    if (!startDate || !endDate) {
      setProductQuantityLogsError("Please select both start date and end date");
      return;
    }

    setProductQuantityLogsLoading(true);
    setProductQuantityLogsError(null);

    try {
      const startDateStr = format(startDate, 'yyyy-MM-dd');
      const endDateStr = format(endDate, 'yyyy-MM-dd');
      const searchValue = searchQuery.trim() || '';
      const productCode = ''; // Keep it empty as per requirements
      
      const url = `${API_CONFIG.BASE_URL}/api/UpdateQtyLogs?startdate=${startDateStr}&enddate=${endDateStr}&search=${encodeURIComponent(searchValue)}&productCode=${productCode}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: ProductQuantityLogsResponse = await response.json();
      
      if (data.status === 0 && Array.isArray(data.data)) {
        setProductQuantityLogs(data.data);
      } else if (Array.isArray(data)) {
        // Handle case where API returns array directly
        setProductQuantityLogs(data);
      } else {
        setProductQuantityLogs([]);
      }
    } catch (error) {
      console.error('Error fetching product quantity logs:', error);
      setProductQuantityLogsError(error instanceof Error ? error.message : 'Failed to fetch product quantity logs');
      setProductQuantityLogs([]);
    } finally {
      setProductQuantityLogsLoading(false);
    }
  }, [startDate, endDate, searchQuery]);

  // Fetch indent logs
  const fetchIndentLogs = useCallback(async () => {
    if (!startDate || !endDate) {
      setIndentLogsError("Please select both start date and end date");
      return;
    }

    setIndentLogsLoading(true);
    setIndentLogsError(null);

    try {
      const startDateStr = format(startDate, 'yyyy-MM-dd');
      const endDateStr = format(endDate, 'yyyy-MM-dd');
      const filterValue = searchQuery.trim() || '';
      
      const url = `${API_CONFIG.BASE_URL}/api/ShowIndentLogs?startdate=${startDateStr}&enddate=${endDateStr}&FilterValue=${encodeURIComponent(filterValue)}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: IndentLogsResponse = await response.json();
      
      if (data.status === 0 && Array.isArray(data.data)) {
        setIndentLogs(data.data);
      } else if (Array.isArray(data)) {
        // Handle case where API returns array directly
        setIndentLogs(data);
      } else {
        setIndentLogs([]);
      }
    } catch (error) {
      console.error('Error fetching indent logs:', error);
      setIndentLogsError(error instanceof Error ? error.message : 'Failed to fetch indent logs');
      setIndentLogs([]);
    } finally {
      setIndentLogsLoading(false);
    }
  }, [startDate, endDate, searchQuery]);

  // Handle card click
  const handleCardClick = (cardType: string) => {
    if (cardType === 'transfers') {
      setSelectedCard(selectedCard === 'transfers' ? null : 'transfers');
      if (selectedCard !== 'transfers' && startDate && endDate) {
        fetchTransferLogs();
      }
    } else if (cardType === 'products') {
      setSelectedCard(selectedCard === 'products' ? null : 'products');
      if (selectedCard !== 'products' && startDate && endDate) {
        fetchProductQuantityLogs();
      }
    } else if (cardType === 'indents') {
      setSelectedCard(selectedCard === 'indents' ? null : 'indents');
      if (selectedCard !== 'indents' && startDate && endDate) {
        fetchIndentLogs();
      }
    }
  };

  // Fetch all reports and combine into unified table
  const fetchAllReports = useCallback(async () => {
    if (!startDate || !endDate) {
      setUnifiedError("Please select both start date and end date");
      return;
    }

    setUnifiedLoading(true);
    setUnifiedError(null);

    try {
      const startDateStr = format(startDate, 'yyyy-MM-dd');
      const endDateStr = format(endDate, 'yyyy-MM-dd');
      const searchValue = searchQuery.trim() || '';
      const filterValue = searchValue;
      
      // Get project ID from project filter
      // If "All Projects" is selected, use 0, otherwise find the project ID
      const selectedProject = projects.find(p => p.ProjectName === projectFilter);
      const projectId = projectFilter === "All" || !selectedProject ? 0 : selectedProject.ProjectId;
      
      // Call all four APIs in parallel
      const [quantityResponse, indentResponse, transferResponse, supplierResponse] = await Promise.all([
        // Products Quantities History
        apiFetch(`${API_CONFIG.BASE_URL}/api/UpdateQtyLogs?startdate=${startDateStr}&enddate=${endDateStr}&search=${encodeURIComponent(searchValue)}&productCode=&projectId=${projectId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }),
        // Indents History
        apiFetch(`${API_CONFIG.BASE_URL}/api/ShowIndentLogs?startdate=${startDateStr}&enddate=${endDateStr}&FilterValue=${encodeURIComponent(filterValue)}&projectId=${projectId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }),
        // Transfers History
        apiFetch(`${API_CONFIG.BASE_URL}/api/ShowDatatransferLogs?startdate=${startDateStr}&enddate=${endDateStr}&ProjectId=${projectId}&FilterValue=${encodeURIComponent(filterValue)}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }),
        // Supplier Quantities History (removed - no longer needed)
        apiFetch(`${API_CONFIG.BASE_URL}/api/SupplierQuantitiesLogs?startdate=${startDateStr}&enddate=${endDateStr}&FilterValue=${encodeURIComponent(filterValue)}&projectId=${projectId}`, {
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

      // Combine all operations into unified format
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
      console.error('Error fetching unified reports:', error);
      setUnifiedError(error instanceof Error ? error.message : 'Failed to fetch reports');
      setUnifiedOperations([]);
    } finally {
      setUnifiedLoading(false);
    }
  }, [startDate, endDate, searchQuery, projectFilter, projects]);

  // Auto-fetch all reports when dates or search change
  useEffect(() => {
    if (startDate && endDate) {
      fetchAllReports();
    }
  }, [startDate, endDate, searchQuery, fetchAllReports]);

  // Fetch projects for Project Costing tab
  useEffect(() => {
    const fetchCostingProjects = async () => {
      try {
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });

        if (response.ok) {
          const projectsApiResponse = await response.json();
          console.log('Projects API response:', projectsApiResponse);
          if (projectsApiResponse.status === 0 && Array.isArray(projectsApiResponse.data)) {
            // Get all projects, including inactive ones if needed
            // Don't filter - show all projects from API
            const allProjects = projectsApiResponse.data;
            setCostingProjects(allProjects);
            console.log('Fetched projects for costing:', allProjects.length, allProjects.map(projectItem => projectItem.ProjectName));
          } else {
            console.warn('Unexpected projects response format:', projectsApiResponse);
            setCostingProjects([]);
          }
        } else {
          console.error('Failed to fetch projects:', response.status, response.statusText);
          const errorText = await response.text();
          console.error('Error response:', errorText);
        }
      } catch (error) {
        console.error('Error fetching projects for costing:', error);
        setCostingProjects([]);
      }
    };

    fetchCostingProjects();
  }, []);

  // Fetch products for Project Costing tab
  useEffect(() => {
    const fetchCostingProducts = async () => {
      try {
        setCostingLoading(true);
        setCostingError(null);
        
        // Get the project ID for the selected project
        const selectedProject = costingProjects.find(p => p.ProjectName === costingProjectFilter);
        const projectIdParam = costingProjectFilter === "All" || !selectedProject 
          ? '' 
          : `&ProjectID=${selectedProject.ProjectId}`;
        
        // If there's a search query, fetch more records for client-side filtering by ProductName, PartNumber, and Barcode
        // Otherwise, use normal server-side pagination
        const hasSearchQuery = costingSearchQuery.trim().length > 0;
        const maxRecords = hasSearchQuery ? 10000 : costingRecordsPerPage;
        const pageStart = hasSearchQuery ? 0 : (costingCurrentPage - 1) * costingRecordsPerPage;
        
        // Fetch products for display (paginated)
        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=${pageStart}&MaxRecords=${maxRecords}${projectIdParam}`,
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

        const data: ProductsApiResponse = await response.json();
        
        if (data.status === 0) {
          setCostingProducts(data.data || []);
          // When searching, we fetch more records and use filtered count for pagination
          // When not searching, use the API's TotalRecords for server-side pagination
          setCostingTotalRecords(data.TotalRecords || (data.data?.length || 0));
          
          // Fetch ALL products for cost calculation (not paginated)
          if (costingProjectFilter !== "All") {
            const allProductsResponse = await fetch(
              `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000${projectIdParam}`,
              {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                  ...getAuthHeaders(),
                },
              }
            );
            
            if (allProductsResponse.ok) {
              const allProductsData: ProductsApiResponse = await allProductsResponse.json();
              if (allProductsData.status === 0) {
                // DEBUG: Log API response to verify project-specific quantities
                console.log(`[API Debug] Project Filter: "${costingProjectFilter}"`);
                console.log(`[API Debug] ProjectID Param: ${projectIdParam}`);
                console.log(`[API Debug] API URL: ${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000${projectIdParam}`);
                console.log(`[API Debug] Total Products Returned: ${allProductsData.data?.length || 0}`);
                
                // Check first 5 products to see their Available values
                if (allProductsData.data && allProductsData.data.length > 0) {
                  console.log(`[API Debug] Sample Products from API (first 5):`);
                  allProductsData.data.slice(0, 5).forEach((product, idx) => {
                    console.log(`  Product ${idx + 1}: ${product.ProductName}`);
                    console.log(`    ProductId: ${product.ProductId}`);
                    console.log(`    ProjectId: ${product.ProjectId}`);
                    console.log(`    ProjectName: ${product.ProjectName}`);
                    console.log(`    Available: ${product.Available}`);
                    console.log(`    CostOfPurchase: ${product.CostOfPurchase}`);
                  });
                }
                
                setCostingAllProducts(allProductsData.data || []);
              }
            }
          } else {
            // For "All", fetch all products without project filter
            const allProductsResponse = await fetch(
              `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000`,
              {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                  ...getAuthHeaders(),
                },
              }
            );
            
            if (allProductsResponse.ok) {
              const allProductsData: ProductsApiResponse = await allProductsResponse.json();
              if (allProductsData.status === 0) {
                setCostingAllProducts(allProductsData.data || []);
              }
            }
          }
        } else {
          setCostingError(data.message || 'Failed to fetch products');
          setCostingProducts([]);
          setCostingAllProducts([]);
          setCostingTotalRecords(0);
        }
      } catch (err) {
        setCostingError('Failed to fetch products. Please try again.');
        console.error('Error fetching costing products:', err);
        setCostingProducts([]);
        setCostingTotalRecords(0);
      } finally {
        setCostingLoading(false);
      }
    };

    // Only fetch if projects are loaded (for project filter to work correctly)
    if (costingProjects.length > 0 || costingProjectFilter === "All") {
      // Debounce the API call to avoid too many requests
      const timeoutId = setTimeout(() => {
        fetchCostingProducts();
      }, 300);

      return () => clearTimeout(timeoutId);
    }
  }, [costingSearchQuery, costingProjectFilter, costingCurrentPage, costingProjects]);

  // Reset to page 1 when search query or project filter changes for costing tab
  useEffect(() => {
    setCostingCurrentPage(1);
  }, [costingSearchQuery, costingProjectFilter]);

  // Calculate and log TotalCost for specific projects
  useEffect(() => {
    const calculateProjectTotalCost = async (projectName: string) => {
      const project = costingProjects.find(p => p.ProjectName === projectName);
      if (!project) {
        console.log(`[TotalCost Analysis] Project "${projectName}" not found`);
        return;
      }

      try {
        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000&ProjectID=${project.ProjectId}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
          }
        );

        if (!response.ok) {
          console.error(`[TotalCost Analysis] Failed to fetch products for "${projectName}"`);
          return;
        }

        const data: ProductsApiResponse = await response.json();
        
        if (data.status === 0 && Array.isArray(data.data)) {
          const products = data.data || [];
          const totalCost = products.reduce((sum, product) => {
            const unitCostIncludingGST = product.CostOfPurchase + (product.CostOfPurchase * (product.PurchaseGST || 0) / 100);
            const quantityAvailable = Math.max(0, product.Available || 0);
            const productCost = unitCostIncludingGST * quantityAvailable;
            return sum + productCost;
          }, 0);

          console.log(`[TotalCost Analysis] ==========================================`);
          console.log(`[TotalCost Analysis] Project: "${projectName}"`);
          console.log(`[TotalCost Analysis] Project ID: ${project.ProjectId}`);
          console.log(`[TotalCost Analysis] Budget: ${formatCurrency(project.ProjectBudget || 0)}`);
          console.log(`[TotalCost Analysis] Total Products: ${products.length}`);
          console.log(`[TotalCost Analysis] TotalCostOfProducts: ${formatCurrency(totalCost)}`);
          console.log(`[TotalCost Analysis] Remaining: ${formatCurrency((project.ProjectBudget || 0) - totalCost)}`);
          console.log(`[TotalCost Analysis] ==========================================`);
        }
      } catch (error) {
        console.error(`[TotalCost Analysis] Error calculating for "${projectName}":`, error);
      }
    };

    // Calculate for specific projects when projects are loaded
    if (costingProjects.length > 0) {
      const projectsToAnalyze = ["HP12390", "hyderabad", "Inventory Vault", "Project", "super"];
      projectsToAnalyze.forEach(projectName => {
        calculateProjectTotalCost(projectName);
      });
    }
  }, [costingProjects]);

  // Get products with Available > 0 for selected project
  useEffect(() => {
    const getProductsWithStock = async () => {
      // Only fetch if a specific project is selected (not "All")
      if (costingProjectFilter === "All" || !costingProjects.length) {
        setProductsWithStock([]);
        return;
      }

      const project = costingProjects.find(p => p.ProjectName === costingProjectFilter);
      if (!project) {
        setProductsWithStock([]);
        return;
      }

      try {
        setProductsWithStockLoading(true);
        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=0&MaxRecords=10000&ProjectID=${project.ProjectId}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
          }
        );

        if (!response.ok) {
          console.error(`[Products With Stock] Failed to fetch products for "${costingProjectFilter}"`);
          setProductsWithStock([]);
          return;
        }

        const data: ProductsApiResponse = await response.json();
        
        if (data.status === 0 && Array.isArray(data.data)) {
          const allProducts = data.data || [];
          // Filter products where Available > 0
          const filteredProducts = allProducts.filter(product => (product.Available || 0) > 0);
          
          // Store in state for UI display
          setProductsWithStock(filteredProducts);
          
          console.log(`[Products With Stock] ==========================================`);
          console.log(`[Products With Stock] Project: "${costingProjectFilter}"`);
          console.log(`[Products With Stock] Total Products: ${allProducts.length}`);
          console.log(`[Products With Stock] Products with Available > 0: ${filteredProducts.length}`);
          console.log(`[Products With Stock] ==========================================`);
          console.log(`[Products With Stock] LIST OF PRODUCTS WITH AVAILABLE > 0:`);
          console.table(filteredProducts.map(product => ({
            'Product Name': product.ProductName,
            'Part Number': product.PartNumber,
            'Barcode': product.Barcode || 'N/A',
            'Available': product.Available,
            'Cost': formatCurrency(product.CostOfPurchase),
            'GST %': `${product.PurchaseGST}%`,
            'HSN Code': product.HSNCode,
            'Bin Location': product.BinLocation,
            'Division': product.Division,
            'Category': product.CategoryName || 'N/A',
            'Type': product.IsAsset ? 'Asset' : product.IsConsumable ? 'Consumable' : 'N/A'
          })));
          
          // Also log as array for easy copy
          console.log(`[Products With Stock] Products Array:`, filteredProducts);
          console.log(`[Products With Stock] ==========================================`);
        } else {
          setProductsWithStock([]);
        }
      } catch (error) {
        console.error(`[Products With Stock] Error fetching products:`, error);
        setProductsWithStock([]);
      } finally {
        setProductsWithStockLoading(false);
      }
    };

    // Fetch when project filter changes and projects are loaded
    if (costingProjects.length > 0) {
      getProductsWithStock();
    }
  }, [costingProjectFilter, costingProjects]);

  // Filter products for costing tab (client-side filtering when searching)
  const hasCostingSearchQuery = costingSearchQuery.trim().length > 0;
  
  const filteredCostingProducts = hasCostingSearchQuery
    ? costingProducts.filter((product) => {
        const query = costingSearchQuery.trim().toLowerCase();
        const productName = (product.ProductName || '').toLowerCase();
        const partNumber = (product.PartNumber || '').toLowerCase();
        const barcode = (product.Barcode || '').toLowerCase();
        
        return (
          productName.includes(query) ||
          partNumber.includes(query) ||
          barcode.includes(query)
        );
      })
    : costingProducts;

  // Pagination calculations for costing tab
  const filteredCostingTotalRecords = hasCostingSearchQuery ? filteredCostingProducts.length : costingTotalRecords;
  const costingTotalPages = Math.ceil(filteredCostingTotalRecords / costingRecordsPerPage);
  
  // Apply pagination to filtered products only when searching
  const paginatedCostingProducts = hasCostingSearchQuery
    ? filteredCostingProducts.slice(
        (costingCurrentPage - 1) * costingRecordsPerPage,
        costingCurrentPage * costingRecordsPerPage
      )
    : filteredCostingProducts; // When not searching, products are already paginated from server

  // Generate page numbers for costing tab
  const getCostingPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxPagesToShow = 7;
    
    if (costingTotalPages <= maxPagesToShow) {
      for (let i = 1; i <= costingTotalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      
      if (costingCurrentPage <= 3) {
        for (let i = 2; i <= 5; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(costingTotalPages);
      } else if (costingCurrentPage >= costingTotalPages - 2) {
        pages.push('ellipsis');
        for (let i = costingTotalPages - 4; i <= costingTotalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push('ellipsis');
        for (let i = costingCurrentPage - 1; i <= costingCurrentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(costingTotalPages);
      }
    }
    
    return pages;
  };

  const handleCostingPageChange = (page: number) => {
    if (page >= 1 && page <= costingTotalPages) {
      setCostingCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Export Reports to Excel handler
  const handleExportReportsToExcel = async () => {
    try {
      if (unifiedOperations.length === 0) {
        toast.error('No data to export. Please load reports first.');
        return;
      }

      setIsExporting(true);
      
      // Export the currently loaded unified operations
      await exportReportsToExcel(
        unifiedOperations as any,
        {
          searchQuery,
          projectFilter,
          startDate,
          endDate,
        }
      );

      toast.success('Reports exported to Excel successfully!');
    } catch (error) {
      console.error('Error exporting reports to Excel:', error);
      toast.error('Failed to export reports to Excel. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppBar 
        title="REPORTS"
        subtitle="View history and analytics across all modules"
        showLogo={false}
        backButton={
          <Link to="/">
            <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        }
      />

        <main className="bg-canvas min-h-[calc(100vh-200px)]">
          <div className="container mx-auto px-4 sm:px-6 py-8">
            {/* Tab Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {/* Products History Card */}
              <Card 
                className={`border-border/50 bg-white/50 backdrop-blur-sm cursor-pointer transition-all hover:shadow-lg ${
                  activeTab === 'products' ? 'ring-2 ring-primary shadow-lg' : ''
                }`}
                onClick={() => setActiveTab('products')}
              >
                <CardHeader className="pb-2 pt-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                      activeTab === 'products' ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary'
                    }`}>
                      <Package className="w-3 h-3" />
                    </div>
                    <CardTitle className="text-xs font-semibold">Products History</CardTitle>
                  </div>
                </CardHeader>
              </Card>

              {/* Project Costing Card */}
              <Card 
                className={`border-border/50 bg-white/50 backdrop-blur-sm cursor-pointer transition-all hover:shadow-lg ${
                  activeTab === 'costing' ? 'ring-2 ring-primary shadow-lg' : ''
                }`}
                onClick={() => setActiveTab('costing')}
              >
                <CardHeader className="pb-2 pt-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                      activeTab === 'costing' ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary'
                    }`}>
                      <Calculator className="w-3 h-3" />
                    </div>
                    <CardTitle className="text-xs font-semibold">Project Costing</CardTitle>
                  </div>
                </CardHeader>
              </Card>
            </div>

          {/* Products History Tab Content */}
          {activeTab === 'products' && (
            <>
              {/* Date Pickers and Search Section */}
              <Card className="mt-6 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">Filters</CardTitle>
                </CardHeader>
                 <CardContent>
                   <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                     {/* Search Box */}
                     <div className="space-y-2">
                       <Label htmlFor="search">Search Product</Label>
                       <div className="relative">
                         <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                         <Input
                           id="search"
                           placeholder="Search by name, part number, or barcode"
                           value={searchQuery}
                           onChange={(e) => setSearchQuery(e.target.value)}
                           className="pl-9"
                         />
                       </div>
                     </div>

                     {/* Project Filter Dropdown */}
                     <div className="space-y-2">
                       <Label htmlFor="projectFilter">Project</Label>
                       <Select
                         value={projectFilter}
                         onValueChange={(value) => setProjectFilter(value)}
                       >
                         <SelectTrigger id="projectFilter">
                           <SelectValue placeholder="Select Project" />
                         </SelectTrigger>
                         <SelectContent className="max-h-[300px]">
                           <SelectItem value="All">All Projects</SelectItem>
                           {projects.map((project) => (
                             <SelectItem key={project.ProjectId} value={project.ProjectName}>
                               {project.ProjectName}
                             </SelectItem>
                           ))}
                         </SelectContent>
                       </Select>
                     </div>

                    {/* Start Date Picker */}
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Start Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="startDate"
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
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
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    {/* End Date Picker */}
                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="endDate"
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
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
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Unified Operations Table */}
              <Card className="mt-6 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardHeader className="pb-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <CardTitle className="text-lg font-semibold">All Operations History</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Showing all operations (Quantity Updates, Indents, Transfers, Supplier Quantities) for the selected product and date range
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExportReportsToExcel}
                      disabled={isExporting || unifiedLoading || unifiedOperations.length === 0}
                      className="h-10"
                    >
                      {isExporting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Exporting...
                        </>
                      ) : (
                        <>
                          <FileSpreadsheet className="w-4 h-4 mr-2" />
                          Export to Excel
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
              {unifiedLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground mr-2" />
                  <span className="text-muted-foreground">Loading all operations...</span>
                </div>
              ) : unifiedError ? (
                <div className="text-center py-8 text-destructive">
                  <p>{unifiedError}</p>
                </div>
              ) : unifiedOperations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No operations found</p>
                  {(!startDate || !endDate) && (
                    <p className="text-sm mt-2">Please select start date and end date to view operations</p>
                  )}
                  {startDate && endDate && !searchQuery && (
                    <p className="text-sm mt-2">Enter a product name, part number, or barcode to search</p>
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
            </>
          )}

          {/* Project Costing Tab Content */}
          {activeTab === 'costing' && (
            <>
              {/* Search and Filter Section */}
              <Card className="mt-6 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">Filters</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col sm:flex-row gap-4 items-center">
                    {/* Search Box */}
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        placeholder="Search by product name, part number, or barcode..."
                        value={costingSearchQuery}
                        onChange={(e) => setCostingSearchQuery(e.target.value)}
                        className="pl-10 h-12 shadow-sm bg-background"
                      />
                    </div>
                    
                    {/* Project Filter Dropdown */}
                    <div className="w-full sm:w-64">
                      <Select
                        value={costingProjectFilter}
                        onValueChange={(value) => setCostingProjectFilter(value)}
                      >
                        <SelectTrigger className="h-12 shadow-sm bg-background">
                          <SelectValue placeholder="Select Project" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px]">
                          <SelectItem value="All">All</SelectItem>
                          {costingProjects.map((project) => (
                            <SelectItem key={project.ProjectId} value={project.ProjectName}>
                              {project.ProjectName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Project Budget Display */}
                    {(() => {
                      let budgetAmount = 0;
                      let budgetLabel = "Budget:";
                      
                      if (costingProjectFilter === "All") {
                        // Calculate total budget of all projects - sum all project budgets
                        budgetAmount = costingProjects.reduce((sum, project) => {
                          const projectBudget = project.ProjectBudget || 0;
                          return sum + projectBudget;
                        }, 0);
                        budgetLabel = "Total Budget:";
                      } else {
                        // Get budget of selected project
                        const selectedProject = costingProjects.find(p => p.ProjectName === costingProjectFilter);
                        if (selectedProject) {
                          budgetAmount = selectedProject.ProjectBudget || 0;
                        }
                      }
                      
                      return (
                        <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-lg border border-primary/20 whitespace-nowrap">
                          <span className="text-sm font-medium text-foreground">{budgetLabel}</span>
                          <span className="text-sm font-semibold text-primary">
                            {formatCurrency(budgetAmount)}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Remaining Budget Display */}
                    {(() => {
                      let budgetAmount = 0;
                      let remainingLabel = "Remaining:";
                      
                      if (costingProjectFilter === "All") {
                        // Calculate total budget of all projects
                        budgetAmount = costingProjects.reduce((sum, project) => sum + (project.ProjectBudget || 0), 0);
                        remainingLabel = "Total Remaining:";
                      } else {
                        // Get budget of selected project
                        const selectedProject = costingProjects.find(p => p.ProjectName === costingProjectFilter);
                        if (selectedProject) {
                          budgetAmount = selectedProject.ProjectBudget || 0;
                        }
                      }
                      
                      // Calculate TotalCostOfProductsInProject using EXACT formula:
                      // STEP 1: For every product, calculate ProductCost = (UnitCostIncludingGST) × (QuantityAvailableInThisProject)
                      // Where UnitCostIncludingGST = unit_cost + (unit_cost × GST%/100)
                      // STEP 2: Sum all product costs
                      // NOTE: Only count positive quantities - negative stock doesn't reduce cost
                      const totalCostOfProducts = costingAllProducts.reduce((sum, product) => {
                        // UnitCostIncludingGST = CostOfPurchase + (CostOfPurchase × PurchaseGST/100)
                        const unitCostIncludingGST = product.CostOfPurchase + (product.CostOfPurchase * (product.PurchaseGST || 0) / 100);
                        
                        // ProductCost = UnitCostIncludingGST × QuantityAvailableInThisProject
                        // Use Math.max(0, Available) to ensure we don't have negative costs from negative stock
                        const quantityAvailable = Math.max(0, product.Available || 0);
                        const productCost = unitCostIncludingGST * quantityAvailable;
                        
                        return sum + productCost;
                      }, 0);
                      
                      // STEP 3: Remaining = ProjectBudget - TotalCostOfProductsInProject
                      const remainingAmount = budgetAmount - totalCostOfProducts;
                      
                      // Debug logging for TotalCost calculation
                      if (costingProjectFilter !== "All") {
                        console.log(`[Project Costing] Project: "${costingProjectFilter}"`);
                        console.log(`[Project Costing] Budget: ${formatCurrency(budgetAmount)}`);
                        console.log(`[Project Costing] Total Products: ${costingAllProducts.length}`);
                        console.log(`[Project Costing] TotalCostOfProducts: ${formatCurrency(totalCostOfProducts)}`);
                        console.log(`[Project Costing] Remaining: ${formatCurrency(remainingAmount)}`);
                        
                        // Log calculation breakdown for first few products
                        if (costingAllProducts.length > 0) {
                          console.log(`[Project Costing] Sample Product Calculations (first 5):`);
                          costingAllProducts.slice(0, 5).forEach((product, index) => {
                            const unitCostIncludingGST = product.CostOfPurchase + (product.CostOfPurchase * (product.PurchaseGST || 0) / 100);
                            const quantityAvailable = Math.max(0, product.Available || 0);
                            const productCost = unitCostIncludingGST * quantityAvailable;
                            console.log(`  Product ${index + 1}: ${product.ProductName}`);
                            console.log(`    CostOfPurchase: ₹${product.CostOfPurchase}, GST: ${product.PurchaseGST}%`);
                            console.log(`    UnitCostIncludingGST: ₹${unitCostIncludingGST.toFixed(2)}`);
                            console.log(`    Available: ${product.Available} (using: ${quantityAvailable})`);
                            console.log(`    ProductCost: ₹${productCost.toFixed(2)}`);
                          });
                        }
                      }
                      
                      return (
                        <div className="flex items-center gap-2 px-4 py-2 bg-secondary/10 rounded-lg border border-secondary/20 whitespace-nowrap">
                          <span className="text-sm font-medium text-foreground">{remainingLabel}</span>
                          <span className={cn(
                            "text-sm font-semibold",
                            remainingAmount >= 0 ? "text-green-600" : "text-red-600"
                          )}>
                            {formatCurrency(remainingAmount)}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </CardContent>
              </Card>

              {/* Loading State */}
              {costingLoading && (
                <Card className="mt-6 p-8 border-border/50 bg-white/50 backdrop-blur-sm">
                  <div className="text-center space-y-4">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                    <p className="text-muted-foreground">Loading products...</p>
                  </div>
                </Card>
              )}

              {/* Error State */}
              {costingError && !costingLoading && (
                <Card className="mt-6 p-6 border-destructive/20 bg-destructive/5 border-border/50 bg-white/50 backdrop-blur-sm">
                  <div className="text-center space-y-4">
                    <p className="text-destructive font-medium">{costingError}</p>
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

              {/* Products with Stock > 0 for Selected Project */}
              {costingProjectFilter !== "All" && (
                <Card className="mt-6 border-border/50 bg-white/50 backdrop-blur-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">{costingProjectFilter} - Products with Available &gt; 0</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      List of products in {costingProjectFilter} project with quantity/available greater than 0
                    </p>
                  </CardHeader>
                  <CardContent>
                    {productsWithStockLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mr-2" />
                        <span className="text-muted-foreground">Loading products with stock...</span>
                      </div>
                    ) : productsWithStock.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
                        <p>No products with Available &gt; 0 found for this project</p>
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-secondary/30">
                                <TableHead className="min-w-[200px]">Product Name</TableHead>
                                <TableHead className="min-w-[120px]">Part Number</TableHead>
                                <TableHead className="min-w-[120px]">Barcode</TableHead>
                                <TableHead className="min-w-[100px]">Available</TableHead>
                                <TableHead className="min-w-[100px]">Cost</TableHead>
                                <TableHead className="min-w-[100px]">Purchase GST</TableHead>
                                <TableHead className="min-w-[100px]">HSN Code</TableHead>
                                <TableHead className="min-w-[100px]">Bin Location</TableHead>
                                <TableHead className="min-w-[100px]">Division</TableHead>
                                <TableHead className="min-w-[100px]">Category</TableHead>
                                <TableHead className="min-w-[100px]">Type</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {productsWithStock.map((product) => (
                                <TableRow key={product.ProductId} className="hover:bg-secondary/20">
                                  <TableCell className="font-medium">{product.ProductName}</TableCell>
                                  <TableCell className="font-mono text-sm">{product.PartNumber}</TableCell>
                                  <TableCell className="font-mono text-sm">{product.Barcode || 'N/A'}</TableCell>
                                  <TableCell className="font-semibold text-green-600">{product.Available}</TableCell>
                                  <TableCell>{formatCurrency(product.CostOfPurchase)}</TableCell>
                                  <TableCell>{`${product.PurchaseGST}%`}</TableCell>
                                  <TableCell className="font-mono text-sm">{product.HSNCode}</TableCell>
                                  <TableCell>{product.BinLocation}</TableCell>
                                  <TableCell>{product.Division}</TableCell>
                                  <TableCell>{product.CategoryName || 'N/A'}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="text-xs">
                                      {product.IsAsset ? 'Asset' : product.IsConsumable ? 'Consumable' : 'N/A'}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                        <div className="mt-4 text-sm text-muted-foreground">
                          Total Products with Available &gt; 0: <span className="font-semibold text-foreground">{productsWithStock.length}</span>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Products Table */}
              {!costingLoading && !costingError && (
                <Card className="mt-6 border-border/50 bg-white/50 backdrop-blur-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Products</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Showing products for project costing analysis
                    </p>
                  </CardHeader>
                  <CardContent>
                    {paginatedCostingProducts.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>No products found</p>
                        {costingSearchQuery && (
                          <p className="text-sm mt-2">Try adjusting your search query</p>
                        )}
                        {costingProjectFilter !== "All" && !costingSearchQuery && (
                          <p className="text-sm mt-2">No products found for the selected project</p>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-secondary/30">
                                <TableHead className="min-w-[200px]">Product Name</TableHead>
                                <TableHead className="min-w-[120px]">Part Number</TableHead>
                                <TableHead className="min-w-[120px]">Barcode</TableHead>
                                <TableHead className="min-w-[100px]">Stock</TableHead>
                                <TableHead className="min-w-[100px]">Cost</TableHead>
                                <TableHead className="min-w-[100px]">Purchase GST</TableHead>
                                <TableHead className="min-w-[100px]">HSN Code</TableHead>
                                <TableHead className="min-w-[100px]">Value</TableHead>
                                <TableHead className="min-w-[80px]">Units</TableHead>
                                <TableHead className="min-w-[100px]">Bin Location</TableHead>
                                <TableHead className="min-w-[100px]">Division</TableHead>
                                <TableHead className="min-w-[100px]">Category</TableHead>
                                <TableHead className="min-w-[100px]">Type</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {paginatedCostingProducts.map((product) => (
                                <TableRow key={product.ProductId} className="hover:bg-secondary/20">
                                  <TableCell className="font-medium">{product.ProductName}</TableCell>
                                  <TableCell className="font-mono text-sm">{product.PartNumber}</TableCell>
                                  <TableCell className="font-mono text-sm">{product.Barcode || 'N/A'}</TableCell>
                                  <TableCell>{product.Available}</TableCell>
                                  <TableCell>{formatCurrency(product.CostOfPurchase)}</TableCell>
                                  <TableCell>{`${product.PurchaseGST}%`}</TableCell>
                                  <TableCell className="font-mono text-sm">{product.HSNCode}</TableCell>
                                  <TableCell>{product.ComponentValue}</TableCell>
                                  <TableCell>{product.ComponentUnits}</TableCell>
                                  <TableCell>{product.BinLocation}</TableCell>
                                  <TableCell>{product.Division}</TableCell>
                                  <TableCell>{product.CategoryName || 'N/A'}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="text-xs">
                                      {product.IsAsset ? 'Asset' : product.IsConsumable ? 'Consumable' : 'N/A'}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        {/* Pagination */}
                        {!costingLoading && !costingError && filteredCostingTotalRecords > 0 && (
                          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="text-sm text-muted-foreground">
                              Showing {paginatedCostingProducts.length > 0 ? ((costingCurrentPage - 1) * costingRecordsPerPage + 1) : 0} to {Math.min(costingCurrentPage * costingRecordsPerPage, filteredCostingTotalRecords)} of {filteredCostingTotalRecords} products
                            </div>
                            
                            {costingTotalPages > 1 && (
                              <Pagination>
                                <PaginationContent>
                                  <PaginationItem>
                                    <PaginationPrevious 
                                      onClick={() => handleCostingPageChange(costingCurrentPage - 1)}
                                      className={costingCurrentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                    />
                                  </PaginationItem>
                                  
                                  {getCostingPageNumbers().map((page, index) => (
                                    <PaginationItem key={index}>
                                      {page === 'ellipsis' ? (
                                        <PaginationEllipsis />
                                      ) : (
                                        <PaginationLink
                                          onClick={() => handleCostingPageChange(page as number)}
                                          isActive={costingCurrentPage === page}
                                          className="cursor-pointer"
                                        >
                                          {page}
                                        </PaginationLink>
                                      )}
                                    </PaginationItem>
                                  ))}
                                  
                                  <PaginationItem>
                                    <PaginationNext 
                                      onClick={() => handleCostingPageChange(costingCurrentPage + 1)}
                                      className={costingCurrentPage === costingTotalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                    />
                                  </PaginationItem>
                                </PaginationContent>
                              </Pagination>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Reports;

