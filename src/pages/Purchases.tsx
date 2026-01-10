import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Plus, 
  Search, 
  Trash2, 
  FileText, 
  Building2,
  Phone,
  Mail,
  MapPin,
  User,
  Loader2
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { API_CONFIG, getApiUrl } from "@/config/api";
import { PrivilegeWrapper } from "@/components/ui/privilege-components";

// Interface for supplier data from API
interface Supplier {
  ID: number;
  Name: string;
  Phone: string;
  Email: string;
  Address: string;
  State: string;
  CreatedOn: string | null;
  ContactName: string;
  ContactMobile: string;
  GSTN: string;
  OpeningBalance: number | null;
  creditor: number | null;
  active: boolean | null;
}

// Interface for API response
interface SuppliersResponse {
  Header: string[];
  EditableColumns: string[];
  ValueChangeColumns: string[];
  TwoFields: string[];
  status: number;
  message: string;
  data: Supplier[];
  TotalRecords: number;
}

// Interface for delete supplier request
interface DeleteSupplierRequest {
  Id: number;
}

// Interface for delete supplier response
interface DeleteSupplierResponse {
  Header: string[];
  EditableColumns: string[];
  ValueChangeColumns: string[];
  TwoFields: string[];
  status: number;
  message: string;
  data: null;
  TotalRecords: number;
}

