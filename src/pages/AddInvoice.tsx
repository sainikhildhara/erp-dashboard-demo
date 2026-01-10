import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, FileText, Save } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { API_CONFIG, getApiUrl, apiFetch } from "@/config/api";

const AddInvoice = () => {
  const { supplierId } = useParams<{ supplierId: string }>();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [projects, setProjects] = useState<Array<{ProjectId: number, ProjectName: string}>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [existingInvoices, setExistingInvoices] = useState<Array<{InvRefNo: string}>>([]);
  const [formData, setFormData] = useState({
    projectId: "",
    companyId: "1",
    invoiceDate: "",
    invoiceNumber: "",
    poNumber: "",
    totalIGST: "",
    invoiceAmount: "",
    totalCESS: ""
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!supplierId) {
      toast.error("Supplier ID is missing");
      return;
    }

    // Check for duplicate invoice number
    const invoiceNumberLower = formData.invoiceNumber.trim().toLowerCase();
    const isDuplicate = existingInvoices.some(
      invoice => invoice.InvRefNo.toLowerCase() === invoiceNumberLower
    );

    if (isDuplicate) {
      toast.error(`Invoice number "${formData.invoiceNumber}" already exists for this supplier. Please use a different invoice number.`);
      return;
    }

    setIsSubmitting(true);
    
    try {
      const payload = {
        SupplierInvoices: {
          Supplier_id: parseInt(supplierId),
          ProjectId: parseInt(formData.projectId),
          CompanyId: 1, // Hardcoded as per requirement
          InvoiceDetails: {
            InvoiceDate: formData.invoiceDate,
            InvoiceNumber: formData.invoiceNumber,
            GRNNo: formData.poNumber,
            InvoiceAmount: parseFloat(formData.invoiceAmount) || 0,
            SGST: 0,
            CGST: 0,
            IGST: parseFloat(formData.totalIGST) || 0,
            CESS: parseFloat(formData.totalCESS) || 0,
            Invoice_amount: 0 // Always 0 as per requirement
          }
        }
      };

      const response = await apiFetch(getApiUrl(API_CONFIG.ENDPOINTS.ADD_SUPPLIER_INVOICE), {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      
      if (data.status === 0) {
        toast.success(data.message || "Invoice created successfully!");
        // Navigate back to supplier invoices after a short delay
        setTimeout(() => {
          navigate(`/supplier-invoices/${supplierId}`);
        }, 1500);
      } else {
        throw new Error(data.message || 'Failed to create invoice');
      }
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create invoice');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fetch projects and existing invoices on component mount
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await apiFetch(getApiUrl(API_CONFIG.ENDPOINTS.GET_PROJECTS));
        const data = await response.json();
        
        if (data.status === 0 && Array.isArray(data.data)) {
          const activeProjects = data.data.filter((project: any) => project.IsActive);
          setProjects(activeProjects);
          
          // Set the first project as default if available
          if (activeProjects.length > 0) {
            setFormData(prev => ({
              ...prev,
              projectId: activeProjects[0].ProjectId.toString()
            }));
          } else {
            toast.warning('No active projects found');
          }
        } else {
          throw new Error(data.message || 'Invalid response format');
        }
      } catch (error) {
        console.error('Error fetching projects:', error);
        toast.error(`Failed to load projects: ${error instanceof Error ? error.message : 'Unknown error'}`);
      } finally {
        setIsLoading(false);
      }
    };

    const fetchExistingInvoices = async () => {
      if (!supplierId) return;
      
      try {
        const response = await apiFetch(
          getApiUrl(`${API_CONFIG.ENDPOINTS.GET_SUPPLIER_INVOICES}?supplierId=${supplierId}`)
        );
        const data = await response.json();
        
        if (data.status === 0 && Array.isArray(data.data)) {
          setExistingInvoices(data.data);
        }
      } catch (error) {
        console.error('Error fetching existing invoices:', error);
        // Don't show error toast for this - it's a background check
      }
    };

    fetchProjects();
    fetchExistingInvoices();
  }, [supplierId]);

  const companies = [
    { id: 1, name: "Enterprise Inventory ERP (Demo)" }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary to-primary/90 shadow-xl">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <Link to={supplierId ? `/supplier-invoices/${supplierId}` : '/purchases'}>
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10 backdrop-blur-sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                Add Invoice
              </h1>
              <p className="text-primary-foreground/80 text-sm">
                Create a new invoice for the supplier
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8 max-w-4xl">
          <Card className="shadow-xl border-0 bg-white/50 backdrop-blur-sm">
            <CardHeader className="text-center pb-8">
              <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="text-2xl font-bold text-foreground">
                Invoice Information
              </CardTitle>
              <p className="text-hint mt-2">
                Fill in the details below to create a new invoice
              </p>
            </CardHeader>
            
            <CardContent className="p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border/50 pb-2">
                    Basic Information
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="projectId" className="text-sm font-medium">
                        Project *
                      </Label>
                      <Select 
                        value={formData.projectId} 
                        onValueChange={(value) => handleInputChange("projectId", value)}
                        required
                      >
                        <SelectTrigger className="h-12 shadow-sm">
                          <SelectValue placeholder="Select project" />
                        </SelectTrigger>
                        <SelectContent>
                          {isLoading ? (
                            <SelectItem value="loading" disabled>
                              Loading projects...
                            </SelectItem>
                          ) : projects.length > 0 ? (
                            projects.map((project) => (
                              <SelectItem 
                                key={project.ProjectId} 
                                value={project.ProjectId.toString()}
                              >
                                {project.ProjectName}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-projects" disabled>
                              No projects available
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="companyId" className="text-sm font-medium">
                        Select Company *
                      </Label>
                      <Select 
                        value={formData.companyId} 
                        onValueChange={(value) => handleInputChange("companyId", value)}
                        disabled
                      >
                        <SelectTrigger className="h-12 shadow-sm">
                          <SelectValue placeholder="Select company" />
                        </SelectTrigger>
                        <SelectContent>
                          {companies.map((company) => (
                            <SelectItem key={company.id} value={company.id.toString()}>
                              {company.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="invoiceDate" className="text-sm font-medium">
                        Invoice Date *
                      </Label>
                      <Input
                        id="invoiceDate"
                        type="date"
                        value={formData.invoiceDate}
                        onChange={(e) => handleInputChange("invoiceDate", e.target.value)}
                        className="h-12 shadow-sm"
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="invoiceNumber" className="text-sm font-medium">
                        Invoice Number *
                      </Label>
                      <Input
                        id="invoiceNumber"
                        placeholder="Enter invoice number"
                        value={formData.invoiceNumber}
                        onChange={(e) => handleInputChange("invoiceNumber", e.target.value)}
                        className="h-12 shadow-sm"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="poNumber" className="text-sm font-medium">
                      PO Number
                    </Label>
                    <Input
                      id="poNumber"
                      type="text"
                      value={formData.poNumber}
                      onChange={(e) => handleInputChange("poNumber", e.target.value)}
                      placeholder="Enter PO number"
                      className="w-full h-12 shadow-sm"
                    />
                  </div>
                </div>

                {/* Tax Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border/50 pb-2">
                    Tax Information
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="totalIGST" className="text-sm font-medium">
                        GST%
                      </Label>
                      <Input
                        id="totalIGST"
                        type="number"
                        placeholder="Enter GST percentage"
                        value={formData.totalIGST}
                        onChange={(e) => handleInputChange("totalIGST", e.target.value)}
                        className="h-12 shadow-sm"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="totalCESS" className="text-sm font-medium">
                        Total CESS
                      </Label>
                      <Input
                        id="totalCESS"
                        type="number"
                        placeholder="Enter CESS amount"
                        value={formData.totalCESS}
                        onChange={(e) => handleInputChange("totalCESS", e.target.value)}
                        className="h-12 shadow-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Amount Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border/50 pb-2">
                    Amount Information
                  </h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="invoiceAmount" className="text-sm font-medium">
                      Invoice Amount
                    </Label>
                    <Input
                      id="invoiceAmount"
                      type="number"
                      placeholder="Enter invoice amount"
                      value={formData.invoiceAmount}
                      onChange={(e) => handleInputChange("invoiceAmount", e.target.value)}
                      className="h-12 shadow-sm"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-border/50">
                  <Link to={supplierId ? `/supplier-invoices/${supplierId}` : '/purchases'} className="w-full sm:w-auto">
                    <Button 
                      variant="outline" 
                      size="lg" 
                      className="w-full sm:w-auto h-12 shadow-sm"
                    >
                      Cancel
                    </Button>
                  </Link>
                  <Button 
                    type="submit" 
                    className="w-full sm:w-auto"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Creating...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Create Invoice
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default AddInvoice; 