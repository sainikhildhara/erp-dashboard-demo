import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { Search, Calendar, FileText, Plus, ArrowLeft, Building2, Users, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getApiUrl, apiFetch } from "@/shared/config/api";
import GatePassPreview from "@/features/gate-pass/components/GatePassPreview";
import { PrivilegeWrapper } from "@/shared/components/ui/privilege-components";

// Updated interfaces to match API response structure
interface ProductDetail {
  ProductID?: number;
  ProductName?: string;
  PartNumber?: string;
  SerialNumber?: string;
  HSNCode?: string | null;
  Quantity?: number;
  Barcode?: string;
}

interface OriginDetails {
  Name?: string;
  Locality?: string;
  Company?: string;
  State?: string;
  Phone?: string;
  GSTIN?: string;
  Email?: string;
  BillingAddress?: string;
}

interface ShippingDetails {
  Name?: string;
  Locality?: string;
  Company?: string;
  State?: string;
  Phone?: string;
  GSTIN?: string;
  Email?: string;
  BillingAddress?: string;
}

interface GatePassData {
  GatePassID?: number;
  GatePassNo?: string;
  GatePassDate?: string;
  GatePassType?: string;
  NonReturnable?: boolean;
  CreatedBy?: string;
  CreatedDate?: string;
  FromProject?: string;
  ToProject?: string;
  EmployeeName?: string | null;
  EmployeeID?: string | null;
  Purpose?: string | null;
  AuthorizedBy?: string | null;
  Remarks?: string | null;
  CarriedBy?: string | null;
  carriedby?: string | null; // API returns lowercase
  TransfersCreatedBy?: string | null;
  IndentCreatedBy?: string | null;
  OriginDetails?: OriginDetails;
  ShippingDetails?: ShippingDetails;
  ProductDetails?: ProductDetail[];
}

interface GatePassResponse {
  Header: unknown[];
  EditableColumns: unknown[];
  ValueChangeColumns: unknown[];
  TwoFields: unknown[];
  status: number;
  message: string;
  data: Array<{
    GatePassData: GatePassData[];
  }>;
  TotalRecords: number;
}

// Legacy interface for backward compatibility with existing UI
interface GatePass {
  id: number;
  createdOn: string;
  createdDate?: string; // Store CreatedDate from API for time display
  companyName: string;
  gpId: string;
  name: string;
  company: string;
  mobile: string;
  emailId: string;
  gpAmount: number;
  gpDiscount: number;
  gst: number;
  products: Product[];
  // New fields for updated table
  gpType?: string;
  createdBy?: string;
  fromProject?: string;
  toProject?: string;
  carriedBy?: string;
  transfersCreatedBy?: string;
  indentCreatedBy?: string;
  // Separate shipping details for external gate passes
  shippingName?: string;
  shippingCompany?: string;
  shippingMobile?: string;
  shippingEmailId?: string;
  // Store full origin and shipping details for reference
  originDetails?: OriginDetails;
  shippingDetails?: ShippingDetails;
}

interface Product {
  productName: string;
  partNumber?: string;
  serialNumber?: string;
  hsnCode?: string;
  barcode?: string;
  productId?: number;
  unitCost: number;
  qty: number;
  discount: number;
  totalCost: number;
  sgst: number;
  cgst: number;
  igst: number;
  retQty: number;
}