const Purchases = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSuppliers, setSelectedSuppliers] = useState<number[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);
  const isMobile = useIsMobile();

  // Get auth headers for API calls
  const getAuthHeaders = () => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch suppliers from API
  const fetchSuppliers = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = getApiUrl(API_CONFIG.ENDPOINTS.SUPPLIERS);
      console.log('Fetching suppliers from URL:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
      });

      console.log("Response status:", response.status);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error('Access denied. You do not have permission to view suppliers.');
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      const responseData: SuppliersResponse = await response.json();
      console.log('Suppliers API Response:', responseData);
      
      if (responseData.status === 0 && responseData.data) {
        setSuppliers(Array.isArray(responseData.data) ? responseData.data : []);
      } else {
        console.warn('Unexpected API response structure:', responseData);
        setSuppliers([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch suppliers');
      console.error('Error fetching suppliers:', err);
    } finally {
      setLoading(false);
    }
  };

  // Delete supplier function
  const deleteSupplier = async (supplierId: number): Promise<boolean> => {
    try {
      const url = getApiUrl(API_CONFIG.ENDPOINTS.DELETE_SUPPLIER);
      console.log('Deleting supplier from URL:', url);
      
      const requestBody: DeleteSupplierRequest = {
        Id: supplierId
      };
      
      console.log('Delete request body:', requestBody);
      
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...getAuthHeaders(),
        },
        body: JSON.stringify(requestBody),
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
      });

      console.log("Delete response status:", response.status);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error('Access denied. You do not have permission to delete suppliers.');
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      const responseData: DeleteSupplierResponse = await response.json();
      console.log('Delete supplier API Response:', responseData);
      
      if (responseData.status === 0) {
        return true; // Success
      } else {
        throw new Error(responseData.message || 'Failed to delete supplier');
      }
    } catch (err) {
      console.error('Error deleting supplier:', err);
      throw err;
    }
  };

  // Load suppliers on component mount
  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleSelectSupplier = (supplierId: number) => {
    setSelectedSuppliers(prev => 
      prev.includes(supplierId) 
        ? prev.filter(id => id !== supplierId)
        : [...prev, supplierId]
    );
  };

  const handleSelectAll = () => {
    if (selectedSuppliers.length === suppliers.length) {
      setSelectedSuppliers([]);
    } else {
      setSelectedSuppliers(suppliers.map(s => s.ID));
    }
  };

  const handleDelete = async () => {
    if (selectedSuppliers.length === 0) {
      setDeleteMessage('Please select suppliers to delete');
      return;
    }

    setDeleteLoading(true);
    setDeleteMessage(null);
    
    try {
      const deletePromises = selectedSuppliers.map(supplierId => deleteSupplier(supplierId));
      await Promise.all(deletePromises);
      
      // Success - refresh the supplier list and clear selection
      setDeleteMessage(`Successfully deleted ${selectedSuppliers.length} supplier${selectedSuppliers.length > 1 ? 's' : ''}`);
      setSelectedSuppliers([]);
      
      // Refresh the supplier list
      await fetchSuppliers();
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setDeleteMessage(null);
      }, 3000);
      
    } catch (err) {
      setDeleteMessage(err instanceof Error ? err.message : 'Failed to delete suppliers');
      console.error('Error deleting suppliers:', err);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleInvoicesPayments = () => {
    // Navigate to supplier invoices page
    if (selectedSuppliers.length === 1) {
      navigate(`/supplier-invoices/${selectedSuppliers[0]}`);
    }
  };

  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.Phone.includes(searchTerm) ||
    supplier.ContactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.ContactMobile.includes(searchTerm)
  );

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
                  Purchases
                </h1>
                <p className="text-primary-foreground/80 text-sm">
                  Manage suppliers and purchase transactions
                </p>
              </div>
            </div>
            <PrivilegeWrapper requiredPrivilege={['Create Supplier', 'Add Supplier', 'Purchases']}>
              <Link to="/create-supplier" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="shadow-lg w-full sm:w-auto hover:shadow-xl transition-all duration-300">
                  <Plus className="w-5 h-5 mr-2" />
                  Create Supplier
                </Button>
              </Link>
            </PrivilegeWrapper>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8 max-w-full">
          {/* Search and Selection Controls */}
          <Card className="mb-8 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="space-y-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                  <Input 
                    placeholder="Search by Name, Phone, Contact Person and Mobile"
                    className="pl-10 h-12 text-base shadow-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                
                {/* Selection Controls */}
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        checked={selectedSuppliers.length === suppliers.length && suppliers.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                      <label className="text-sm font-medium text-foreground">Select All</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        checked={selectedSuppliers.length > 0 && selectedSuppliers.length < suppliers.length}
                        onCheckedChange={() => setSelectedSuppliers([])}
                      />
                      <label className="text-sm font-medium text-foreground">Select</label>
                    </div>
                  </div>
                  
                  {selectedSuppliers.length > 0 && (
                    <Badge variant="secondary" className="text-sm">
                      {selectedSuppliers.length} supplier{selectedSuppliers.length !== 1 ? 's' : ''} selected
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Loading State */}
          {loading && (
            <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
              <CardContent className="p-12">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <p className="text-hint text-lg">Loading suppliers...</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Error State */}
          {error && (
            <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
              <CardContent className="p-12">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <Building2 className="w-12 h-12 text-destructive" />
                  <p className="text-destructive text-lg">{error}</p>
                  <Button onClick={fetchSuppliers} variant="outline">
                    Try Again
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Suppliers Display */}
          {!loading && !error && (
            <>
              {isMobile ? (
                // Mobile Card Layout
                <div className="space-y-4">
                  {filteredSuppliers.map((supplier) => (
                    <Card 
                      key={supplier.ID} 
                      className={`shadow-lg border-0 transition-all duration-300 hover:shadow-xl ${
                        selectedSuppliers.includes(supplier.ID) 
                          ? 'ring-2 ring-primary bg-primary/5' 
                          : 'bg-white/50 backdrop-blur-sm'
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <Checkbox 
                              checked={selectedSuppliers.includes(supplier.ID)}
                              onCheckedChange={() => handleSelectSupplier(supplier.ID)}
                            />
                            <div>
                              <h3 className="text-lg font-semibold text-foreground">{supplier.Name}</h3>
                              <p className="text-sm text-hint">{supplier.GSTN}</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {supplier.State}
                          </Badge>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2 text-sm">
                            <Phone className="w-4 h-4 text-hint" />
                            <span>{supplier.Phone}</span>
                          </div>
                          
                          <div className="flex items-center space-x-2 text-sm">
                            <User className="w-4 h-4 text-hint" />
                            <span>{supplier.ContactName} ({supplier.ContactMobile})</span>
                          </div>
                          
                          <div className="flex items-center space-x-2 text-sm">
                            <Mail className="w-4 h-4 text-hint" />
                            <span>{supplier.Email}</span>
                          </div>
                          
                          <div className="flex items-center space-x-2 text-sm">
                            <MapPin className="w-4 h-4 text-hint" />
                            <span className="truncate">{supplier.Address}</span>
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-4 border-t border-border/50">
                          <div className="flex justify-center">
                            <div className="text-sm">
                              <p className="text-hint">Status</p>
                              <p className="font-semibold text-green-600">
                                {supplier.active ? 'Active' : 'Inactive'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                // Desktop Table Layout
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Building2 className="w-5 h-5 mr-2 text-primary" />
                      Suppliers Directory
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-secondary/30">
                            <TableHead className="w-12">
                              <Checkbox 
                                checked={selectedSuppliers.length === suppliers.length && suppliers.length > 0}
                                onCheckedChange={handleSelectAll}
                              />
                            </TableHead>
                            <TableHead className="min-w-[200px]">Supplier Name</TableHead>
                            <TableHead className="min-w-[120px]">Phone No.</TableHead>
                            <TableHead className="min-w-[250px]">Address</TableHead>
                            <TableHead className="min-w-[180px]">Email</TableHead>
                            <TableHead className="min-w-[150px]">Contact Person</TableHead>
                            <TableHead className="min-w-[120px]">Contact Mobile</TableHead>
                            <TableHead className="min-w-[150px]">GSTIN</TableHead>
                            <TableHead className="min-w-[120px]">State</TableHead>
                            <TableHead className="min-w-[120px]">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredSuppliers.length > 0 ? (
                            filteredSuppliers.map((supplier) => (
                              <TableRow 
                                key={supplier.ID}
                                className={`transition-colors duration-200 ${
                                  selectedSuppliers.includes(supplier.ID) 
                                    ? "bg-primary/10" 
                                    : "hover:bg-secondary/20"
                                }`}
                              >
                                <TableCell>
                                  <Checkbox 
                                    checked={selectedSuppliers.includes(supplier.ID)}
                                    onCheckedChange={() => handleSelectSupplier(supplier.ID)}
                                  />
                                </TableCell>
                                <TableCell className="font-medium">{supplier.Name}</TableCell>
                                <TableCell>{supplier.Phone}</TableCell>
                                <TableCell className="max-w-[250px] truncate">{supplier.Address}</TableCell>
                                <TableCell className="max-w-[180px] truncate">{supplier.Email}</TableCell>
                                <TableCell>{supplier.ContactName}</TableCell>
                                <TableCell>{supplier.ContactMobile}</TableCell>
                                <TableCell className="font-mono text-sm">{supplier.GSTN}</TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs">
                                    {supplier.State}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Badge variant={supplier.active ? "default" : "secondary"} className="text-xs">
                                    {supplier.active ? 'Active' : 'Inactive'}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))
                          ) : (
                            <TableRow>
                              <TableCell colSpan={10} className="h-24 text-center">
                                <div className="flex flex-col items-center justify-center space-y-4">
                                  <Building2 className="w-12 h-12 text-hint" />
                                  <p className="text-hint text-lg">No suppliers found</p>
                                  <PrivilegeWrapper requiredPrivilege={['Create Supplier', 'Add Supplier', 'Purchases']}>
                                    <Link to="/create-supplier">
                                      <Button variant="hero">
                                        <Plus className="w-5 h-5 mr-2" />
                                        Create Your First Supplier
                                      </Button>
                                    </Link>
                                  </PrivilegeWrapper>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Delete Message */}
          {deleteMessage && (
            <Card className="mt-6 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className={`text-center ${
                  deleteMessage.includes('Successfully') 
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}>
                  <p className="text-lg font-medium">{deleteMessage}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          {selectedSuppliers.length > 0 && (
            <Card className="mt-6 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <PrivilegeWrapper requiredPrivilege={['Delete Suppliers', 'Delete Supplier']}>
                    <Button 
                      variant="destructive" 
                      size="lg"
                      onClick={handleDelete}
                      disabled={deleteLoading}
                      className="flex items-center gap-2 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                    >
                      {deleteLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Trash2 className="w-5 h-5" />
                      )}
                      {deleteLoading ? 'Deleting...' : `Delete (${selectedSuppliers.length})`}
                    </Button>
                  </PrivilegeWrapper>
                  <Button 
                    variant="secondary" 
                    size="lg"
                    onClick={handleInvoicesPayments}
                    disabled={selectedSuppliers.length !== 1}
                    className="flex items-center gap-2 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                  >
                    <FileText className="w-5 h-5" />
                    Invoices
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default Purchases; 