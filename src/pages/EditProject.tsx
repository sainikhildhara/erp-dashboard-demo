import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save, Briefcase } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { API_CONFIG } from "@/config/api";
import ResultDialog from "@/components/ui/result-dialog";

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
  Email: string | null;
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
  data: any;
  TotalRecords: number;
}

const EditProject = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  const [formData, setFormData] = useState({
    projectName: "",
    projectCode: "",
    projectType: "",
    projectBudget: "",
    address: "",
    contactPerson: "",
    phone: "",
    company: "Enterprise Inventory ERP (Demo)",
    email: ""
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [resultDialog, setResultDialog] = useState<{
    isOpen: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: 'success',
    title: "",
    message: ""
  });

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchProjectData = async () => {
    try {
      setIsLoadingData(true);
      
      // First, get all projects to find the one we want to edit
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PROJECTS}`, {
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
        const projectId = parseInt(id || '0');
        const project = data.data.find((p: Project) => p.ProjectId === projectId);
        
        if (project) {
          setFormData({
            projectName: project.ProjectName || "",
            projectCode: project.ProjectCode || "",
            projectType: project.ProjectType || "",
            projectBudget: project.ProjectBudget ? project.ProjectBudget.toString() : "",
            address: project.Address || "",
            contactPerson: project.ContactPerson || "",
            phone: project.Phone || "",
            company: project.Company || "Enterprise Inventory ERP (Demo)",
            email: project.Email || ""
          });
        } else {
          setResultDialog({
            isOpen: true,
            type: 'error',
            title: 'Project Not Found',
            message: 'The project you are trying to edit was not found.'
          });
        }
      } else {
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Error Loading Project',
          message: data.message || 'Failed to load project data.'
        });
      }
    } catch (error) {
      console.error('Error fetching project data:', error);
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Network Error',
        message: 'Failed to connect to the server. Please check your connection and try again.'
      });
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchProjectData();
    }
  }, [id]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBudgetInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, ''); // Only allow numbers, no commas
    handleInputChange(e.target.name, value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const projectId = parseInt(id || '0');
      
      const requestBody = {
        ProjectId: projectId,
        ProjectName: formData.projectName,
        ProjectCode: formData.projectCode,
        ProjectType: formData.projectType,
        ProjectBudget: parseFloat(formData.projectBudget) || 0,
        Address: formData.address,
        ContactPerson: formData.contactPerson,
        Phone: formData.phone,
        Company: formData.company,
        IsActive: "1", // Optional field as mentioned
        Email: formData.email
      };

      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.UPDATE_PROJECT}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: ApiResponse = await response.json();

      if (data.status === 0) {
        // Success - Show success dialog with checkmark icon
        setResultDialog({
          isOpen: true,
          type: 'success',
          title: 'Success!',
          message: data.message || 'Project updated successfully!'
        });
        
        // Navigate to Projects page after successful update
        setTimeout(() => {
          navigate("/projects");
        }, 2000); // Wait 2 seconds to show the success message
      } else {
        // Error - Show error dialog with X icon
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Error!',
          message: data.message || 'Failed to update project. Please try again.'
        });
      }
    } catch (error) {
      console.error('Error updating project:', error);
      // Network Error - Show error dialog with X icon
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Network Error!',
        message: 'Failed to connect to the server. Please check your connection and try again.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const closeResultDialog = () => {
    setResultDialog(prev => ({ ...prev, isOpen: false }));
  };

  if (isLoadingData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading project data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-primary shadow-lg">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <Link to="/projects">
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                Edit Project
              </h1>
              <p className="text-primary-foreground/80 text-sm">
                Update project information
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8">
          <div className="max-w-4xl mx-auto">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Project Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Briefcase className="w-5 h-5 mr-2 text-primary" />
                    Project Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="projectName" className="text-foreground">
                        Project Name *
                      </Label>
                      <Input
                        id="projectName"
                        value={formData.projectName}
                        onChange={(e) => handleInputChange("projectName", e.target.value)}
                        placeholder="Enter project name"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="projectCode" className="text-foreground">
                        Project Code *
                      </Label>
                      <Input
                        id="projectCode"
                        value={formData.projectCode}
                        onChange={(e) => handleInputChange("projectCode", e.target.value)}
                        placeholder="Enter project code"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="projectType" className="text-foreground">
                        Project Type *
                      </Label>
                      <Input
                        id="projectType"
                        value={formData.projectType}
                        onChange={(e) => handleInputChange("projectType", e.target.value)}
                        placeholder="Enter project type"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="projectBudget" className="text-foreground">
                        Project Budget
                      </Label>
                      <Input
                        id="projectBudget"
                        name="projectBudget"
                        value={formData.projectBudget}
                        onChange={handleBudgetInput}
                        placeholder="Enter project budget (e.g., 50000)"
                        className="mt-2"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <Label htmlFor="address" className="text-foreground">
                        Address *
                      </Label>
                      <Textarea
                        id="address"
                        value={formData.address}
                        onChange={(e) => handleInputChange("address", e.target.value)}
                        placeholder="Enter complete project address"
                        className="mt-2"
                        rows={3}
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="contactPerson" className="text-foreground">
                        Contact Person *
                      </Label>
                      <Input
                        id="contactPerson"
                        value={formData.contactPerson}
                        onChange={(e) => handleInputChange("contactPerson", e.target.value)}
                        placeholder="Enter contact person name"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="phone" className="text-foreground">
                        Phone *
                      </Label>
                      <Input
                        id="phone"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        placeholder="Enter phone number"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="company" className="text-foreground">
                        Company *
                      </Label>
                      <Input
                        id="company"
                        value={formData.company}
                        onChange={(e) => handleInputChange("company", e.target.value)}
                        placeholder="Enter company name"
                        className="mt-2"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="email" className="text-foreground">
                        Email Address *
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        placeholder="Enter email address"
                        className="mt-2"
                        required
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-end">
                <Link to="/projects">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Cancel
                  </Button>
                </Link>
                <Button 
                  type="submit" 
                  variant="hero" 
                  size="lg" 
                  className="w-full sm:w-auto"
                  disabled={isLoading}
                >
                  <Save className="w-5 h-5 mr-2" />
                  {isLoading ? 'Updating...' : 'Update Project'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* Result Dialog */}
      <ResultDialog
        isOpen={resultDialog.isOpen}
        onClose={closeResultDialog}
        type={resultDialog.type}
        title={resultDialog.title}
        message={resultDialog.message}
      />
    </div>
  );
};

export default EditProject;
