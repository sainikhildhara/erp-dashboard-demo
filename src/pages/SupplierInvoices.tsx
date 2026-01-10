import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Edit3, 
  Receipt
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { API_CONFIG, getApiUrl, apiFetch } from "@/config/api";
import { toast } from "sonner";
import { PrivilegeWrapper } from "@/components/ui/privilege-components";

interface Invoice {
  ID: number;
  InvDateGen: string;
  InvRefNo: string;
  GRNNo: string;
  PayableAmount: number;
  SGST: number;
  CGST: number;
  IGST: number;
  CESS: number;
  Type: number;
  DueBalAmount: number;
  PaidStatus: number;
  CompanyName: string;
  SupplierName: string;
  ProjectName: string;
  PurchaseGSTAmount: number;
  TotalCost: number;
}

const SupplierInvoices = () => {
  const { supplierId } = useParams();
  const isMobile = useIsMobile();
  const [selectedInvoices, setSelectedInvoices] = useState<number[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch invoices from API
  const fetchInvoices = useCallback(async () => {
    if (!supplierId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const response = await apiFetch(
        getApiUrl(`${API_CONFIG.ENDPOINTS.GET_SUPPLIER_INVOICES}?supplierId=${supplierId}`)
      );
      
      const data = await response.json();
      
      if (data.status === 0 && Array.isArray(data.data)) {
        setInvoices(data.data);
      } else {
        console.error('Invalid response format:', data);
        setInvoices([]);
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast.error('Failed to load invoices');
      setInvoices([]);
    } finally {
      setIsLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleSelectInvoice = (invoiceId: number) => {
    setSelectedInvoices(prev => 
      prev.includes(invoiceId) 
        ? prev.filter(id => id !== invoiceId)
        : [...prev, invoiceId]
    );
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  // Format date
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit' 
      });
    } catch {
      return dateString;
    }
  };

  const handleSelectAllInvoices = () => {
    if (selectedInvoices.length === invoices.length) {
      setSelectedInvoices([]);
    } else {
      setSelectedInvoices(invoices.map(i => i.ID));
    }
  };

  const handleDeleteInvoices = async () => {
    if (selectedInvoices.length === 0) {
      toast.error('Please select at least one invoice to delete');
      return;
    }

    setIsDeleting(true);
    
    try {
      // Delete each selected invoice
      const deletePromises = selectedInvoices.map(async (invoiceId) => {
        const response = await apiFetch(
          getApiUrl(API_CONFIG.ENDPOINTS.DELETE_SUPPLIER_INVOICE),
          {
            method: 'DELETE',
            body: JSON.stringify({ ID: invoiceId }),
          }
        );

        const data = await response.json();
        
        if (data.status === 0) {
          return { success: true, invoiceId };
        } else {
          throw new Error(data.message || 'Failed to delete invoice');
        }
      });

      const results = await Promise.all(deletePromises);
      
      // Show success message
      toast.success(`Successfully deleted ${results.length} invoice(s)`);
      
      // Clear selected invoices
      setSelectedInvoices([]);
      
      // Refresh the invoices list
      await fetchInvoices();
    } catch (error) {
      console.error('Error deleting invoices:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete invoices');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddEditQuantities = () => {
    // Navigate to supplier quantities page
    if (selectedInvoices.length === 1) {
      window.location.href = `/supplier-quantities/${supplierId}/${selectedInvoices[0]}`;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary to-primary/90 shadow-xl">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Link to="/purchases">
                <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10 backdrop-blur-sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                  Supplier Invoices
                </h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8 max-w-full">
          {/* Invoices Section */}
          <div className="space-y-6">
              {/* Invoices Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center space-x-4">
                  <h2 className="text-xl font-semibold text-foreground">Invoices</h2>
                  {selectedInvoices.length > 0 && (
                    <Badge variant="secondary" className="text-sm">
                      {selectedInvoices.length} selected
                    </Badge>
                  )}
                </div>
                <PrivilegeWrapper requiredPrivilege={['Create SupplierInvoice', 'Add Invoice', 'Add SupplierInvoice']}>
                  <Link to={`/add-invoice/${supplierId}`}>
                    <Button variant="hero" size="lg" className="shadow-lg hover:shadow-xl transition-all duration-300">
                      <Plus className="w-5 h-5 mr-2" />
                      Add
                    </Button>
                  </Link>
                </PrivilegeWrapper>
              </div>

              {/* Selection Controls for Mobile */}
              {isMobile && invoices.length > 0 && (
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          checked={selectedInvoices.length === invoices.length && invoices.length > 0}
                          onCheckedChange={handleSelectAllInvoices}
                        />
                        <label className="text-sm font-medium text-foreground">Select All</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          checked={selectedInvoices.length > 0 && selectedInvoices.length < invoices.length}
                          onCheckedChange={() => setSelectedInvoices([])}
                        />
                        <label className="text-sm font-medium text-foreground">Select</label>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Invoices Display */}
              {isLoading ? (
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                  <CardContent className="p-8 text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-4 text-hint">Loading invoices...</p>
                  </CardContent>
                </Card>
              ) : invoices.length === 0 ? (
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                  <CardContent className="p-8 text-center">
                    <Receipt className="w-12 h-12 text-hint mx-auto mb-4" />
                    <p className="text-hint">No invoices found</p>
                  </CardContent>
                </Card>
              ) : isMobile ? (
                // Mobile Card Layout
                <div className="space-y-4">
                  {invoices.map((invoice) => (
                    <Card 
                      key={invoice.ID} 
                      className={`shadow-lg border-0 transition-all duration-300 hover:shadow-xl ${
                        selectedInvoices.includes(invoice.ID) 
                          ? 'ring-2 ring-primary bg-primary/5' 
                          : 'bg-white/50 backdrop-blur-sm'
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <Checkbox 
                              checked={selectedInvoices.includes(invoice.ID)}
                              onCheckedChange={() => handleSelectInvoice(invoice.ID)}
                            />
                            <div>
                              <h3 className="text-lg font-semibold text-foreground">{invoice.InvRefNo}</h3>
                              <p className="text-sm text-hint">{invoice.CompanyName}</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-hint">Invoice Date</p>
                              <p className="font-medium">{formatDate(invoice.InvDateGen)}</p>
                            </div>
                            <div>
                              <p className="text-hint">PO Number</p>
                              <p className="font-medium font-mono">{invoice.GRNNo}</p>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-hint">Invoice Amount</p>
                              <p className="font-semibold text-green-600">{formatCurrency(invoice.TotalCost)}</p>
                            </div>
                            <div>
                              <p className="text-hint">GST%(in Amount)</p>
                              <p className="font-medium text-blue-600">{formatCurrency(invoice.PurchaseGSTAmount)}</p>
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
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-secondary/30">
                            <TableHead className="w-12">
                              <Checkbox 
                                checked={selectedInvoices.length === invoices.length && invoices.length > 0}
                                onCheckedChange={handleSelectAllInvoices}
                              />
                            </TableHead>
                            <TableHead className="min-w-[120px]">Invoice Date</TableHead>
                            <TableHead className="min-w-[150px]">Invoice No.</TableHead>
                            <TableHead className="min-w-[120px]">Project</TableHead>
                            <TableHead className="min-w-[180px]">Company</TableHead>
                            <TableHead className="min-w-[120px]">PO Number</TableHead>
                            <TableHead className="min-w-[130px]">Invoice Amount</TableHead>
                            <TableHead className="min-w-[100px]">GST%(in Amount)</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {invoices.map((invoice) => (
                            <TableRow 
                              key={invoice.ID}
                              className={`transition-colors duration-200 ${
                                selectedInvoices.includes(invoice.ID) 
                                  ? "bg-primary/10" 
                                  : "hover:bg-secondary/20"
                              }`}
                            >
                              <TableCell>
                                <Checkbox 
                                  checked={selectedInvoices.includes(invoice.ID)}
                                  onCheckedChange={() => handleSelectInvoice(invoice.ID)}
                                />
                              </TableCell>
                              <TableCell>{formatDate(invoice.InvDateGen)}</TableCell>
                              <TableCell className="font-medium">{invoice.InvRefNo}</TableCell>
                              <TableCell>{invoice.ProjectName}</TableCell>
                              <TableCell>{invoice.CompanyName}</TableCell>
                              <TableCell className="font-mono text-sm">{invoice.GRNNo}</TableCell>
                              <TableCell className="font-semibold text-green-600">{formatCurrency(invoice.TotalCost)}</TableCell>
                              <TableCell className="text-blue-600">{formatCurrency(invoice.PurchaseGSTAmount)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Invoices Action Buttons */}
              {selectedInvoices.length > 0 && (
                <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
                  <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <PrivilegeWrapper requiredPrivilege={['Delete SupplierInvoices', 'Delete SupplierInvoice', 'Delete Invoices']}>
                        <Button 
                          variant="destructive" 
                          size="lg"
                          onClick={handleDeleteInvoices}
                          disabled={isDeleting}
                          className="flex items-center gap-2 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                        >
                          {isDeleting ? (
                            <>
                              <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Deleting...
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-5 h-5" />
                              Delete Invoices ({selectedInvoices.length})
                            </>
                          )}
                        </Button>
                      </PrivilegeWrapper>
                      <PrivilegeWrapper requiredPrivilege={['Add/Edit Quantities', 'Edit SupplierInvoice', 'Edit Quantities']}>
                        <Button 
                          variant="secondary" 
                          size="lg"
                          onClick={handleAddEditQuantities}
                          disabled={selectedInvoices.length !== 1}
                          className="flex items-center gap-2 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                        >
                          <Edit3 className="w-5 h-5" />
                          Add/Edit Quantities
                        </Button>
                      </PrivilegeWrapper>
                    </div>
                  </CardContent>
                </Card>
              )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default SupplierInvoices; 