import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save, Briefcase } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { API_CONFIG } from "@/config/api";
import ResultDialog from "@/components/ui/result-dialog";

const CreateProject = () => {
  const navigate = useNavigate();
  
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

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBudgetInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, ''); // Only allow numbers, no commas
    handleInputChange(e.target.name, value);
  };

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const requestBody = {
        ProjectName: formData.projectName,
        ProjectCode: formData.projectCode,
        ProjectType: formData.projectType,
        ProjectBudget: formData.projectBudget,
        Address: formData.address,
        ContactPerson: formData.contactPerson,
        Phone: formData.phone,
        Company: formData.company,
        Email: formData.email
      };

      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ADD_PROJECT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (data.status === 0) {
        // Success - Show success dialog with checkmark icon
        setResultDialog({
          isOpen: true,
          type: 'success',
          title: 'Success!',
          message: data.message || 'Project created successfully!'
        });
        
        // Reset form
        setFormData({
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
        
        // Navigate to Projects page after successful creation
        setTimeout(() => {
          navigate("/projects");
        }, 2000); // Wait 2 seconds to show the success message
      } else {
        // Error - Show error dialog with X icon
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Error!',
          message: data.message || 'Failed to create project. Please try again.'
        });
      }
    } catch (error) {
      console.error('Error creating project:', error);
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
                Create Project
              </h1>
              <p className="text-primary-foreground/80 text-sm">
                Add a new project to your portfolio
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
                        Project Type
                      </Label>
                      <Input
                        id="projectType"
                        value={formData.projectType}
                        onChange={(e) => handleInputChange("projectType", e.target.value)}
                        placeholder="Enter project type"
                        className="mt-2"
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
                        Address
                      </Label>
                      <Textarea
                        id="address"
                        value={formData.address}
                        onChange={(e) => handleInputChange("address", e.target.value)}
                        placeholder="Enter complete project address"
                        className="mt-2"
                        rows={3}
                      />
                    </div>

                    <div>
                      <Label htmlFor="contactPerson" className="text-foreground">
                        Contact Person
                      </Label>
                      <Input
                        id="contactPerson"
                        value={formData.contactPerson}
                        onChange={(e) => handleInputChange("contactPerson", e.target.value)}
                        placeholder="Enter contact person name"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="phone" className="text-foreground">
                        Phone
                      </Label>
                      <Input
                        id="phone"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        placeholder="Enter phone number"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="company" className="text-foreground">
                        Company
                      </Label>
                      <Input
                        id="company"
                        value={formData.company}
                        onChange={(e) => handleInputChange("company", e.target.value)}
                        placeholder="Enter company name"
                        className="mt-2"
                        disabled
                      />
                    </div>

                    <div>
                      <Label htmlFor="email" className="text-foreground">
                        Email Address
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        placeholder="Enter email address"
                        className="mt-2"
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
                  {isLoading ? 'Creating...' : 'Create Project'}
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

export default CreateProject;
