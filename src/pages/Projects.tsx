import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Briefcase, ArrowLeft, Plus, Search, MapPin, Phone, Building2, User, Trash2, Edit, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { API_CONFIG } from "@/config/api";
import ResultDialog from "@/components/ui/result-dialog";
import { PrivilegeButton, PrivilegeWrapper } from "@/components/ui/privilege-components";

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
  data: Project[];
  TotalRecords: number;
}

interface DeleteApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: any;
  TotalRecords: number;
}

const Projects = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjects, setSelectedProjects] = useState<number[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
  const isMobile = useIsMobile();

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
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
      
      if (data.status === 0) {
        setProjects(data.data || []);
      } else {
        setError(data.message || 'Failed to fetch projects');
        setProjects([]);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
      setError('Failed to connect to the server. Please check your connection and try again.');
      setProjects([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleSelectProject = (projectId: number, checked: boolean) => {
    if (checked) {
      setSelectedProjects(prev => [...prev, projectId]);
    } else {
      setSelectedProjects(prev => prev.filter(id => id !== projectId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProjects(projects.map(project => project.ProjectId));
    } else {
      setSelectedProjects([]);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedProjects.length === 0) {
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'No Projects Selected',
        message: 'Please select at least one project to delete.'
      });
      return;
    }

    setIsDeleting(true);

    try {
      // Delete each selected project
      const deletePromises = selectedProjects.map(projectId => 
        fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DELETE_PROJECT}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ ProjectId: projectId }),
        }).then(response => response.json())
      );

      const results: DeleteApiResponse[] = await Promise.all(deletePromises);
      
      // Check if all deletions were successful
      const allSuccessful = results.every(result => result.status === 0);
      
      if (allSuccessful) {
        // Success - show success dialog
        setResultDialog({
          isOpen: true,
          type: 'success',
          title: 'Success!',
          message: results[0].message || `Successfully deleted ${selectedProjects.length} project${selectedProjects.length > 1 ? 's' : ''}.`
        });
        
        // Clear selection and refresh projects
        setSelectedProjects([]);
        // Refresh the projects list
        await fetchProjects();
      } else {
        // Some deletions failed
        const failedCount = results.filter(result => result.status !== 0).length;
        const failedMessages = results
          .filter(result => result.status !== 0)
          .map(result => result.message)
          .join(', ');
        
        setResultDialog({
          isOpen: true,
          type: 'error',
          title: 'Partial Deletion Failure',
          message: `Failed to delete ${failedCount} out of ${selectedProjects.length} projects. ${failedMessages}`
        });
      }
    } catch (error) {
      console.error('Error deleting projects:', error);
      setResultDialog({
        isOpen: true,
        type: 'error',
        title: 'Network Error!',
        message: 'Failed to connect to the server. Please check your connection and try again.'
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateProject = () => {
    if (selectedProjects.length === 1) {
      const projectId = selectedProjects[0];
      navigate(`/edit-project/${projectId}`);
    }
  };

  const filteredProjects = projects.filter(project => 
    project.ProjectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.ProjectCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.ProjectType.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (project.Company && project.Company.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (project.Email && project.Email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const isAllSelected = selectedProjects.length === filteredProjects.length && filteredProjects.length > 0;
  const isIndeterminate = selectedProjects.length > 0 && selectedProjects.length < filteredProjects.length;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const closeResultDialog = () => {
    setResultDialog(prev => ({ ...prev, isOpen: false }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading projects...</p>
        </div>
      </div>
    );
  }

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
                  Projects
                </h1>
                <p className="text-primary-foreground/80 text-sm">
                  Manage your project portfolio
                </p>
              </div>
            </div>
            <PrivilegeWrapper requiredPrivilege="Add Projects">
              <Link to="/create-project" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="shadow-lg w-full sm:w-auto hover:shadow-xl transition-all duration-300">
                  <Plus className="w-5 h-5 mr-2" />
                  Create Project
                </Button>
              </Link>
            </PrivilegeWrapper>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8 max-w-full">
          {/* Search */}
          <Card className="mb-8 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                <Input 
                  placeholder="Search projects by name, code, type, or company..."
                  className="pl-10 h-12 shadow-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Error Message */}
          {error && (
            <Card className="mb-6 shadow-lg border-0 bg-red-50 border-red-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2 text-red-600">
                  <div className="w-4 h-4 rounded-full bg-red-500" />
                  <p className="font-medium">Error loading projects</p>
                </div>
                <p className="text-red-600 text-sm mt-1">{error}</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={fetchProjects}
                  className="mt-3"
                >
                  Try Again
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Projects Display */}
          {isMobile ? (
            // Mobile Card Layout
            <div className="space-y-4">
              {filteredProjects.map((project) => (
                <Card 
                  key={project.ProjectId} 
                  className="shadow-lg border-0 bg-white/50 backdrop-blur-sm transition-all duration-300 hover:shadow-xl"
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <Checkbox
                          checked={selectedProjects.includes(project.ProjectId)}
                          onCheckedChange={(checked) => handleSelectProject(project.ProjectId, checked as boolean)}
                        />
                        <div>
                          <h3 className="text-lg font-semibold text-foreground">{project.ProjectName}</h3>
                          <p className="text-sm text-hint">{project.ProjectCode}</p>
                          <p className="text-sm text-hint">{project.Company || 'No company'}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {project.ProjectType}
                      </Badge>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2 text-sm">
                        <MapPin className="w-4 h-4 text-hint" />
                        <span className="truncate">{project.Address || 'No address'}</span>
                      </div>
                      
                      <div className="flex items-center space-x-2 text-sm">
                        <User className="w-4 h-4 text-hint" />
                        <span>{project.ContactPerson || 'No contact person'}</span>
                      </div>
                      
                      <div className="flex items-center space-x-2 text-sm">
                        <Phone className="w-4 h-4 text-hint" />
                        <span>{project.Phone || 'No phone'}</span>
                      </div>
                      
                      <div className="flex items-center space-x-2 text-sm">
                        <Building2 className="w-4 h-4 text-hint" />
                        <span className="font-medium">{formatCurrency(project.ProjectBudget)}</span>
                      </div>
                      
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="w-4 h-4 text-hint">@</span>
                        <span>{project.Email || 'No email'}</span>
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
                  <Briefcase className="w-5 h-5 mr-2 text-primary" />
                  Projects Portfolio ({filteredProjects.length} projects)
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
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
                        <TableHead className="min-w-[200px]">Project Name</TableHead>
                        <TableHead className="min-w-[150px]">Project Code</TableHead>
                        <TableHead className="min-w-[150px]">Project Type</TableHead>
                        <TableHead className="min-w-[120px]">Budget</TableHead>
                        <TableHead className="min-w-[250px]">Address</TableHead>
                        <TableHead className="min-w-[150px]">Contact Person</TableHead>
                        <TableHead className="min-w-[120px]">Phone</TableHead>
                        <TableHead className="min-w-[180px]">Company</TableHead>
                        <TableHead className="min-w-[200px]">Email</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredProjects.length > 0 ? (
                        filteredProjects.map((project) => (
                          <TableRow 
                            key={project.ProjectId}
                            className="hover:bg-secondary/20 transition-colors duration-200"
                          >
                            <TableCell>
                              <Checkbox
                                checked={selectedProjects.includes(project.ProjectId)}
                                onCheckedChange={(checked) => handleSelectProject(project.ProjectId, checked as boolean)}
                              />
                            </TableCell>
                            <TableCell className="font-medium">{project.ProjectName}</TableCell>
                            <TableCell className="text-muted-foreground">{project.ProjectCode}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-xs">
                                {project.ProjectType}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-medium">{formatCurrency(project.ProjectBudget)}</TableCell>
                            <TableCell className="max-w-[250px] truncate">{project.Address || 'No address'}</TableCell>
                            <TableCell>{project.ContactPerson || 'No contact person'}</TableCell>
                            <TableCell>{project.Phone || 'No phone'}</TableCell>
                            <TableCell>{project.Company || 'No company'}</TableCell>
                            <TableCell>{project.Email || 'No email'}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={10} className="h-24 text-center">
                            <div className="flex flex-col items-center justify-center space-y-4">
                              <Briefcase className="w-12 h-12 text-hint" />
                              <p className="text-hint text-lg">
                                {searchTerm ? 'No projects found matching your search' : 'No projects found'}
                              </p>
                              {!searchTerm && (
                                <PrivilegeWrapper requiredPrivilege="Add Projects">
                                  <Link to="/create-project">
                                    <Button variant="hero">
                                      <Plus className="w-5 h-5 mr-2" />
                                      Create Your First Project
                                    </Button>
                                  </Link>
                                </PrivilegeWrapper>
                              )}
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

          {/* Action Buttons */}
          {filteredProjects.length > 0 && (
            <Card className="mt-6 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
                  <div className="text-sm text-hint">
                    {selectedProjects.length > 0 ? (
                      <span>
                        {selectedProjects.length} project{selectedProjects.length > 1 ? 's' : ''} selected
                      </span>
                    ) : (
                      <span>Select projects to perform actions</span>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <PrivilegeButton
                      requiredPrivilege="Delete Projects"
                      variant="destructive"
                      size="lg"
                      disabled={selectedProjects.length === 0 || isDeleting}
                      onClick={handleDeleteSelected}
                      className="w-full sm:w-auto"
                    >
                      {isDeleting ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-5 h-5 mr-2" />
                          Delete ({selectedProjects.length})
                        </>
                      )}
                    </PrivilegeButton>
                    <PrivilegeWrapper requiredPrivilege="Edit Projects">
                      <PrivilegeButton
                        requiredPrivilege="Edit Projects"
                        variant="outline"
                        size="lg"
                        disabled={selectedProjects.length !== 1}
                        onClick={handleUpdateProject}
                        className="w-full sm:w-auto"
                      >
                        <Edit className="w-5 h-5 mr-2" />
                        Update Project
                      </PrivilegeButton>
                    </PrivilegeWrapper>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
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

export default Projects;
