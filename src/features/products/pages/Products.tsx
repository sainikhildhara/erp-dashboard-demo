import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Plus, Package, ArrowLeft, Search, Trash2, Edit3, Hash, MapPin, Building2, Loader2, CheckCircle, XCircle, Package2, Download, Upload, FileSpreadsheet, FileText, ScrollText } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/shared/components/ui/pagination";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { useState, useEffect, useRef } from "react";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import AppBar from "@/shared/components/AppBar";
import { API_CONFIG, getApiUrl, apiFetch } from "@/shared/config/api";
import ResultDialog from "@/shared/components/ui/result-dialog";
import { PrivilegeButton, PrivilegeWrapper } from "@/shared/components/ui/privilege-components";
import { toast } from "sonner";
import { exportToExcel, exportToPDF, fetchAllFilteredProducts } from "@/shared/utils/productExport";
import { parseExcelFile, transformImportRowToApiFormat, ImportPreview, ImportProductRow } from "@/shared/utils/productImport";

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
  Description: string;
  CreatedDate: string;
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
  const [selectedProjectFilter, setSelectedProjectFilter] = useState<string>("All");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingQuantity, setIsUpdatingQuantity] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const recordsPerPage = 100;
  const [updateQuantityDialog, setUpdateQuantityDialog] = useState<{
    isOpen: boolean;
    product: Product | null;
    quantityChange: string;
    selectedProject: string;
    isProjectLocked?: boolean;
  }>({
    isOpen: false,
    product: null,
    quantityChange: '',
    selectedProject: '',
    isProjectLocked: false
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
  
  // Serial Number Dialog State
  const [serialNumberDialog, setSerialNumberDialog] = useState<{
    isOpen: boolean;
    product: Product | null;
    serialNumbers: Array<{
      id: string;
      serialNumber: string;
      project: string;
      projectName: string;
      status: 'available' | 'unavailable';
      isNew: boolean; // To distinguish between existing and newly added
    }>;
    newSerialNumber: string;
    newProject: string;
    isLoading: boolean;
  }>({
    isOpen: false,
    product: null,
    serialNumbers: [],
    newSerialNumber: '',
    newProject: '',
    isLoading: false
  });

  // Import Dialog State
  const [importDialog, setImportDialog] = useState<{
    isOpen: boolean;
    preview: ImportPreview | null;
    isLoading: boolean;
    isImporting: boolean;
  }>({
    isOpen: false,
    preview: null,
    isLoading: false,
    isImporting: false,
  });
  
  const [isExporting, setIsExporting] = useState(false);
  
  // Horizontal scroll sync for desktop table
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const topScrollRef = useRef<HTMLDivElement | null>(null);
  const [showTopScrollbar, setShowTopScrollbar] = useState(false);
  const [topScrollContentWidth, setTopScrollContentWidth] = useState(0);

  useEffect(() => {
    const updateScrollbarVisibility = () => {
      const container = tableScrollRef.current;
      if (!container) return;
      const hasOverflow = container.scrollWidth > container.clientWidth + 1; // allow tiny rounding
      setShowTopScrollbar(hasOverflow);
      if (hasOverflow) {
        setTopScrollContentWidth(container.scrollWidth);
      }
    };

    const syncFromContainer = () => {
      const container = tableScrollRef.current;
      const top = topScrollRef.current;
      if (!container || !top) return;
      if (top.scrollLeft !== container.scrollLeft) {
        top.scrollLeft = container.scrollLeft;
      }
    };

    const syncFromTop = () => {
      const container = tableScrollRef.current;
      const top = topScrollRef.current;
      if (!container || !top) return;
      if (container.scrollLeft !== top.scrollLeft) {
        container.scrollLeft = top.scrollLeft;
      }
    };

    const container = tableScrollRef.current;
    const top = topScrollRef.current;
    updateScrollbarVisibility();

    container?.addEventListener('scroll', syncFromContainer, { passive: true });
    top?.addEventListener('scroll', syncFromTop, { passive: true });
    window.addEventListener('resize', updateScrollbarVisibility, { passive: true });

    return () => {
      container?.removeEventListener('scroll', syncFromContainer as EventListener);
      top?.removeEventListener('scroll', syncFromTop as EventListener);
      window.removeEventListener('resize', updateScrollbarVisibility as EventListener);
    };
  }, [products]);
  
  const isMobile = useIsMobile();

  // Track previous token to detect changes
  const previousTokenRef = useRef<string | null>(null);

  // Monitor token changes from localStorage (to catch external refreshes)
  useEffect(() => {
    const checkTokenChange = () => {
      const currentToken = localStorage.getItem('constelli_access_token');
      if (currentToken !== previousTokenRef.current) {
        console.log('🔑 [TOKEN TRACKING] Token changed detected via localStorage watcher:', {
          previousToken: previousTokenRef.current ? `${previousTokenRef.current.substring(0, 20)}...` : 'null',
          currentToken: currentToken ? `${currentToken.substring(0, 20)}...` : 'null',
          timestamp: new Date().toISOString(),
          source: 'localStorage change event'
        });
        previousTokenRef.current = currentToken;
      }
    };

    // Check on mount
    const initialToken = localStorage.getItem('constelli_access_token');
    previousTokenRef.current = initialToken;
    console.log('🔑 [TOKEN TRACKING] Initial token state on Products page mount:', {
      hasToken: !!initialToken,
      tokenPrefix: initialToken ? `${initialToken.substring(0, 20)}...` : 'null',
      baseUrl: API_CONFIG.BASE_URL,
      timestamp: new Date().toISOString()
    });

    // Set up interval to check for token changes (every 2 seconds)
    const tokenCheckInterval = setInterval(checkTokenChange, 2000);

    // Listen for storage events (if token is changed in another tab/window)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'constelli_access_token') {
        console.log('🔑 [TOKEN TRACKING] Storage event detected - token changed in another tab/window:', {
          oldValue: e.oldValue ? `${e.oldValue.substring(0, 20)}...` : 'null',
          newValue: e.newValue ? `${e.newValue.substring(0, 20)}...` : 'null',
          timestamp: new Date().toISOString()
        });
        checkTokenChange();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      clearInterval(tokenCheckInterval);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    const tokenChanged = token !== previousTokenRef.current;
    
    // Log token retrieval and changes
    if (tokenChanged) {
      console.log('🔑 [TOKEN TRACKING] Token state changed:', {
        previousToken: previousTokenRef.current ? `${previousTokenRef.current.substring(0, 20)}...` : 'null',
        currentToken: token ? `${token.substring(0, 20)}...` : 'null',
        timestamp: new Date().toISOString(),
        action: token ? 'Token set/refreshed' : 'Token removed/cleared'
      });
      previousTokenRef.current = token;
    }
    
    if (token) {
      console.log('🔑 [TOKEN TRACKING] Token retrieved for request:', {
        tokenLength: token.length,
        tokenPrefix: token.substring(0, 20) + '...',
        timestamp: new Date().toISOString()
      });
    } else {
      console.warn('⚠️ [TOKEN TRACKING] No token found in localStorage');
    }
    
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch products from API with search, project filter, and pagination
  useEffect(() => {
    const fetchProducts = async () => {
      const requestStartTime = Date.now();
      const requestId = `products-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      try {
        setLoading(true);
        setError(null);
        
        // Log base URL
        console.log('🌐 [BASE URL TRACKING] Products fetch - Base URL:', {
          baseUrl: API_CONFIG.BASE_URL,
          endpoint: API_CONFIG.ENDPOINTS.PRODUCTS,
          fullUrl: `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}`,
          requestId,
          timestamp: new Date().toISOString()
        });
        
        // Get the project ID for the selected project
        const selectedProject = projects.find(projectItem => projectItem.ProjectName === selectedProjectFilter);
        const projectIdParam = selectedProjectFilter === "All" || !selectedProject 
          ? '' 
          : `&ProjectID=${selectedProject.ProjectId}`;
        
        // Get the category ID for the selected category
        const selectedCategory = categories.find(c => c.CategoryName === selectedCategoryFilter);
        const categoryIdParam = selectedCategoryFilter === "All" || !selectedCategory 
          ? '' 
          : `&CategoryID=${selectedCategory.CategoryId}`;
        
        // If there's a search query, fetch more records for client-side filtering by ProductName, PartNumber, and Barcode
        // Otherwise, use normal server-side pagination
        const hasSearchQuery = searchQuery.trim().length > 0;
        const maxRecords = hasSearchQuery ? 10000 : recordsPerPage;
        const pageStart = hasSearchQuery ? 0 : (currentPage - 1) * recordsPerPage;
        
        const fullUrl = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=${pageStart}&MaxRecords=${maxRecords}${projectIdParam}${categoryIdParam}`;
        const authHeaders = getAuthHeaders();
        
        // Create AbortController for timeout tracking
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          controller.abort();
          const elapsed = Date.now() - requestStartTime;
          console.error('⏱️ [TIMEOUT TRACKING] Products fetch timeout:', {
            requestId,
            elapsedMs: elapsed,
            timeoutAfter: '30s',
            url: fullUrl,
            timestamp: new Date().toISOString()
          });
        }, 30000); // 30 second timeout
        
        console.log('📡 [API REQUEST] Fetching products:', {
          requestId,
          url: fullUrl,
          method: 'GET',
          hasToken: !!authHeaders.Authorization,
          baseUrl: API_CONFIG.BASE_URL,
          timestamp: new Date().toISOString()
        });
        
        const response = await apiFetch(fullUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        const elapsed = Date.now() - requestStartTime;
        
        console.log('✅ [API RESPONSE] Products fetch response:', {
          requestId,
          status: response.status,
          statusText: response.statusText,
          elapsedMs: elapsed,
          ok: response.ok,
          timestamp: new Date().toISOString()
        });

        if (!response.ok) {
          // Handle 401 Unauthorized - token expired
          if (response.status === 401) {
            console.error('🔑 [TOKEN TRACKING] 401 Unauthorized - Token expired or invalid:', {
              requestId,
              status: response.status,
              timestamp: new Date().toISOString(),
              action: 'Removing token from localStorage'
            });
            localStorage.removeItem('constelli_access_token');
            previousTokenRef.current = null;
            setError('Your session has expired. Redirecting to login...');
            setTimeout(() => {
              window.location.href = '/login';
            }, 2000);
            return;
          }
          console.error('❌ [API ERROR] Products fetch failed:', {
            requestId,
            status: response.status,
            statusText: response.statusText,
            timestamp: new Date().toISOString()
          });
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data: ApiResponse = await response.json();
        
        if (data.status === 0) {
          setProducts(data.data || []);
          // When searching, we fetch more records and use filtered count for pagination
          // When not searching, use the API's TotalRecords for server-side pagination
          setTotalRecords(data.TotalRecords || (data.data?.length || 0));
        } else {
          setError(data.message || 'Failed to fetch products');
          setProducts([]);
          setTotalRecords(0);
        }
      } catch (err) {
        const elapsed = Date.now() - requestStartTime;
        
        // Check for timeout/abort
        if (err instanceof Error && err.name === 'AbortError') {
          console.error('⏱️ [TIMEOUT TRACKING] Products fetch aborted (timeout):', {
            requestId,
            elapsedMs: elapsed,
            error: err.message,
            timestamp: new Date().toISOString(),
            suspectedIssue: 'Request took longer than 30 seconds - possible network issue or server slow response'
          });
          setError('Request timeout: The server took too long to respond. Please check your connection and try again.');
        } else if (err instanceof TypeError && err.message.includes('fetch')) {
          console.error('🌐 [NETWORK ERROR] Products fetch network error:', {
            requestId,
            elapsedMs: elapsed,
            error: err.message,
            baseUrl: API_CONFIG.BASE_URL,
            timestamp: new Date().toISOString(),
            suspectedIssue: 'Network connectivity issue or CORS problem'
          });
          setError('Network error: Unable to connect to the server. Please check your internet connection.');
        } else if (err instanceof Error) {
          // Check if it's an HTTP error
          if (err.message.includes('401')) {
            console.error('🔑 [TOKEN TRACKING] 401 error in catch block:', {
              requestId,
              elapsedMs: elapsed,
              timestamp: new Date().toISOString(),
              action: 'Removing token from localStorage'
            });
            setError('Your session has expired. Please log in again.');
            // Clear token and redirect to login after a short delay
            localStorage.removeItem('constelli_access_token');
            previousTokenRef.current = null;
            setTimeout(() => {
              window.location.href = '/login';
            }, 2000);
          } else if (err.message.includes('403')) {
            console.error('🚫 [AUTHORIZATION ERROR] Access denied:', {
              requestId,
              elapsedMs: elapsed,
              timestamp: new Date().toISOString()
            });
            setError('Access denied. You do not have permission to view products.');
          } else if (err.message.includes('500')) {
            console.error('🔥 [SERVER ERROR] 500 error:', {
              requestId,
              elapsedMs: elapsed,
              timestamp: new Date().toISOString()
            });
            setError('Server error. Please try again later or contact support.');
          } else {
            console.error('❌ [UNKNOWN ERROR] Products fetch error:', {
              requestId,
              elapsedMs: elapsed,
              error: err.message,
              errorType: err.constructor.name,
              timestamp: new Date().toISOString()
            });
            setError(`Failed to fetch products: ${err.message}. Please try again.`);
          }
        } else {
          console.error('❌ [UNEXPECTED ERROR] Products fetch unexpected error:', {
            requestId,
            elapsedMs: elapsed,
            error: err,
            timestamp: new Date().toISOString()
          });
          setError('Failed to fetch products. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    };

    // Only fetch products AFTER projects are loaded (prevents race condition)
    if (projectsLoaded) {
      // Debounce the API call to avoid too many requests
      const timeoutId = setTimeout(() => {
        fetchProducts();
      }, 300);

      return () => clearTimeout(timeoutId);
    }
  }, [searchQuery, selectedProjectFilter, selectedCategoryFilter, currentPage, projects, categories, projectsLoaded]);

  // Fetch categories for dropdown
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(getApiUrl('/api/GetAllCategories'), {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });

        if (response.ok) {
          const categoriesResponse = await response.json();
          // Handle case where response is just an empty array []
          if (Array.isArray(categoriesResponse)) {
            setCategories(categoriesResponse || []);
          } else if (categoriesResponse.status === 1 && Array.isArray(categoriesResponse.data)) {
            setCategories(categoriesResponse.data || []);
          } else if (Array.isArray(categoriesResponse.data)) {
            // Handle case where status might be 0 or data is empty array
            setCategories(categoriesResponse.data || []);
          } else {
            setCategories([]);
          }
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
        setCategories([]);
      }
    };

    fetchCategories();
  }, []);

  // Fetch projects for dropdown - MUST complete before products are fetched
  // NOTE: Currently /api/GetProjects filters projects by user assignment.
  // To show ALL projects in the Products page dropdown, the backend team needs to either:
  // 1. Add a query parameter like ?all=true to /api/GetProjects to return all projects, OR
  // 2. Modify /api/GetProjects to return all projects when called from Products page
  // For now, we try with ?all=true parameter - if backend supports it, all projects will be shown
  useEffect(() => {
    const fetchProjects = async () => {
      const requestStartTime = Date.now();
      const requestId = `projects-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      try {
        setLoadingProjects(true);
        
        // Log base URL for projects fetch
        console.log('🌐 [BASE URL TRACKING] Projects fetch - Base URL:', {
          baseUrl: API_CONFIG.BASE_URL,
          endpoint: API_CONFIG.ENDPOINTS.GET_PROJECTS,
          fullUrl: `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}?all=true`,
          requestId,
          timestamp: new Date().toISOString()
        });
        
        const authHeaders = getAuthHeaders();
        
        // Create AbortController for timeout tracking
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          controller.abort();
          const elapsed = Date.now() - requestStartTime;
          console.error('⏱️ [TIMEOUT TRACKING] Projects fetch timeout:', {
            requestId,
            elapsedMs: elapsed,
            timeoutAfter: '30s',
            url: `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}?all=true`,
            timestamp: new Date().toISOString()
          });
        }, 30000); // 30 second timeout
        
        console.log('📡 [API REQUEST] Fetching projects:', {
          requestId,
          url: `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}?all=true`,
          method: 'GET',
          hasToken: !!authHeaders.Authorization,
          baseUrl: API_CONFIG.BASE_URL,
          timestamp: new Date().toISOString()
        });
        
        // Try with ?all=true parameter first (if backend supports it)
        let response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}?all=true`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
          },
          signal: controller.signal
        });

        clearTimeout(timeoutId);
        const elapsed = Date.now() - requestStartTime;
        
        console.log('✅ [API RESPONSE] Projects fetch response (first attempt):', {
          requestId,
          status: response.status,
          statusText: response.statusText,
          elapsedMs: elapsed,
          ok: response.ok,
          timestamp: new Date().toISOString()
        });
        
        // If that doesn't work (404 or error), fall back to standard endpoint
        if (!response.ok) {
          console.log('🔄 [FALLBACK] Projects fetch failed, trying standard endpoint:', {
            requestId,
            originalStatus: response.status,
            fallbackUrl: `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}`,
            timestamp: new Date().toISOString()
          });
          
          const fallbackController = new AbortController();
          const fallbackTimeoutId = setTimeout(() => {
            fallbackController.abort();
            console.error('⏱️ [TIMEOUT TRACKING] Projects fallback fetch timeout:', {
              requestId,
              timestamp: new Date().toISOString()
            });
          }, 30000);
          
          response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
            signal: fallbackController.signal
          });
          
          clearTimeout(fallbackTimeoutId);
          const fallbackElapsed = Date.now() - requestStartTime;
          console.log('✅ [API RESPONSE] Projects fetch response (fallback):', {
            requestId,
            status: response.status,
            statusText: response.statusText,
            elapsedMs: fallbackElapsed,
            ok: response.ok,
            timestamp: new Date().toISOString()
          });
        }

        if (response.ok) {
          const projectsResponse = await response.json();
          if (projectsResponse.status === 0 && Array.isArray(projectsResponse.data)) {
            console.log('✅ [SUCCESS] Projects loaded successfully:', {
              requestId,
              projectCount: projectsResponse.data.length,
              timestamp: new Date().toISOString()
            });
            setProjects(projectsResponse.data || []);
            setProjectsLoaded(true);
          } else {
            console.warn('⚠️ [WARNING] Projects response has unexpected format:', {
              requestId,
              status: projectsResponse.status,
              hasData: !!projectsResponse.data,
              timestamp: new Date().toISOString()
            });
            // Even if no projects, mark as loaded so products can fetch
            setProjectsLoaded(true);
          }
        } else {
          console.error('❌ [ERROR] Projects fetch failed:', {
            requestId,
            status: response.status,
            statusText: response.statusText,
            timestamp: new Date().toISOString()
          });
          // Even on error, mark as loaded to prevent infinite waiting
          setProjectsLoaded(true);
        }
      } catch (error) {
        const elapsed = Date.now() - requestStartTime;
        
        if (error instanceof Error && error.name === 'AbortError') {
          console.error('⏱️ [TIMEOUT TRACKING] Projects fetch aborted (timeout):', {
            requestId,
            elapsedMs: elapsed,
            timestamp: new Date().toISOString()
          });
        } else {
          console.error('❌ [ERROR] Projects fetch error:', {
            requestId,
            elapsedMs: elapsed,
            error: error instanceof Error ? error.message : String(error),
            errorType: error instanceof Error ? error.constructor.name : typeof error,
            timestamp: new Date().toISOString()
          });
        }
        
        // Final fallback to standard endpoint
        try {
          console.log('🔄 [FINAL FALLBACK] Attempting final fallback for projects:', {
            requestId,
            timestamp: new Date().toISOString()
          });
          
          const fallbackController = new AbortController();
          const fallbackTimeoutId = setTimeout(() => {
            fallbackController.abort();
          }, 30000);
          
          const fallbackResponse = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
            signal: fallbackController.signal
          });
          
          clearTimeout(fallbackTimeoutId);
          
          if (fallbackResponse.ok) {
            const fallbackData = await fallbackResponse.json();
            if (fallbackData.status === 0 && Array.isArray(fallbackData.data)) {
              console.log('✅ [SUCCESS] Projects loaded via final fallback:', {
                requestId,
                projectCount: fallbackData.data.length,
                timestamp: new Date().toISOString()
              });
              setProjects(fallbackData.data || []);
            }
          }
          // Mark as loaded even if fallback fails
          setProjectsLoaded(true);
        } catch (fallbackError) {
          console.error('❌ [ERROR] Final fallback for projects also failed:', {
            requestId,
            error: fallbackError instanceof Error ? fallbackError.message : String(fallbackError),
            timestamp: new Date().toISOString()
          });
          // Mark as loaded to prevent infinite waiting
          setProjectsLoaded(true);
        }
      } finally {
        setLoadingProjects(false);
      }
    };

    fetchProjects();
  }, []);

  // Reset to page 1 when search query or project filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedProjectFilter]);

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
      setSelectedProducts(products.map(productItem => productItem.ProductId));
    }
  };

  const handleUpdateQuantity = () => {
    if (selectedProducts.length === 1) {
      const product = products.find(productItem => productItem.ProductId === selectedProducts[0]);
      if (product) {
        // For products with serial numbers, show the serial number dialog
        if (product.HasSerialNumber) {
          // Find "Inventory vault" project as default
          const inventoryVault = projects.find(projectItem => projectItem.ProjectName.toLowerCase().includes('inventory vault'));
          const defaultProjectId = inventoryVault ? inventoryVault.ProjectId.toString() : '1';
          
          setSerialNumberDialog({
            isOpen: true,
            product: product,
            serialNumbers: [],
            newSerialNumber: '',
            newProject: defaultProjectId,
            isLoading: false
          });
          
          // Fetch existing serial numbers for this product
          fetchExistingSerialNumbers(product.ProductId);
          return;
        }

        // For products without serial numbers, show the regular quantity dialog
        // If a project is selected in page filter (not "All"), preselect and lock it
        const selectedProjectObj = projects.find(p => p.ProjectName === selectedProjectFilter);
        const shouldLockProject = !!selectedProjectObj && selectedProjectFilter !== "All";

        setUpdateQuantityDialog({
          isOpen: true,
          product: product,
          quantityChange: '',
          selectedProject: shouldLockProject ? (selectedProjectObj!.ProjectId.toString()) : '',
          isProjectLocked: shouldLockProject
        });
      }
    }
  };

  const handleViewLogs = () => {
    if (selectedProducts.length === 1) {
      // Pass single product ID via location state
      navigate(`/product-logs/${selectedProducts[0]}`, { state: { productId: selectedProducts[0] } });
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
        setUpdateQuantityDialog({ isOpen: false, product: null, quantityChange: '', selectedProject: '', isProjectLocked: false });
        
        // Refresh the products list with current page and filters
        const pageStart = (currentPage - 1) * recordsPerPage;
        const selectedProject = projects.find(projectItem => projectItem.ProjectName === selectedProjectFilter);
        const projectIdParam = selectedProjectFilter === "All" || !selectedProject 
          ? '' 
          : `&ProjectID=${selectedProject.ProjectId}`;
        const selectedCategory = categories.find(c => c.CategoryName === selectedCategoryFilter);
        const categoryIdParam = selectedCategoryFilter === "All" || !selectedCategory 
          ? '' 
          : `&CategoryID=${selectedCategory.CategoryId}`;
        const searchValue = searchQuery.trim();
        
        const refreshResponse = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=${pageStart}&MaxRecords=${recordsPerPage}${projectIdParam}${categoryIdParam}&FilterValue=${encodeURIComponent(searchValue)}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
          }
        );
        const refreshData: ApiResponse = await refreshResponse.json();
        if (refreshData.status === 0) {
          setProducts(refreshData.data || []);
          setTotalRecords(refreshData.TotalRecords || 0);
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

  // Function to fetch existing serial numbers for a product
  const fetchExistingSerialNumbers = async (productId: number) => {
    setSerialNumberDialog(prev => ({ ...prev, isLoading: true }));
    
    try {
      const response = await fetch(getApiUrl(`/api/HasSerialGetByProduct?productId=${productId}`), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        }
      });

      const serialNumbersResponse = await response.json();

      if (serialNumbersResponse.status === 0) {
        // Map existing serial numbers to the expected format
        const existingSerials = serialNumbersResponse.data.map((serialRecord: any) => ({
          id: `existing_${serialRecord.Id}`,
          serialNumber: serialRecord.SerialNumber,
          project: serialRecord.ProjectId.toString(),
          projectName: serialRecord.ProjectName,
          status: serialRecord.Status === "1" ? 'available' : 'unavailable',
          isNew: false
        }));

        setSerialNumberDialog(prev => ({
          ...prev,
          serialNumbers: existingSerials,
          isLoading: false
        }));
      } else {
        console.error('Error fetching serial numbers:', data.message);
        setSerialNumberDialog(prev => ({ ...prev, isLoading: false }));
      }
    } catch (error) {
      console.error('Error fetching serial numbers:', error);
      setSerialNumberDialog(prev => ({ ...prev, isLoading: false }));
    }
  };

  // Serial Number Dialog Functions
  const handleAddSerialNumber = async () => {
    if (!serialNumberDialog.newSerialNumber.trim() || !serialNumberDialog.newProject || !serialNumberDialog.product) {
      return;
    }

    try {
      const requestBody = {
        ProductId: serialNumberDialog.product.ProductId,
        SerialNumber: serialNumberDialog.newSerialNumber.trim(),
        UpdatedBy: "admin", // You might want to get this from auth context
        ProjectId: parseInt(serialNumberDialog.newProject)
      };

      const response = await fetch(getApiUrl('/api/HasSerialCreate'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(requestBody)
      });

      const addSerialResponse = await response.json();

      if (addSerialResponse.status === 0) {
        // Success - add to local state for display
        const selectedProject = projects.find(projectItem => projectItem.ProjectId.toString() === serialNumberDialog.newProject);
        const newSerial = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          serialNumber: serialNumberDialog.newSerialNumber.trim(),
          project: serialNumberDialog.newProject,
          projectName: selectedProject?.ProjectName || 'Unknown Project',
          status: 'available' as const,
          isNew: true
        };

        setSerialNumberDialog(prev => ({
          ...prev,
          serialNumbers: [...prev.serialNumbers, newSerial],
          newSerialNumber: ''
          // Don't reset newProject as it should remain as "Inventory vault"
        }));

        // Show success message
        setResultDialog({
          isOpen: true,
          type: 'success',
          title: 'Success!',
          message: data.message || 'Serial number added successfully!'
        });
      } else {
        // Error from API
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Error!',
          message: data.message || 'Failed to add serial number. Please try again.'
        });
      }
    } catch (error) {
      console.error('Error adding serial number:', error);
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Network Error!',
        message: 'Failed to connect to the server. Please check your connection and try again.'
      });
    }
  };

  const handleRemoveSerialNumber = async (id: string) => {
    // Find the serial number object
    const serialToDelete = serialNumberDialog.serialNumbers.find(serial => serial.id === id);
    
    if (!serialToDelete) {
      toast.error('Serial number not found');
      return;
    }

    // Confirm deletion
    if (!window.confirm(`Are you sure you want to delete serial number "${serialToDelete.serialNumber}"?`)) {
      return;
    }

    try {
      const response = await apiFetch(getApiUrl(API_CONFIG.ENDPOINTS.HAS_SERIAL_DELETE), {
        method: 'DELETE',
        body: JSON.stringify({
          SerialNumber: serialToDelete.serialNumber
        })
      });

      const deleteSerialResponse = await response.json();
      
      if (deleteSerialResponse.status === 0) {
        toast.success(deleteSerialResponse.message || 'Serial number deleted successfully');
        
        // Remove from UI only if API call was successful
        setSerialNumberDialog(prev => ({
          ...prev,
          serialNumbers: prev.serialNumbers.filter(serial => serial.id !== id)
        }));
      } else {
        toast.error(deleteSerialResponse.message || 'Failed to delete serial number');
      }
    } catch (error) {
      console.error('Error deleting serial number:', error);
      toast.error('Failed to delete serial number. Please try again.');
    }
  };

  const handleToggleSerialStatus = (id: string) => {
    setSerialNumberDialog(prev => ({
      ...prev,
      serialNumbers: prev.serialNumbers.map(serial =>
        serial.id === id
          ? { ...serial, status: serial.status === 'available' ? 'unavailable' : 'available' }
          : serial
      )
    }));
  };

  const handleSerialNumberSubmit = async () => {
    // Since we're adding serial numbers individually via API calls,
    // this function now just closes the dialog and shows a summary
    setResultDialog({
      isOpen: true,
      type: 'success',
      title: 'Serial Numbers Added!',
      message: `Successfully added ${serialNumberDialog.serialNumbers.length} serial number(s) for ${serialNumberDialog.product?.ProductName}`
    });

    // Close dialog and reset
    setSerialNumberDialog({
      isOpen: false,
      product: null,
      serialNumbers: [],
      newSerialNumber: '',
      newProject: '',
      isLoading: false
    });

    // Clear selection
    setSelectedProducts([]);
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
        fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DELETE_PRODUCT}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ Code: productId }),
        }).then(response => response.json())
      );

      const results = await Promise.all(deletePromises);
      
      // Check if all deletions were successful
      const allSuccessful = results.every(result => {
        // Handle case where API might return []
        if (Array.isArray(result)) return true;
        const msg = typeof result?.message === 'string' ? result.message.toLowerCase() : '';
        return result?.status === 0 && (msg.includes('success') || msg.includes('deleted'));
      });
      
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
        
        // Refresh the products list with current page and filters
        const pageStart = (currentPage - 1) * recordsPerPage;
        const selectedProject = projects.find(projectItem => projectItem.ProjectName === selectedProjectFilter);
        const projectIdParam = selectedProjectFilter === "All" || !selectedProject 
          ? '' 
          : `&ProjectID=${selectedProject.ProjectId}`;
        const selectedCategory = categories.find(c => c.CategoryName === selectedCategoryFilter);
        const categoryIdParam = selectedCategoryFilter === "All" || !selectedCategory 
          ? '' 
          : `&CategoryID=${selectedCategory.CategoryId}`;
        const searchValue = searchQuery.trim();
        
        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=${pageStart}&MaxRecords=${recordsPerPage}${projectIdParam}${categoryIdParam}&FilterValue=${encodeURIComponent(searchValue)}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
          }
        );
        const data: ApiResponse = await response.json();
        if (data.status === 0) {
          setProducts(data.data || []);
          setTotalRecords(data.TotalRecords || 0);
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

  // Export Handlers
  const handleExportToExcel = async () => {
    try {
      setIsExporting(true);
      
      // Get selected project ID if filtered
      const selectedProject = projects.find(p => p.ProjectName === selectedProjectFilter);
      const projectId = selectedProjectFilter !== "All" && selectedProject ? selectedProject.ProjectId : undefined;

      // Fetch all filtered products
      const allProducts = await fetchAllFilteredProducts(
        {
          searchQuery,
          selectedProjectFilter,
          projectId,
        },
        getAuthHeaders,
        API_CONFIG.BASE_URL,
        API_CONFIG.ENDPOINTS.PRODUCTS
      );

      // Export to Excel
      await exportToExcel(
        allProducts,
        {
          searchQuery,
          selectedProjectFilter,
        },
        getAuthHeaders
      );

      toast.success('Products exported to Excel successfully!');
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast.error('Failed to export products to Excel. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportToPDF = async () => {
    try {
      setIsExporting(true);
      
      // Get selected project ID if filtered
      const selectedProject = projects.find(p => p.ProjectName === selectedProjectFilter);
      const projectId = selectedProjectFilter !== "All" && selectedProject ? selectedProject.ProjectId : undefined;

      // Fetch all filtered products
      const allProducts = await fetchAllFilteredProducts(
        {
          searchQuery,
          selectedProjectFilter,
          projectId,
        },
        getAuthHeaders,
        API_CONFIG.BASE_URL,
        API_CONFIG.ENDPOINTS.PRODUCTS
      );

      // Export to PDF
      await exportToPDF(
        allProducts,
        {
          searchQuery,
          selectedProjectFilter,
        },
        'Enterprise Inventory ERP'
      );

      toast.success('Products exported to PDF successfully!');
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      toast.error('Failed to export products to PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Import Handlers
  const handleImportFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      toast.error('Please select an Excel file (.xlsx or .xls)');
      return;
    }

    try {
      setImportDialog(prev => ({ ...prev, isLoading: true }));

      // Fetch all existing products for validation
      const allProducts = await fetchAllFilteredProducts(
        {
          searchQuery: '',
          selectedProjectFilter: 'All',
        },
        getAuthHeaders,
        API_CONFIG.BASE_URL,
        API_CONFIG.ENDPOINTS.PRODUCTS
      );

      // Parse and validate the file
      const preview = await parseExcelFile(
        file,
        allProducts,
        projects.map(projectItem => ({ ProjectId: projectItem.ProjectId, ProjectName: projectItem.ProjectName }))
      );

      setImportDialog({
        isOpen: true,
        preview,
        isLoading: false,
        isImporting: false,
      });
    } catch (error: any) {
      console.error('Error parsing import file:', error);
      toast.error(error.message || 'Failed to parse the Excel file. Please check the file format.');
      setImportDialog(prev => ({ ...prev, isLoading: false }));
    }

    // Reset file input
    event.target.value = '';
  };

  const handleConfirmImport = async () => {
    if (!importDialog.preview) return;

    setImportDialog(prev => ({ ...prev, isImporting: true }));

    try {
      const validRows = importDialog.preview.rows.filter(r => r.errors.length === 0);
      let successCount = 0;
      let errorCount = 0;
      const errors: string[] = [];

      // Process each valid row
      for (const row of validRows) {
        try {
          const apiData = transformImportRowToApiFormat(
            row,
            projects.map(projectItem => ({ ProjectId: projectItem.ProjectId, ProjectName: projectItem.ProjectName })),
            projects[0]?.ProjectId
          );

          let response;
          if (row.isUpdate && row.existingProductId) {
            // Update existing product
            response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.UPDATE_PRODUCT}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
              },
              body: JSON.stringify({
                ProductId: row.existingProductId,
                ...apiData,
              }),
            });
          } else {
            // Create new product
            response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ADD_PRODUCT}`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
              },
              body: JSON.stringify(apiData),
            });
          }

          const result = await response.json();

          if (result.status === 0) {
            successCount++;
          } else {
            errorCount++;
            errors.push(`Row ${row.rowNumber}: ${result.message || 'Failed to import'}`);
          }
        } catch (error: any) {
          errorCount++;
          errors.push(`Row ${row.rowNumber}: ${error.message || 'Failed to import'}`);
        }
      }

      // Show results
      if (successCount > 0) {
        toast.success(`Successfully imported ${successCount} product(s)`);
        
        // Close dialog and refresh products
        setImportDialog({
          isOpen: false,
          preview: null,
          isLoading: false,
          isImporting: false,
        });

        // Refresh the products list
        const pageStart = (currentPage - 1) * recordsPerPage;
        const selectedProject = projects.find(projectItem => projectItem.ProjectName === selectedProjectFilter);
        const projectIdParam = selectedProjectFilter === "All" || !selectedProject 
          ? '' 
          : `&ProjectID=${selectedProject.ProjectId}`;
        const selectedCategory = categories.find(c => c.CategoryName === selectedCategoryFilter);
        const categoryIdParam = selectedCategoryFilter === "All" || !selectedCategory 
          ? '' 
          : `&CategoryID=${selectedCategory.CategoryId}`;
        const searchValue = searchQuery.trim();
        
        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTS}?PageStart=${pageStart}&MaxRecords=${recordsPerPage}${projectIdParam}${categoryIdParam}&FilterValue=${encodeURIComponent(searchValue)}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
          }
        );
        const data: ApiResponse = await response.json();
        if (data.status === 0) {
          setProducts(data.data || []);
          setTotalRecords(data.TotalRecords || 0);
        }
      }

      if (errorCount > 0) {
        toast.error(`Failed to import ${errorCount} product(s). Check console for details.`);
        console.error('Import errors:', errors);
      }
    } catch (error: any) {
      console.error('Error importing products:', error);
      toast.error(error.message || 'Failed to import products. Please try again.');
    } finally {
      setImportDialog(prev => ({ ...prev, isImporting: false }));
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

  // Filter products client-side to only search by ProductName, PartNumber, and Barcode
  // Only apply client-side filtering when there's a search query
  const hasSearchQuery = searchQuery.trim().length > 0;
  
  const filteredProducts = hasSearchQuery
    ? products.filter((product) => {
        const query = searchQuery.trim().toLowerCase();
        const productName = (product.ProductName || '').toLowerCase();
        const partNumber = (product.PartNumber || '').toLowerCase();
        const barcode = (product.Barcode || '').toLowerCase();
        
        return (
          productName.includes(query) ||
          partNumber.includes(query) ||
          barcode.includes(query)
        );
      })
    : products; // If no search query, use products as-is (server-side pagination)

  const isAllSelected = selectedProducts.length === filteredProducts.length && filteredProducts.length > 0;
  const isIndeterminate = selectedProducts.length > 0 && selectedProducts.length < filteredProducts.length;

  // Pagination calculations
  // If searching, use filtered products count and apply client-side pagination
  // Otherwise, use server-side pagination (totalRecords from API)
  const filteredTotalRecords = hasSearchQuery ? filteredProducts.length : totalRecords;
  const totalPages = Math.ceil(filteredTotalRecords / recordsPerPage);
  
  // Apply pagination to filtered products only when searching
  const paginatedProducts = hasSearchQuery
    ? filteredProducts.slice(
        (currentPage - 1) * recordsPerPage,
        currentPage * recordsPerPage
      )
    : filteredProducts; // When not searching, products are already paginated from server
  
  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxPagesToShow = 7;
    
    if (totalPages <= maxPagesToShow) {
      // Show all pages if total pages is less than max
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);
      
      if (currentPage <= 3) {
        // Near the beginning
        for (let i = 2; i <= 5; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        // Near the end
        pages.push('ellipsis');
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        // In the middle
        pages.push('ellipsis');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      setSelectedProducts([]); // Clear selections when changing pages
    }
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background">
        {/* Header */}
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
          <PrivilegeWrapper requiredPrivilege="Add Products">
            <Link to="/create-product" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="shadow-lg w-full sm:w-auto hover:shadow-xl transition-all duration-300">
                <Plus className="w-5 h-5 mr-2" />
                Add Product
              </Button>
            </Link>
          </PrivilegeWrapper>
        }
      />

      {/* Main Content */}
      <main className="bg-canvas h-[calc(100vh-120px)] flex flex-col">
        <div className="container mx-auto px-4 sm:px-6 py-8 flex flex-col h-full">
          {/* Search Section */}
          <div className="mb-8 flex-shrink-0">
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              {/* Search Box */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                <Input
                  placeholder="Search by product name, part number, or barcode..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-12 shadow-sm bg-background"
                />
              </div>
              
              {/* Project Filter Dropdown */}
              <div className="w-full sm:w-64">
                <Select
                  value={selectedProjectFilter}
                  onValueChange={(value) => setSelectedProjectFilter(value)}
                  disabled={loadingProjects}
                >
                  <SelectTrigger className="h-12 shadow-sm bg-background" disabled={loadingProjects}>
                    <SelectValue placeholder={loadingProjects ? "Loading projects..." : "Filter by Project"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Projects</SelectItem>
                    {projects.map((project) => (
                      <SelectItem key={project.ProjectId} value={project.ProjectName}>
                        {project.ProjectName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Category Filter Dropdown */}
              <div className="w-full sm:w-64">
                <Select
                  value={selectedCategoryFilter}
                  onValueChange={(value) => setSelectedCategoryFilter(value)}
                >
                  <SelectTrigger className="h-12 shadow-sm bg-background">
                    <SelectValue placeholder="Filter by Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.CategoryId} value={category.CategoryName}>
                        {category.CategoryName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {/* Export/Import Buttons */}
              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size={isMobile ? "sm" : "sm"}
                  onClick={handleExportToExcel}
                  disabled={isExporting || loading || loadingProjects || products.length === 0}
                  className={isMobile ? "h-9 text-xs px-2 flex-1 sm:flex-none" : "h-12"}
                >
                  {isExporting ? (
                    <>
                      <Loader2 className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} ${isMobile ? '' : 'mr-2'} animate-spin`} />
                      {!isMobile && "Exporting..."}
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} ${isMobile ? '' : 'mr-2'}`} />
                      {isMobile ? "Excel" : "Export Excel"}
                    </>
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  size={isMobile ? "sm" : "sm"}
                  onClick={handleExportToPDF}
                  disabled={isExporting || loading || loadingProjects || products.length === 0}
                  className={isMobile ? "h-9 text-xs px-2 flex-1 sm:flex-none" : "h-12"}
                >
                  {isExporting ? (
                    <>
                      <Loader2 className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} ${isMobile ? '' : 'mr-2'} animate-spin`} />
                      {!isMobile && "Exporting..."}
                    </>
                  ) : (
                    <>
                      <FileText className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} ${isMobile ? '' : 'mr-2'}`} />
                      {isMobile ? "PDF" : "Export PDF"}
                    </>
                  )}
                </Button>
                
                <PrivilegeWrapper requiredPrivilege="Add Products">
                  <div className="relative flex-1 sm:flex-none">
                    <input
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleImportFileSelect}
                      className="hidden"
                      id="import-file-input"
                      disabled={loading || loadingProjects || importDialog.isLoading}
                    />
                    <Button
                      variant="outline"
                      size={isMobile ? "sm" : "sm"}
                      onClick={() => document.getElementById('import-file-input')?.click()}
                      disabled={loading || loadingProjects || importDialog.isLoading}
                      className={isMobile ? "h-9 text-xs px-2 w-full sm:w-auto" : "h-12"}
                    >
                      {importDialog.isLoading ? (
                        <>
                          <Loader2 className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} ${isMobile ? '' : 'mr-2'} animate-spin`} />
                          {!isMobile && "Processing..."}
                        </>
                      ) : (
                        <>
                          <Upload className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} ${isMobile ? '' : 'mr-2'}`} />
                          {isMobile ? "Import" : "Import Excel"}
                        </>
                      )}
                    </Button>
                  </div>
                </PrivilegeWrapper>
              </div>
            </div>
          </div>

          {/* Loading State */}
          {(loading || loadingProjects) && (
            <Card className="p-8 flex-shrink-0">
              <div className="text-center space-y-4">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                <p className="text-muted-foreground">
                  {loadingProjects ? 'Loading projects...' : 'Loading products...'}
                </p>
              </div>
            </Card>
          )}

          {/* Error State */}
          {error && !loading && !loadingProjects && (
            <Card className="p-6 border-destructive/20 bg-destructive/5 flex-shrink-0">
              <div className="text-center space-y-4">
                <p className="text-destructive font-medium">{error}</p>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setError(null);
                    setLoading(true);
                    // Trigger a refetch by updating a dependency
                    setCurrentPage(1);
                  }}
                  className="border-destructive/20 text-destructive hover:bg-destructive/10"
                >
                  Try Again
                </Button>
              </div>
            </Card>
          )}

          {/* Products Table/Cards */}
          {!loading && !loadingProjects && !error && (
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
                    <PrivilegeButton
                      requiredPrivilege="Delete Products"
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
                    </PrivilegeButton>
                    <PrivilegeWrapper requiredPrivilege={['Edit Products', 'Update Quantity']}>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={selectedProducts.length !== 1}
                        onClick={handleUpdateQuantity}
                      >
                        <Package2 className="w-4 h-4 mr-2" />
                        Update Quantity
                      </Button>
                    </PrivilegeWrapper>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={selectedProducts.length !== 1}
                      onClick={handleViewLogs}
                    >
                      <ScrollText className="w-4 h-4 mr-2" />
                      Logs
                    </Button>
                  </div>
                )}
              </div>

              {/* Products Display */}
              {isMobile ? (
                // Mobile Card Layout
                <div className="space-y-4 flex-1 overflow-y-auto">
                  {paginatedProducts.map((product) => (
                    <Card key={product.ProductId} className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                      <CardContent className="p-4 sm:p-6">
                        <div className="flex items-start gap-2 mb-4">
                          <Checkbox
                            checked={selectedProducts.includes(product.ProductId)}
                            onCheckedChange={() => handleSelectProduct(product.ProductId)}
                            className="mt-1 flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <Tooltip delayDuration={200}>
                                <TooltipTrigger asChild>
                                  <h3 className="text-base sm:text-lg font-semibold text-foreground break-words cursor-help flex-1">
                                    {product.ProductName}
                                  </h3>
                                </TooltipTrigger>
                                <TooltipContent 
                                  side="top" 
                                  sideOffset={8}
                                  className="z-[100]"
                                  style={{ 
                                    backgroundColor: 'white',
                                    color: '#000',
                                    padding: '12px 16px',
                                    border: '2px solid #ccc',
                                    borderRadius: '8px',
                                    boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
                                    maxWidth: '600px',
                                    width: 'auto',
                                    overflow: 'visible'
                                  }}
                                >
                                  <span style={{ 
                                    display: 'block',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    lineHeight: '1.5',
                                    whiteSpace: 'normal',
                                    wordWrap: 'break-word',
                                    overflow: 'visible'
                                  }}>
                                    {product.ProductName}
                                  </span>
                                </TooltipContent>
                              </Tooltip>
                              <Badge variant="outline" className="text-xs flex-shrink-0">
                                {getProductType(product.IsAsset, product.IsConsumable)}
                              </Badge>
                            </div>
                            <p className="text-sm text-hint">{product.PartNumber}</p>
                          </div>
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
                          <PrivilegeButton
                            requiredPrivilege="Edit Products"
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/edit-product/${product.ProductId}`)}
                            className="w-full"
                          >
                            <Edit3 className="w-4 h-4 mr-2" />
                            Edit Product
                          </PrivilegeButton>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                // Desktop Table Layout
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm flex-1 overflow-hidden">
                  <CardContent className="p-0 h-full">
                    <div className="relative h-full">
                      <div ref={tableScrollRef} className="overflow-auto h-full">
                      <Table>
                        <TableHeader>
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
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[120px]">Barcode</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Available Quantity</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Cost</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Purchase GST</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">HSN Code</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Value</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[80px]">Units</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Bin Location</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Division</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Category</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[80px]">ROL</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Type</TableHead>
                            <TableHead className="bg-card font-semibold text-foreground border-r border-border/50 min-w-[100px]">Serial Number</TableHead>
                            <TableHead className="w-24 bg-card font-semibold text-foreground min-w-[80px]">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {paginatedProducts.map((product) => (
                            <TableRow key={product.ProductId} className="hover:bg-secondary/20 transition-colors duration-200">
                              <TableCell>
                                <Checkbox
                                  checked={selectedProducts.includes(product.ProductId)}
                                  onCheckedChange={() => handleSelectProduct(product.ProductId)}
                                />
                              </TableCell>
                              <TableCell className="text-foreground font-medium border-r border-border/30">
                                {product.ProductName}
                              </TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.PartNumber}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.Barcode || 'N/A'}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.Available}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{formatCurrency(product.CostOfPurchase)}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{`${product.PurchaseGST}%`}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.HSNCode}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.ComponentValue}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.ComponentUnits}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.BinLocation}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.Division}</TableCell>
                              <TableCell className="text-foreground border-r border-border/30">{product.CategoryName || 'N/A'}</TableCell>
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
                                  <PrivilegeButton
                                    requiredPrivilege="Edit Products"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      const selectedProjectObj = selectedProjectFilter !== "All"
                                        ? projects.find(p => p.ProjectName === selectedProjectFilter)
                                        : undefined;
                                      navigate(`/edit-product/${product.ProductId}` , {
                                        state: {
                                          lockedProjectId: selectedProjectObj ? selectedProjectObj.ProjectId : undefined,
                                          lockCategoryToProduct: true
                                        }
                                      });
                                    }}
                                    title="Edit Product"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </PrivilegeButton>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      </div>
                      {/* Floating horizontal scrollbar overlay (always at bottom of visible area) */}
                      {showTopScrollbar && (
                        <div className="pointer-events-none absolute left-0 right-0 bottom-0 z-20">
                          <div
                            ref={topScrollRef}
                            className="pointer-events-auto overflow-x-auto overflow-y-hidden h-4 bg-white/70 backdrop-blur-sm border-t border-border/40"
                            style={{ height: 14 }}
                          >
                            <div style={{ width: topScrollContentWidth }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {/* Pagination */}
              {!loading && !loadingProjects && !error && totalPages > 1 && (
                <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 flex-shrink-0">
                  <div className="text-xs sm:text-sm text-muted-foreground text-center sm:text-left">
                    Showing {paginatedProducts.length > 0 ? ((currentPage - 1) * recordsPerPage + 1) : 0} to {Math.min(currentPage * recordsPerPage, filteredTotalRecords)} of {filteredTotalRecords} products
                  </div>
                  
                  <Pagination>
                    <PaginationContent className={isMobile ? "gap-0.5" : ""}>
                      <PaginationItem>
                        <PaginationPrevious 
                          onClick={() => handlePageChange(currentPage - 1)}
                          className={`${currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"} ${isMobile ? "h-7 px-2 [&>span]:hidden" : ""}`}
                          size={isMobile ? "sm" : "default"}
                        />
                      </PaginationItem>
                      
                      {getPageNumbers().map((page, index) => (
                        <PaginationItem key={index}>
                          {page === 'ellipsis' ? (
                            <PaginationEllipsis className={isMobile ? "h-7 w-7" : ""} />
                          ) : (
                            <PaginationLink
                              onClick={() => handlePageChange(page as number)}
                              isActive={currentPage === page}
                              className={`cursor-pointer ${isMobile ? "h-7 w-7 text-xs" : ""}`}
                              size={isMobile ? "sm" : "icon"}
                            >
                              {page}
                            </PaginationLink>
                          )}
                        </PaginationItem>
                      ))}
                      
                      <PaginationItem>
                        <PaginationNext 
                          onClick={() => handlePageChange(currentPage + 1)}
                          className={`${currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"} ${isMobile ? "h-7 px-2 [&>span]:hidden" : ""}`}
                          size={isMobile ? "sm" : "default"}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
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
                  disabled={updateQuantityDialog.isProjectLocked}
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
                  onClick={() => setUpdateQuantityDialog({ isOpen: false, product: null, quantityChange: '', selectedProject: '', isProjectLocked: false })}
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

      {/* Serial Number Dialog */}
      {serialNumberDialog.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="w-5 h-5 mr-2" />
                Add Serial Numbers - {serialNumberDialog.product?.ProductName}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 max-h-[70vh] overflow-y-auto">
              {/* Product Information */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <Label>Product Name</Label>
                  <Input
                    value={serialNumberDialog.product?.ProductName || ''}
                    disabled
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Part Number</Label>
                  <Input
                    value={serialNumberDialog.product?.PartNumber || ''}
                    disabled
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Current Available</Label>
                  <Input
                    value={serialNumberDialog.product?.Available || 0}
                    disabled
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Add New Serial Number */}
              <div className="border rounded-lg p-4">
                <h3 className="text-lg font-semibold mb-4">Add New Serial Number</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="newSerialNumber">Serial Number *</Label>
                    <Input
                      id="newSerialNumber"
                      value={serialNumberDialog.newSerialNumber}
                      onChange={(e) => setSerialNumberDialog(prev => ({ 
                        ...prev, 
                        newSerialNumber: e.target.value 
                      }))}
                      placeholder="Enter serial number"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="newProject">Project *</Label>
                    <Select
                      value={serialNumberDialog.newProject}
                      disabled
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Inventory Vault" />
                      </SelectTrigger>
                      <SelectContent>
                        {projects.filter(projectItem => projectItem.ProjectName.toLowerCase().includes('inventory vault')).map((project) => (
                          <SelectItem key={project.ProjectId} value={project.ProjectId.toString()}>
                            {project.ProjectName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      onClick={handleAddSerialNumber}
                      disabled={!serialNumberDialog.newSerialNumber.trim() || !serialNumberDialog.newProject}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Serial Number
                    </Button>
                  </div>
                </div>
              </div>

              {/* Serial Numbers Table */}
              <div className="border rounded-lg">
                <div className="p-4 border-b">
                  <h3 className="text-lg font-semibold">
                    Serial Numbers ({serialNumberDialog.serialNumbers.length})
                    {serialNumberDialog.isLoading && (
                      <Loader2 className="w-4 h-4 ml-2 animate-spin inline" />
                    )}
                  </h3>
                </div>
                
                {serialNumberDialog.isLoading ? (
                  <div className="p-8 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
                    <p className="text-muted-foreground">Loading existing serial numbers...</p>
                  </div>
                ) : serialNumberDialog.serialNumbers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Serial Number</TableHead>
                          <TableHead>Project</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="w-24">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {serialNumberDialog.serialNumbers.map((serial) => (
                          <TableRow key={serial.id} className={serial.isNew ? 'bg-green-50' : ''}>
                            <TableCell className="font-mono">
                              {serial.serialNumber}
                              {serial.isNew && (
                                <Badge variant="secondary" className="ml-2 text-xs">New</Badge>
                              )}
                            </TableCell>
                            <TableCell>{serial.projectName}</TableCell>
                            <TableCell>
                              {serial.isNew ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleToggleSerialStatus(serial.id)}
                                  className={`${
                                    serial.status === 'available' 
                                      ? 'text-green-600 hover:text-green-700' 
                                      : 'text-red-600 hover:text-red-700'
                                  }`}
                                >
                                  {serial.status === 'available' ? (
                                    <>
                                      <CheckCircle className="w-4 h-4 mr-1" />
                                      Available
                                    </>
                                  ) : (
                                    <>
                                      <XCircle className="w-4 h-4 mr-1" />
                                      Unavailable
                                    </>
                                  )}
                                </Button>
                              ) : (
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                  serial.status === 'available' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {serial.status === 'available' ? (
                                    <>
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Available
                                    </>
                                  ) : (
                                    <>
                                      <XCircle className="w-3 h-3 mr-1" />
                                      Unavailable
                                    </>
                                  )}
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveSerialNumber(serial.id)}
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
                ) : (
                  <div className="p-8 text-center text-muted-foreground">
                    <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No serial numbers found for this product</p>
                    <p className="text-sm">Add new serial numbers using the form above</p>
                  </div>
                )}
              </div>

              {/* Dialog Actions */}
              <div className="flex gap-2 justify-end pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setSerialNumberDialog({
                    isOpen: false,
                    product: null,
                    serialNumbers: [],
                    newSerialNumber: '',
                    newProject: '',
                    isLoading: false
                  })}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSerialNumberSubmit}
                  disabled={serialNumberDialog.serialNumbers.length === 0}
                >
                  Save Serial Numbers ({serialNumberDialog.serialNumbers.length})
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Import Preview Dialog */}
      {importDialog.isOpen && importDialog.preview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-6xl max-h-[90vh] overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Upload className="w-5 h-5 mr-2" />
                Import Products Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Summary Statistics */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <Label className="text-xs text-muted-foreground">Total Rows</Label>
                  <p className="text-2xl font-bold">{importDialog.preview.totalRows}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Valid</Label>
                  <p className="text-2xl font-bold text-green-600">{importDialog.preview.validRows}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Invalid</Label>
                  <p className="text-2xl font-bold text-red-600">{importDialog.preview.invalidRows}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">New Products</Label>
                  <p className="text-2xl font-bold text-blue-600">{importDialog.preview.newProducts}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Updates</Label>
                  <p className="text-2xl font-bold text-orange-600">{importDialog.preview.updateProducts}</p>
                </div>
              </div>

              {/* Preview Table */}
              <div className="border rounded-lg">
                <div className="p-4 border-b bg-muted/30">
                  <h3 className="text-lg font-semibold">Preview Data</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Review the data below. Rows with errors cannot be imported.
                  </p>
                </div>
                
                <div className="overflow-x-auto max-h-[400px]">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background">
                      <TableRow>
                        <TableHead className="w-16">Row</TableHead>
                        <TableHead>Product Name</TableHead>
                        <TableHead>Part Number</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-64">Issues</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {importDialog.preview.rows.map((row) => (
                        <TableRow 
                          key={row.rowNumber}
                          className={
                            row.errors.length > 0 
                              ? 'bg-red-50' 
                              : row.isUpdate 
                                ? 'bg-orange-50' 
                                : 'bg-green-50'
                          }
                        >
                          <TableCell className="font-mono">{row.rowNumber}</TableCell>
                          <TableCell className="font-medium">
                            {row.data.ProductName || <span className="text-muted-foreground">N/A</span>}
                          </TableCell>
                          <TableCell>{row.data.PartNumber || <span className="text-muted-foreground">N/A</span>}</TableCell>
                          <TableCell>
                            {row.isUpdate ? (
                              <Badge variant="outline" className="bg-orange-100 text-orange-800">Update</Badge>
                            ) : (
                              <Badge variant="outline" className="bg-blue-100 text-blue-800">New</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {row.errors.length > 0 ? (
                              <Badge variant="destructive">Error</Badge>
                            ) : row.warnings.length > 0 ? (
                              <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Warning</Badge>
                            ) : (
                              <Badge variant="outline" className="bg-green-100 text-green-800">Valid</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              {row.errors.map((error, idx) => (
                                <div key={idx} className="text-xs text-red-600">
                                  • {error}
                                </div>
                              ))}
                              {row.warnings.map((warning, idx) => (
                                <div key={idx} className="text-xs text-yellow-600">
                                  ⚠ {warning}
                                </div>
                              ))}
                              {row.errors.length === 0 && row.warnings.length === 0 && (
                                <span className="text-xs text-green-600">✓ Ready to import</span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Dialog Actions */}
              <div className="flex gap-2 justify-end pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setImportDialog({
                    isOpen: false,
                    preview: null,
                    isLoading: false,
                    isImporting: false,
                  })}
                  disabled={importDialog.isImporting}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmImport}
                  disabled={importDialog.isImporting || importDialog.preview.validRows === 0}
                >
                  {importDialog.isImporting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      Import {importDialog.preview.validRows} Product(s)
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      </div>
    </TooltipProvider>
  );
};

export default Products;