const GatePass = () => {
  const navigate = useNavigate();
  const [gatePasses, setGatePasses] = useState<GatePass[]>([]);
  const [selectedGatePasses, setSelectedGatePasses] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [fromDate, setFromDate] = useState(new Date().toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedGatePass, setSelectedGatePass] = useState<GatePass | null>(null);
  const [showGatePassTypeDialog, setShowGatePassTypeDialog] = useState(false);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [previewGatePass, setPreviewGatePass] = useState<GatePassData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalRecords, setTotalRecords] = useState(0);
  const isMobile = useIsMobile();

  // Get auth headers helper function
  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Function to fetch product HSN code by searching PartNumber or ProductName, then verifying with ProductID
  const fetchProductHSNCode = async (productId?: number, partNumber?: string, productName?: string): Promise<string | null> => {
    if (!productId && !partNumber && !productName) return null;
    
    console.log('🔍 Fetching HSN code:', { productId, partNumber, productName });
    
    try {
      // Search by PartNumber first (if available)
      if (partNumber && partNumber !== '-') {
        const url = getApiUrl(`/api/ShowProducts?PageStart=0&MaxRecords=10000&FilterValue=${encodeURIComponent(partNumber)}`);
        console.log('📡 Searching by PartNumber:', url);
        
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
          const apiResponse = await response.json();
          console.log('📦 Products API response:', apiResponse);
          
          if (apiResponse.status === 0 && Array.isArray(apiResponse.data)) {
            // Find product by PartNumber (exact match)
            let product = apiResponse.data.find((productItem: any) => productItem.PartNumber === partNumber);
            console.log('🔎 Found product by PartNumber:', product);
            
            if (product) {
              // Check if HSN code exists and is not empty
              const hsnCode = product.HSNCode && product.HSNCode.trim() !== '' ? product.HSNCode : null;
              
              // If ProductID is provided, verify it matches
              if (productId) {
                if (product.ProductId === productId) {
                  console.log('✅ ProductID matches, returning HSN code:', hsnCode);
                  return hsnCode;
                } else {
                  console.log('⚠️ ProductID mismatch:', { expected: productId, found: product.ProductId });
                  // Still return HSN code if PartNumber matches (PartNumber should be unique)
                  if (hsnCode) {
                    console.log('✅ PartNumber match, returning HSN code:', hsnCode);
                    return hsnCode;
                  }
                }
              } else {
                // If no ProductID to verify, return the HSN code if found
                if (hsnCode) {
                  console.log('✅ No ProductID to verify, returning HSN code:', hsnCode);
                  return hsnCode;
                }
              }
            }
          }
        } else {
          console.error('❌ Products API error:', response.status, response.statusText);
        }
      }

      // If not found by PartNumber, try by ProductName (if available)
      if (productName && productName !== '-') {
        const url = getApiUrl(`/api/ShowProducts?PageStart=0&MaxRecords=10000&FilterValue=${encodeURIComponent(productName)}`);
        console.log('📡 Searching by ProductName:', url);
        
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
          const apiResponse = await response.json();
          console.log('📦 Products API response (by name):', apiResponse);
          
          if (apiResponse.status === 0 && Array.isArray(apiResponse.data)) {
            // Find product by ProductName (exact match first, then partial)
            let product = apiResponse.data.find((productItem: any) => productItem.ProductName === productName) ||
                         apiResponse.data.find((productItem: any) => productItem.ProductName?.toLowerCase().includes(productName.toLowerCase()));
            console.log('🔎 Found product by ProductName:', product);
            
            if (product) {
              // Check if HSN code exists and is not empty
              const hsnCode = product.HSNCode && product.HSNCode.trim() !== '' ? product.HSNCode : null;
              
              // If ProductID is provided, verify it matches
              if (productId) {
                if (product.ProductId === productId) {
                  console.log('✅ ProductID matches, returning HSN code:', hsnCode);
                  return hsnCode;
                } else {
                  console.log('⚠️ ProductID mismatch:', { expected: productId, found: product.ProductId });
                }
              } else {
                // If no ProductID to verify, return the HSN code if found
                if (hsnCode) {
                  console.log('✅ No ProductID to verify, returning HSN code:', hsnCode);
                  return hsnCode;
                }
              }
            }
          }
        } else {
          console.error('❌ Products API error (by name):', response.status, response.statusText);
        }
      }
    } catch (error) {
      console.error('❌ Error fetching product HSN code:', error);
    }
    
    console.log('❌ No HSN code found');
    return null;
  };

  // Function to transform API data to legacy format for UI compatibility
  const transformApiDataToLegacyFormat = (apiData: GatePassData[]): GatePass[] => {
    console.log('Transforming API data:', apiData);
    
    return apiData.map((gatePass, index) => {
      console.log(`Processing gate pass ${index}:`, gatePass);
      
      // Safely handle the date field with better validation
      let createdOn = '';
      if (gatePass.GatePassDate) {
        try {
          // Handle different date formats
          if (gatePass.GatePassDate.includes('T')) {
            createdOn = gatePass.GatePassDate.split('T')[0];
          } else if (gatePass.GatePassDate.includes(' ')) {
            createdOn = gatePass.GatePassDate.split(' ')[0];
          } else {
            createdOn = gatePass.GatePassDate;
          }
          
          // Validate the date format
          const dateObj = new Date(createdOn);
          if (isNaN(dateObj.getTime())) {
            console.warn('Invalid date format:', gatePass.GatePassDate);
            createdOn = new Date().toISOString().split('T')[0]; // Fallback to today
          }
        } catch (error) {
          console.warn('Error parsing date:', gatePass.GatePassDate, error);
          createdOn = new Date().toISOString().split('T')[0]; // Fallback to today
        }
      } else {
        createdOn = new Date().toISOString().split('T')[0]; // Fallback to today
      }
      
      const transformedGatePass = {
        id: gatePass.GatePassID || index + 1, // Use index as fallback ID
        createdOn: createdOn,
        createdDate: gatePass.CreatedDate || undefined, // Store CreatedDate for time display
        companyName: gatePass.OriginDetails?.Company || gatePass.ShippingDetails?.Company || 'N/A',
        gpId: gatePass.GatePassNo || `GP-${index + 1}`,
        // Origin details (for backward compatibility and display)
        name: gatePass.OriginDetails?.Name || gatePass.ShippingDetails?.Name || 'N/A',
        company: gatePass.OriginDetails?.Company || gatePass.ShippingDetails?.Company || 'N/A',
        mobile: gatePass.OriginDetails?.Phone || gatePass.ShippingDetails?.Phone || 'N/A',
        emailId: gatePass.OriginDetails?.Email || gatePass.ShippingDetails?.Email || 'N/A',
        // Separate shipping details
        shippingName: gatePass.ShippingDetails?.Name || 'N/A',
        shippingCompany: gatePass.ShippingDetails?.Company || 'N/A',
        shippingMobile: gatePass.ShippingDetails?.Phone || 'N/A',
        shippingEmailId: gatePass.ShippingDetails?.Email || 'N/A',
        // Store full details for reference
        originDetails: gatePass.OriginDetails,
        shippingDetails: gatePass.ShippingDetails,
        gpAmount: 0, // Not available in API response
        gpDiscount: 0, // Not available in API response
        gst: 0, // Not available in API response
        products: (gatePass.ProductDetails || []).map((product, productIndex) => ({
          productName: product.ProductName || `Product ${productIndex + 1}`,
          partNumber: product.PartNumber || '-',
          serialNumber: product.SerialNumber || '-',
          hsnCode: product.HSNCode || '-',
          barcode: product.Barcode || '-',
          productId: product.ProductID,
          unitCost: 0, // Not available in API response
          qty: product.Quantity || 0,
          discount: 0, // Not available in API response
          totalCost: 0, // Not available in API response
          sgst: 0, // Not available in API response
          cgst: 0, // Not available in API response
          igst: 0, // Not available in API response
          retQty: 0, // Not available in API response
        })),
        // New fields for updated table
        gpType: gatePass.GatePassType || 'External',
        createdBy: gatePass.CreatedBy || 'N/A',
        fromProject: gatePass.FromProject || 'N/A',
        toProject: gatePass.ToProject || 'N/A',
        carriedBy: (gatePass as any).carriedby || gatePass.CarriedBy || '-',
        transfersCreatedBy: gatePass.TransfersCreatedBy || '-',
        indentCreatedBy: gatePass.IndentCreatedBy || '-',
      };
      
      console.log(`Transformed gate pass ${index}:`, transformedGatePass);
      return transformedGatePass;
    });
  };

  // Function to fetch gate passes from API
  const fetchGatePasses = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const url = getApiUrl(`/api/GetGatePasses?startDate=${fromDate}&endDate=${toDate}&gatePassNo=${searchTerm}`);
      console.log("Fetching gate passes from URL:", url);
      
      const response = await apiFetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });
      
      console.log("Gate passes response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: GatePassResponse = await response.json();
      console.log("Gate passes API Response:", data);
      console.log("API Response data field:", data.data);
      console.log("API Response data type:", typeof data.data);
      
      if (data.status === 0) {
        if (data.data && Array.isArray(data.data) && data.data.length > 0) {
          console.log('Processing gate passes data:', data.data);
          
          // Extract GatePassData from the first object in data array
          const firstDataObject = data.data[0];
          console.log('First data object:', firstDataObject);
          
          if (firstDataObject && firstDataObject.GatePassData && Array.isArray(firstDataObject.GatePassData)) {
            console.log('Found GatePassData array with', firstDataObject.GatePassData.length, 'items');
            const transformedData = transformApiDataToLegacyFormat(firstDataObject.GatePassData);
            setGatePasses(transformedData);
            setTotalRecords(data.TotalRecords || transformedData.length);
            console.log("Updated gate passes:", transformedData);
            console.log("Number of transformed gate passes:", transformedData.length);
          } else {
            console.warn("GatePassData not found in expected structure:", firstDataObject);
            setGatePasses([]);
            setTotalRecords(0);
          }
        } else if (Array.isArray(data.data) && data.data.length === 0) {
          // Handle empty array response
          setGatePasses([]);
          setTotalRecords(0);
          console.log("No gate passes found for the given criteria");
        } else {
          // Handle case where data field is missing or not an array
          console.warn("Data field is missing or not an array:", data.data);
          setGatePasses([]);
          setTotalRecords(0);
        }
      } else {
        console.warn("API returned error status:", data.status, data.message);
        setGatePasses([]);
        setTotalRecords(0);
      }
    } catch (error) {
      console.error("Error fetching gate passes:", error);
      setError(error instanceof Error ? error.message : "Failed to fetch gate passes");
      setGatePasses([]);
    } finally {
      setLoading(false);
    }
  };

  // Effect to fetch gate passes when filters change
  useEffect(() => {
    fetchGatePasses();
  }, [fromDate, toDate, searchTerm]);

  // Since we're fetching data with filters from API, we don't need client-side filtering
  const filteredGatePasses = gatePasses;
  
  // Debug log to see what's being rendered
  console.log('Rendering gate passes:', filteredGatePasses.map(gp => ({
    id: gp.id,
    gpId: gp.gpId,
    gpType: gp.gpType,
    fromProject: gp.fromProject,
    toProject: gp.toProject
  })));
  console.log('Number of gate passes to render:', filteredGatePasses.length);
  console.log('Currently selected gate passes:', selectedGatePasses);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedGatePasses(filteredGatePasses.map(gp => gp.id));
    } else {
      setSelectedGatePasses([]);
    }
    // Clear preview data when selection changes to prevent showing wrong gate pass type
    setPreviewGatePass(null);
  };

  const handleSelectGatePass = (gatePassId: number, checked: boolean) => {
    console.log('🎯 Gate pass selection changed:', { gatePassId, checked });
    if (checked) {
      setSelectedGatePasses(prev => [...prev, gatePassId]);
    } else {
      setSelectedGatePasses(prev => prev.filter(id => id !== gatePassId));
    }
    // Clear preview data when selection changes to prevent showing wrong gate pass type
    setPreviewGatePass(null);
    console.log('🧹 Preview data cleared due to selection change');
  };

  const handleRowClick = async (gatePass: GatePass) => {
    // Enrich products with HSN codes from product database
    const enrichedProducts = await Promise.all(
      gatePass.products.map(async (product) => {
        // If HSN code is already present and not '-', use it
        if (product.hsnCode && product.hsnCode !== '-') {
          return product;
        }
        
        // Otherwise, fetch HSN code from product database
        // Search by PartNumber or ProductName, then verify with ProductID
        const hsnCode = await fetchProductHSNCode(product.productId, product.partNumber, product.productName);
        
        return {
          ...product,
          hsnCode: hsnCode || product.hsnCode || '-'
        };
      })
    );
    
    // Create enriched gate pass
    const enrichedGatePass: GatePass = {
      ...gatePass,
      products: enrichedProducts
    };
    
    setSelectedGatePass(enrichedGatePass);
    setShowDialog(true);
  };

  const handlePreviewGatepass = async () => {
    if (selectedGatePasses.length === 0) return;
    
    try {
      setLoading(true);
      
      // Clear previous preview data to prevent showing wrong gate pass type
      setPreviewGatePass(null);
      
      // Get the first selected gate pass ID
      const gatePassId = selectedGatePasses[0];
      console.log('🔍 Preview requested for gate pass ID:', gatePassId);
      
      // Find the gate pass in our current data
      const gatePassToPreview = gatePasses.find(gp => gp.id === gatePassId);
      if (!gatePassToPreview) {
        console.error('Gate pass not found for ID:', gatePassId);
        return;
      }
      
      console.log('📋 Gate pass to preview:', {
        id: gatePassToPreview.id,
        gpId: gatePassToPreview.gpId,
        gpType: gatePassToPreview.gpType,
        fromProject: gatePassToPreview.fromProject,
        toProject: gatePassToPreview.toProject
      });
      
      // Fetch detailed gate pass data from API
      const apiUrl = getApiUrl(`/api/GetGatePasses?startDate=${fromDate}&endDate=${toDate}&gatePassNo=${gatePassToPreview.gpId}`);
      console.log('🌐 API URL:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...getAuthHeaders(),
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: GatePassResponse = await response.json();
      console.log('📡 API Response:', data);
      
      if (data.status === 0 && data.data.length > 0 && data.data[0].GatePassData.length > 0) {
        const gatePassData = data.data[0].GatePassData[0];
        console.log('✅ Gate pass data to preview:', {
          GatePassID: gatePassData.GatePassID,
          GatePassNo: gatePassData.GatePassNo,
          GatePassType: gatePassData.GatePassType,
          FromProject: gatePassData.FromProject,
          ToProject: gatePassData.ToProject
        });
        
        // Enrich ProductDetails with HSN codes from product database
        if (gatePassData.ProductDetails && gatePassData.ProductDetails.length > 0) {
          const enrichedProductDetails = await Promise.all(
            gatePassData.ProductDetails.map(async (product) => {
              // If HSN code is already present and not null/empty, use it
              if (product.HSNCode && product.HSNCode.trim() !== '') {
                return product;
              }
              
              // Otherwise, fetch HSN code from product database
              // Search by PartNumber or ProductName, then verify with ProductID
              const hsnCode = await fetchProductHSNCode(product.ProductID, product.PartNumber, product.ProductName);
              
              return {
                ...product,
                HSNCode: hsnCode || product.HSNCode || null
              };
            })
          );
          
          gatePassData.ProductDetails = enrichedProductDetails;
        }
        
        setPreviewGatePass(gatePassData);
        setShowPreviewDialog(true);
      } else {
        console.error('No gate pass data found in API response');
      }
    } catch (error) {
      console.error('Error fetching gate pass details:', error);
      setError('Failed to load gate pass details');
    } finally {
      setLoading(false);
    }
  };

  


  const handleNewGatePass = () => {
    setShowGatePassTypeDialog(true);
  };

  const handleGatePassTypeSelection = (type: 'internal' | 'external') => {
    setShowGatePassTypeDialog(false);
    if (type === 'internal') {
      navigate('/generate-internal-gate-pass');
    } else {
      navigate('/generate-gate-pass');
    }
  };

  const isAnySelected = selectedGatePasses.length > 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary to-primary/90 shadow-xl">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Link to="/">
                <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10 backdrop-blur-sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                  Gate Pass
                </h1>
                <p className="text-primary-foreground/80 text-sm">
                  Manage gate passes and track product movements
                </p>
              </div>
            </div>
            <PrivilegeWrapper requiredPrivilege={['Create Gate Pass', 'Add Gate Pass', 'Gate Pass']}>
              <Button 
                variant="secondary" 
                size="lg" 
                className="shadow-lg hover:shadow-xl transition-all duration-300"
                onClick={handleNewGatePass}
              >
                <Plus className="w-5 h-5 mr-2" />
                New Gate Pass
              </Button>
            </PrivilegeWrapper>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Filters & Actions */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardHeader className="p-4 sm:p-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-4">
                {/* Search Field */}
                <div className="w-full">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="GP Number"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-full"
                    />
                  </div>
                </div>

                {/* Date Filters */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="pl-10 w-full"
                    />
                  </div>
                  <div className="relative flex-1">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="pl-10 w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Selection Controls */}
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="select-all"
                checked={selectedGatePasses.length === filteredGatePasses.length && filteredGatePasses.length > 0}
                onCheckedChange={handleSelectAll}
              />
              <label htmlFor="select-all" className="text-sm font-medium text-gray-700">
                Select All
              </label>
            </div>
            {selectedGatePasses.length > 0 && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                {selectedGatePasses.length} selected
              </Badge>
            )}
          </div>
        </div>

        {/* Main Content */}
        {loading ? (
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardContent className="p-8 text-center">
              <div className="flex flex-col items-center space-y-4">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <div className="text-muted-foreground">
                  <p className="text-lg font-medium">Loading gate passes...</p>
                  <p className="text-sm">Please wait while we fetch the data</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : error ? (
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardContent className="p-8 text-center">
              <div className="text-red-600">
                <p className="text-lg font-medium mb-2">Error loading gate passes</p>
                <p className="text-sm">{error}</p>
                <Button 
                  variant="outline" 
                  onClick={fetchGatePasses}
                  className="mt-4"
                >
                  Try Again
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : isMobile ? (
          /* Mobile Cards Layout */
          <div className="space-y-4 px-2">
            {filteredGatePasses.length === 0 ? (
              <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                <CardContent className="p-6 text-center">
                  <div className="text-muted-foreground">
                    <p className="text-lg font-medium">No gate passes found</p>
                    <p className="text-sm">No gate passes found for the selected date range and search criteria</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              filteredGatePasses.map((gatePass, index) => (
                <Card
                  key={gatePass.id || `gatepass-${index}`}
                  className={`transition-all duration-200 hover:shadow-xl cursor-pointer ${
                    selectedGatePasses.includes(gatePass.id)
                      ? 'ring-2 ring-primary bg-primary/5 shadow-xl'
                      : 'shadow-lg'
                  }`}
                  onClick={() => handleRowClick(gatePass)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={selectedGatePasses.includes(gatePass.id)}
                          onCheckedChange={(checked) => {
                            handleSelectGatePass(gatePass.id, checked as boolean);
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <Badge variant="outline" className="font-mono text-xs">
                          {gatePass.gpId}
                        </Badge>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {new Date(gatePass.createdOn).toLocaleDateString()}
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs font-medium text-gray-500">Name</p>
                          <p className="text-sm font-semibold">{gatePass.name}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-500">Company</p>
                          <p className="text-sm font-semibold">{gatePass.company}</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <p className="text-xs font-medium text-gray-500">Mobile</p>
                          <p className="text-sm">{gatePass.mobile}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-500">Email</p>
                          <p className="text-sm text-blue-600 break-all">{gatePass.emailId}</p>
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
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Gate Passes</CardTitle>
                {totalRecords > 0 && (
                  <Badge variant="outline" className="text-sm">
                    {totalRecords} total records
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <Checkbox
                          checked={selectedGatePasses.length === filteredGatePasses.length && filteredGatePasses.length > 0}
                          onCheckedChange={handleSelectAll}
                        />
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Gate Pass No
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Gate Pass Date & Time
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Gate Pass Type
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created By
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Transfer Created By
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Indent Created By
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Source → Destination
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredGatePasses.map((gatePass, index) => (
                      <tr
                        key={gatePass.id || `gatepass-${index}`}
                        className={`hover:bg-gray-50 cursor-pointer transition-colors ${
                          selectedGatePasses.includes(gatePass.id) ? 'bg-primary/5' : ''
                        }`}
                        onClick={() => handleRowClick(gatePass)}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Checkbox
                            checked={selectedGatePasses.includes(gatePass.id)}
                            onCheckedChange={(checked) => {
                              handleSelectGatePass(gatePass.id, checked as boolean);
                            }}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant="outline" className="font-mono">
                            {gatePass.gpId}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {(() => {
                            const date = new Date(gatePass.createdOn);
                            const dateStr = date.toLocaleDateString();
                            const timeStr = gatePass.createdDate 
                              ? new Date(gatePass.createdDate).toLocaleTimeString('en-US', { 
                                  hour: '2-digit', 
                                  minute: '2-digit',
                                  hour12: true 
                                })
                              : date.toLocaleTimeString('en-US', { 
                                  hour: '2-digit', 
                                  minute: '2-digit',
                                  hour12: true 
                                });
                            return `${dateStr} ${timeStr}`;
                          })()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant={gatePass.gpType === 'Internal' ? 'default' : 'secondary'}>
                            {gatePass.gpType || 'External'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {gatePass.createdBy || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {gatePass.transfersCreatedBy || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {gatePass.indentCreatedBy || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {gatePass.fromProject && gatePass.toProject 
                            ? `${gatePass.fromProject} → ${gatePass.toProject}`
                            : '-'
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-wrap gap-3 justify-center">
              <Button
                variant="outline"
                onClick={handlePreviewGatepass}
                disabled={!isAnySelected || loading}
                className="min-w-[120px] sm:min-w-[140px] text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Preview and Print
                  </>
                )}
              </Button>
              
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gate Pass Details Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto w-[95vw] sm:w-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Gate Pass Details - {selectedGatePass?.gpId}
            </DialogTitle>
          </DialogHeader>
          
          {selectedGatePass && (
            <div className="space-y-6">
              {/* Gate Pass Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-500">Gate Pass No</p>
                  <p className="text-base font-semibold">{selectedGatePass.gpId}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Gate Pass Type</p>
                  <Badge variant={selectedGatePass.gpType === 'Internal' ? 'default' : 'secondary'}>
                    {selectedGatePass.gpType || 'External'}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Created By</p>
                  <p className="text-base font-semibold">{selectedGatePass.createdBy || '-'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Source → Destination</p>
                  <p className="text-base font-semibold">
                    {selectedGatePass.fromProject && selectedGatePass.toProject 
                      ? `${selectedGatePass.fromProject} → ${selectedGatePass.toProject}`
                      : '-'
                    }
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Material Carried by</p>
                  <p className="text-base font-semibold">{selectedGatePass.carriedBy || '-'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Indent Created By</p>
                  <p className="text-base font-semibold">{selectedGatePass.indentCreatedBy || '-'}</p>
                </div>
              </div>

              {/* External Gate Pass Details - Only show for External gate passes */}
              {selectedGatePass.gpType === 'External' && (
                <>
                  {/* Origin Details */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Origin Details</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-blue-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Name</p>
                        <p className="text-sm font-semibold">{selectedGatePass.originDetails?.Name || selectedGatePass.name || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Company</p>
                        <p className="text-sm font-semibold">{selectedGatePass.originDetails?.Company || selectedGatePass.company || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Phone</p>
                        <p className="text-sm">{selectedGatePass.originDetails?.Phone || selectedGatePass.mobile || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Email</p>
                        <p className="text-sm text-blue-600 break-all">{selectedGatePass.originDetails?.Email || selectedGatePass.emailId || '-'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Shipping Details */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Shipping Details</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-green-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Name</p>
                        <p className="text-sm font-semibold">{selectedGatePass.shippingName || selectedGatePass.shippingDetails?.Name || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Company</p>
                        <p className="text-sm font-semibold">{selectedGatePass.shippingCompany || selectedGatePass.shippingDetails?.Company || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Phone</p>
                        <p className="text-sm">{selectedGatePass.shippingMobile || selectedGatePass.shippingDetails?.Phone || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Email</p>
                        <p className="text-sm text-blue-600 break-all">{selectedGatePass.shippingEmailId || selectedGatePass.shippingDetails?.Email || '-'}</p>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Product Details */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Product Details</h3>
                {isMobile ? (
                  <div className="space-y-4">
                    {selectedGatePass.products.map((product) => (
                      <Card key={product.productName} className="shadow-md">
                        <CardContent className="p-4">
                          <div className="space-y-3">
                            <div>
                              <p className="text-xs font-medium text-gray-500">Product Name</p>
                              <p className="text-sm font-semibold">{product.productName}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500">Part Number</p>
                              <p className="text-sm">{product.partNumber || '-'}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500">Barcode</p>
                              <p className="text-sm">{product.barcode || '-'}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500">Serial Number</p>
                              <p className="text-sm">{product.serialNumber || '-'}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500">HSN Code</p>
                              <p className="text-sm">{product.hsnCode || '-'}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500">Quantity</p>
                              <p className="text-sm">{product.qty}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  /* Desktop Product Table */
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Product Name
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Part Number
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Barcode
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Serial Number
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            HSN Code
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Quantity
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {selectedGatePass.products.map((product) => (
                          <tr key={product.productName} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">
                              {product.productName}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {product.partNumber || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {product.barcode || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {product.serialNumber || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {product.hsnCode || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                              {product.qty}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Gate Pass Type Selection Dialog */}
      <Dialog open={showGatePassTypeDialog} onOpenChange={setShowGatePassTypeDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">Select Gate Pass Type</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Button
              variant="outline"
              className="w-full h-20 flex flex-col items-center justify-center space-y-2 hover:bg-primary/5"
              onClick={() => handleGatePassTypeSelection('internal')}
            >
              <Building2 className="w-8 h-8 text-primary" />
              <div className="text-center">
                <div className="font-semibold">Internal Gate Pass</div>
                <div className="text-sm text-muted-foreground">For internal company transfers</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="w-full h-20 flex flex-col items-center justify-center space-y-2 hover:bg-primary/5"
              onClick={() => handleGatePassTypeSelection('external')}
            >
              <Users className="w-8 h-8 text-primary" />
              <div className="text-center">
                <div className="font-semibold">External Gate Pass</div>
                <div className="text-sm text-muted-foreground">For external customer deliveries</div>
              </div>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Gate Pass Preview Dialog */}
      <GatePassPreview
        gatePass={previewGatePass}
        isOpen={showPreviewDialog}
        onClose={() => {
          setShowPreviewDialog(false);
          // Clear preview data when dialog is closed to prevent stale data
          setPreviewGatePass(null);
        }}
      />
    </div>
  );
};

export default GatePass; 