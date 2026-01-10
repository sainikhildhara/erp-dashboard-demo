import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/shared/components/ui/dialog";
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  FileText, 
  Calendar,
  Eye,
  Loader2,
  CheckCircle,
  XCircle
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { API_CONFIG, getApiUrl, apiFetch } from "@/shared/config/api";
import AppBar from "@/shared/components/AppBar";
import { PrivilegeWrapper } from "@/shared/components/ui/privilege-components";

interface IndentItem {
  ProductCode: string;
  PartNumber: string;
  Status: string;
  IndentQty: number;
  Title: string;
  HasSerialNumber: number;
}

interface Indent {
  IndentNo: string;
  LocationID: number;
  CreatedOn: string;
  CreatedBy: string;
  IsAsset: boolean;
  IsConsumable: boolean;
  IsInternal: boolean;
  IsExternal: boolean;
  Company: string;
  Address: string;
  Status: string;
  IndentNumber: string;
  IndentItems: IndentItem[];
}

const RaiseIndent = () => {
  const isMobile = useIsMobile();
  const [selectedIndents, setSelectedIndents] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedIndentForDialog, setSelectedIndentForDialog] = useState<Indent | null>(null);
  const [showIndentTypeDialog, setShowIndentTypeDialog] = useState(false);
  const [indents, setIndents] = useState<Indent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [dialogMessage, setDialogMessage] = useState('');
  const [projectName, setProjectName] = useState<string>('');
  const [loadingProject, setLoadingProject] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [projectsMap, setProjectsMap] = useState<Record<number, string>>({});
  const [loadingProjects, setLoadingProjects] = useState(false);
  const navigate = useNavigate();

  // Get auth headers helper function
  const getAuthHeaders = (): Record<string, string> => {
    console.log("Token exists:", !!localStorage.getItem("constelli_access_token"));
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch indents from API
  const fetchIndents = async (startDate: string, endDate: string) => {
    setLoading(true);
    setError(null);
    try {
      const url = `${getApiUrl(API_CONFIG.ENDPOINTS.GET_INDENT_LIST)}?StartDate=${startDate}&EndDate=${endDate}&ProjectId=0`;
      console.log('Fetching indents from URL:', url); // Debug log
      console.log('Auth headers:', getAuthHeaders()); // Debug log
      const response = await apiFetch(url, {
        method: 'GET',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
      });
      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error('Access denied. You do not have permission to view indents.');
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      const responseData = await response.json();
      console.log('API Response:', responseData); // Debug log
      
      // Handle different response structures
      if (responseData.status === 1 && responseData.data) {
        // Standard API response with status and data fields (status 1 = success)
        setIndents(Array.isArray(responseData.data) ? responseData.data : []);
      } else if (Array.isArray(responseData)) {
        // Direct array response
        setIndents(responseData);
      } else {
        // Fallback: set empty array if structure is unexpected
        console.warn('Unexpected API response structure:', responseData);
        setIndents([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch indents');
      console.error('Error fetching indents:', err);
    } finally {
      setLoading(false);
    }
  };


  // Test function to debug API call
  const testApiCall = async () => {
    try {
      const url = `${getApiUrl(API_CONFIG.ENDPOINTS.GET_INDENT_LIST)}?StartDate=2025-09-09&EndDate=2025-09-20&ProjectId=0`;
      console.log('Testing direct API call to:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...getAuthHeaders(),
        },
        mode: 'cors',
        credentials: 'omit',
      });
      
      console.log('Test response status:', response.status);
      console.log('Test response ok:', response.ok);
      
      if (response.ok) {
        const testApiResponse = await response.json();
        console.log('Test API response:', testApiResponse);
      } else {
        console.log('Test API error:', response.status, response.statusText);
      }
    } catch (error) {
      console.log('Test API error:', error);
    }
  };
  
  // Call test function on component mount
  useEffect(() => {
    testApiCall();
  }, []);

  // Fetch project by ID
  const fetchProjectById = async (projectId: number): Promise<string> => {
    if (!projectId || projectId === 0) {
      console.log(`Project ID is 0 or invalid: ${projectId}`);
      return 'N/A';
    }
    
    setLoadingProject(true);
    setProjectName(''); // Reset project name when fetching new one
    try {
      const url = getApiUrl(`/api/Projects/${projectId}`);
      console.log(`Fetching project ${projectId} from:`, url);
      console.log(`Auth headers:`, getAuthHeaders());
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
      });
      
      console.log(`Project ${projectId} response status:`, response.status);
      console.log(`Project ${projectId} response ok:`, response.ok);
      
      if (response.ok) {
        const projectResponse = await response.json();
        console.log(`Project ${projectId} response data:`, projectResponse);
        
        // Check if response is wrapped in a structure or direct project object
        if (projectResponse.ProjectId) {
          // Direct project object
          console.log(`Fetched project ${projectId}:`, projectResponse);
          const projectName = projectResponse.ProjectName || 'N/A';
          setProjectName(projectName);
          return projectName;
        } else if (projectResponse.data && projectResponse.data.ProjectId) {
          // Wrapped response
          console.log(`Fetched project ${projectId} (wrapped):`, data.data);
          const projectName = data.data.ProjectName || 'N/A';
          setProjectName(projectName);
          return projectName;
        } else {
          console.warn(`Unexpected project response structure for ${projectId}:`, data);
          setProjectName('N/A');
          return 'N/A';
        }
      } else if (response.status === 404) {
        // If individual project endpoint doesn't exist, try fetching all projects
        console.log(`Project ${projectId} not found via individual endpoint, trying to fetch from list`);
        return await fetchProjectFromList(projectId);
      } else {
        const errorText = await response.text();
        console.warn(`Failed to fetch project ${projectId}: ${response.status} - ${errorText}`);
        // Fallback to fetching all projects
        return await fetchProjectFromList(projectId);
      }
    } catch (error) {
      console.error(`Error fetching project ${projectId}:`, error);
      // Fallback to fetching all projects
      return await fetchProjectFromList(projectId);
    } finally {
      setLoadingProject(false);
    }
  };

  // Fallback: Fetch all projects and find the one by ID
  const fetchProjectFromList = async (projectId: number): Promise<string> => {
    try {
      console.log(`Fetching all projects to find project ${projectId}`);
      const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_PROJECTS);
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
      });

      if (response.ok) {
        const projectsResponse = await response.json();
        console.log(`All projects response:`, projectsResponse);
        
        let projects = [];
        if (projectsResponse.status === 0 && projectsResponse.data && Array.isArray(projectsResponse.data)) {
          projects = projectsResponse.data;
        } else if (Array.isArray(projectsResponse)) {
          projects = projectsResponse;
        }

        const project = projects.find((projectItem: any) => projectItem.ProjectId === projectId);
        if (project) {
          const projectName = project.ProjectName || 'N/A';
          console.log(`Found project ${projectId}: ${projectName}`);
          setProjectName(projectName);
          return projectName;
        } else {
          console.warn(`Project ${projectId} not found in projects list`);
          setProjectName('N/A');
          return 'N/A';
        }
      } else {
        console.warn(`Failed to fetch projects list: ${response.status}`);
        setProjectName('N/A');
        return 'N/A';
      }
    } catch (error) {
      console.error(`Error fetching projects list:`, error);
      setProjectName('N/A');
      return 'N/A';
    }
  };

  // Fetch all projects and create a map
  const fetchAllProjects = async () => {
    setLoadingProjects(true);
    try {
      const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_PROJECTS);
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
      });

      if (response.ok) {
        const projectsResponse = await response.json();
        let projects = [];
        if (projectsResponse.status === 0 && projectsResponse.data && Array.isArray(projectsResponse.data)) {
          projects = projectsResponse.data;
        } else if (Array.isArray(projectsResponse)) {
          projects = projectsResponse;
        }

        // Create a map of ProjectId -> ProjectName
        const projectNameMap: Record<number, string> = {};
        projects.forEach((projectItem: any) => {
          if (projectItem.ProjectId) {
            projectNameMap[projectItem.ProjectId] = projectItem.ProjectName || 'N/A';
          }
        });
        setProjectsMap(projectNameMap);
        console.log('Projects map created:', projectNameMap);
      } else {
        console.warn('Failed to fetch projects:', response.status);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoadingProjects(false);
    }
  };

  // Validate date string (YYYY-MM-DD format)
  const isValidDate = (dateString: string): boolean => {
    if (!dateString || dateString.length !== 10) {
      return false;
    }
    // Check format matches YYYY-MM-DD
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return false;
    }
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date.getTime());
  };

  // Load indents on component mount and when dates change (only if dates are valid)
  useEffect(() => {
    // Only fetch if both dates are valid
    if (isValidDate(startDate) && isValidDate(endDate)) {
      // Add a small delay to debounce rapid changes
      const timeoutId = setTimeout(() => {
        fetchIndents(startDate, endDate);
      }, 300); // 300ms debounce

      return () => clearTimeout(timeoutId);
    }
  }, [startDate, endDate]);

  // Fetch projects on component mount
  useEffect(() => {
    fetchAllProjects();
  }, []);

  // Fetch project when indent is selected for dialog
  useEffect(() => {
    if (selectedIndentForDialog && selectedIndentForDialog.LocationID) {
      console.log(`Fetching project for LocationID: ${selectedIndentForDialog.LocationID}`);
      fetchProjectById(selectedIndentForDialog.LocationID);
    } else {
      setProjectName('');
      setLoadingProject(false);
    }
  }, [selectedIndentForDialog]);

  // Delete indent function
  const deleteIndent = async (indentNo: string) => {
    setDeleting(true);
    try {
      const url = getApiUrl(API_CONFIG.ENDPOINTS.DELETE_INDENT);
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...getAuthHeaders(),
        },
        mode: API_CONFIG.REQUEST_CONFIG.mode,
        credentials: API_CONFIG.REQUEST_CONFIG.credentials,
        body: JSON.stringify({
          IndentNo: indentNo
        }),
      });
      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const deleteResponse = await response.json();
      
      if (deleteResponse.status === 0) {
        // Success
        setDialogMessage(deleteResponse.message || 'Indent deleted successfully');
        setShowSuccessDialog(true);
        setSelectedIndents([]);
        // Refresh the indents list
        fetchIndents(startDate, endDate);
      } else {
        // API returned error status
        setDialogMessage(deleteResponse.message || 'Failed to delete indent');
        setShowErrorDialog(true);
      }
    } catch (err) {
      setDialogMessage(err instanceof Error ? err.message : 'Failed to delete indent');
      setShowErrorDialog(true);
      console.error('Error deleting indent:', err);
    } finally {
      setDeleting(false);
    }
  };

  // Handle delete selected indents
  const handleDeleteSelected = async () => {
    if (selectedIndents.length === 0) return;

    // For now, delete the first selected indent
    // If you want to delete multiple, you'll need to loop through them
    const selectedIndent = filteredIndents.find(indent => 
      selectedIndents.includes(indent.IndentNumber)
    );
    
    if (selectedIndent) {
      await deleteIndent(selectedIndent.IndentNo);
    }
  };

  // Use API data directly since filtering is done on server side
  const filteredIndents = Array.isArray(indents) ? indents : [];

  const handleSelectIndent = (indentNumber: string) => {
    setSelectedIndents(prev => 
      prev.includes(indentNumber) 
        ? prev.filter(id => id !== indentNumber)
        : [...prev, indentNumber]
    );
  };

  const handleSelectAll = () => {
    setSelectedIndents(
      selectedIndents.length === filteredIndents.length 
        ? [] 
        : filteredIndents.map(indent => indent.IndentNumber)
    );
  };

  const handleRowClick = (indent: Indent) => {
    setSelectedIndentForDialog(indent);
    setIsDialogOpen(true);
  };

  const handleOpenDialog = (indent: Indent) => {
    setSelectedIndentForDialog(indent);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedIndentForDialog(null);
    setProjectName('');
    setLoadingProject(false);
  };

  const handleCreateIndent = () => {
    setShowIndentTypeDialog(true);
  };

  const handleIndentTypeSelection = (type: 'asset' | 'consumable') => {
    setShowIndentTypeDialog(false);
    navigate(`/create-indent?type=${type}`);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <AppBar 
        title="Raise Indent"
        subtitle="Create and manage indents for your organization"
        showLogo={false}
        backButton={
          <Link to="/">
            <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        }
      >
        <PrivilegeWrapper requiredPrivilege={['Add Indent', 'Raise Indent']}>
          <Button onClick={handleCreateIndent} variant="secondary" size="lg" className="shadow-lg w-full sm:w-auto hover:shadow-xl transition-all duration-300">
            <Plus className="w-5 h-5 mr-2" />
            Create Indent
          </Button>
        </PrivilegeWrapper>
      </AppBar>

      {/* Main Content */}
      <main className="bg-canvas h-[calc(100vh-120px)] overflow-y-auto">
        <div className="container mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* Filters */}
        <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-primary" />
              Filter Indents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="startDate" className="text-sm font-medium">
                  Start Date
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      const newValue = e.target.value;
                      // Only update if the date is complete (YYYY-MM-DD format, 10 characters)
                      // or if it's empty (to allow clearing)
                      if (newValue === '' || newValue.length === 10) {
                        setStartDate(newValue);
                      }
                    }}
                    onBlur={(e) => {
                      // Validate on blur and set to current date if invalid
                      const value = e.target.value;
                      if (value && !isValidDate(value)) {
                        setStartDate(new Date().toISOString().split('T')[0]);
                      }
                    }}
                    className="pl-10 h-12 shadow-sm"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="endDate" className="text-sm font-medium">
                  End Date
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      const newValue = e.target.value;
                      // Only update if the date is complete (YYYY-MM-DD format, 10 characters)
                      // or if it's empty (to allow clearing)
                      if (newValue === '' || newValue.length === 10) {
                        setEndDate(newValue);
                      }
                    }}
                    onBlur={(e) => {
                      // Validate on blur and set to current date if invalid
                      const value = e.target.value;
                      if (value && !isValidDate(value)) {
                        setEndDate(new Date().toISOString().split('T')[0]);
                      }
                    }}
                    className="pl-10 h-12 shadow-sm"
                  />
                </div>
              </div>
              
              <div className="flex items-end">
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="h-12 w-full shadow-sm"
                  onClick={() => {
                    setStartDate(new Date().toISOString().split('T')[0]);
                    setEndDate(new Date().toISOString().split('T')[0]);
                  }}
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Indents Table */}
        <Card className="mb-8 shadow-lg border-0 bg-white/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="w-5 h-5 mr-2 text-primary" />
              Indents List
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/30">
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedIndents.length === filteredIndents.length && filteredIndents.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="min-w-[150px]">Indent No</TableHead>
                    <TableHead className="min-w-[120px]">Type</TableHead>
                    <TableHead className="min-w-[100px]">Int/Ext</TableHead>
                    <TableHead className="min-w-[150px]">Project</TableHead>
                    <TableHead className="min-w-[150px]">Created By</TableHead>
                    <TableHead className="min-w-[120px]">Created On</TableHead>
                    <TableHead className="min-w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <div className="flex items-center justify-center">
                          <Loader2 className="w-6 h-6 animate-spin mr-2" />
                          Loading indents...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : error ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <div className="text-red-500">
                          Error loading indents: {error}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredIndents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <div className="text-gray-500">
                          No indents found for the selected date range.
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredIndents.map((indent) => (
                      <TableRow 
                        key={indent.IndentNumber}
                        className={`hover:bg-secondary/20 transition-colors duration-200 cursor-pointer ${
                          selectedIndents.includes(indent.IndentNumber) ? 'bg-primary/10' : ''
                        }`}
                        onClick={() => handleRowClick(indent)}
                      >
                        <TableCell>
                          <Checkbox
                            checked={selectedIndents.includes(indent.IndentNumber)}
                            onCheckedChange={() => handleSelectIndent(indent.IndentNumber)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{indent.IndentNumber}</TableCell>
                        <TableCell>
                          <Badge 
                            variant={indent.IsAsset ? "default" : "secondary"}
                            className="text-xs font-medium"
                          >
                            {indent.IsAsset ? "Asset" : indent.IsConsumable ? "Consumable" : "Unknown"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={indent.IsInternal ? "default" : "outline"}
                            className="text-xs font-medium"
                          >
                            {indent.IsInternal ? "Internal" : "External"}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {loadingProjects ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            projectsMap[indent.LocationID] || 'N/A'
                          )}
                        </TableCell>
                        <TableCell className="font-medium">{indent.CreatedBy}</TableCell>
                        <TableCell>{new Date(indent.CreatedOn).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-primary hover:text-primary/80"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDialog(indent);
                            }}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Indent Details Dialog - Moved outside the table */}
        {selectedIndentForDialog && (
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            if (!open) {
              handleCloseDialog();
            }
          }}>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle className="flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-primary" />
                  Indent Details - {selectedIndentForDialog.IndentNumber}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 p-4 bg-secondary/20 rounded-lg">
                                    <div>
                                      <Label className="text-sm font-medium text-muted-foreground">Indent Number</Label>
                                      <p className="font-semibold">{selectedIndentForDialog.IndentNumber}</p>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium text-muted-foreground">Type</Label>
                                      <Badge 
                                        variant={selectedIndentForDialog.IsAsset ? "default" : "secondary"}
                                        className="text-xs font-medium"
                                      >
                                        {selectedIndentForDialog.IsAsset ? "Asset" : selectedIndentForDialog.IsConsumable ? "Consumable" : "Unknown"}
                                      </Badge>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium text-muted-foreground">Created By</Label>
                                      <p className="font-semibold">{selectedIndentForDialog.CreatedBy}</p>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium text-muted-foreground">Created On</Label>
                                      <p className="font-semibold">{new Date(selectedIndentForDialog.CreatedOn).toLocaleDateString()}</p>
                                    </div>
                                    <div>
                                      <Label className="text-sm font-medium text-muted-foreground">Has serial number</Label>
                                      <div className="flex items-center">
                                        {selectedIndentForDialog.IndentItems.some(item => item.HasSerialNumber === 1) ? (
                                          <>
                                            <CheckCircle className="w-4 h-4 text-green-600 mr-1" />
                                            <span className="text-green-600 font-semibold">Yes</span>
                                          </>
                                        ) : (
                                          <>
                                            <XCircle className="w-4 h-4 text-red-600 mr-1" />
                                            <span className="text-red-600 font-semibold">No</span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                    {/* Show Company and Address for External indents */}
                                    {selectedIndentForDialog.IsExternal && (
                                      <>
                                        <div>
                                          <Label className="text-sm font-medium text-muted-foreground">Company</Label>
                                          <p className="font-semibold">{selectedIndentForDialog.Company || 'N/A'}</p>
                                        </div>
                                        <div>
                                          <Label className="text-sm font-medium text-muted-foreground">Address</Label>
                                          <p className="font-semibold">{selectedIndentForDialog.Address || 'N/A'}</p>
                                        </div>
                                      </>
                                    )}
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-muted-foreground mb-2 block">Products</Label>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product Name</TableHead>
                          <TableHead>Indent Qty</TableHead>
                          <TableHead>Count</TableHead>
                          <TableHead>Part Number</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedIndentForDialog.IndentItems.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-medium">{item.Title}</TableCell>
                            <TableCell className="font-semibold text-green-600">
                              {item.HasSerialNumber === 1 ? '-' : item.IndentQty}
                            </TableCell>
                            <TableCell className="font-semibold text-blue-600">
                              {item.HasSerialNumber === 1 ? item.IndentQty : '-'}
                            </TableCell>
                            <TableCell>{item.PartNumber}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Action Buttons */}
        {selectedIndents.length > 0 && (
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Badge variant="secondary" className="text-sm">
                    {selectedIndents.length} indent{selectedIndents.length > 1 ? 's' : ''} selected
                  </Badge>
                </div>
                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    onClick={() => setSelectedIndents([])}
                    size="sm"
                  >
                    Clear Selection
                  </Button>
                  <PrivilegeWrapper requiredPrivilege={['Delete Indent']}>
                    <Button
                      variant="destructive"
                      onClick={handleDeleteSelected}
                      disabled={deleting}
                      size="sm"
                    >
                      {deleting ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4 mr-2" />
                      )}
                      {deleting ? 'Deleting...' : 'Delete Selected'}
                    </Button>
                  </PrivilegeWrapper>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        </div>
      </main>

      {/* Create Indent Type Dialog */}
      <Dialog open={showIndentTypeDialog} onOpenChange={setShowIndentTypeDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Select Indent Type</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <Button
              onClick={() => handleIndentTypeSelection('asset')}
              className="h-24 flex flex-col space-y-2"
              variant="outline"
            >
              <FileText className="w-8 h-8" />
              <span>Asset Indent</span>
            </Button>
            <Button
              onClick={() => handleIndentTypeSelection('consumable')}
              className="h-24 flex flex-col space-y-2"
              variant="outline"
            >
              <FileText className="w-8 h-8" />
              <span>Consumable Indent</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-green-600">
              <CheckCircle className="w-5 h-5 mr-2" />
              Success
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-center text-gray-700">{dialogMessage}</p>
          </div>
          <div className="flex justify-center">
            <Button onClick={() => setShowSuccessDialog(false)}>
              OK
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Error Dialog */}
      <Dialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-red-600">
              <XCircle className="w-5 h-5 mr-2" />
              Error
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-center text-gray-700">{dialogMessage}</p>
          </div>
          <div className="flex justify-center">
            <Button onClick={() => setShowErrorDialog(false)}>
              OK
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RaiseIndent; 