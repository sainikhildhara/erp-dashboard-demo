import React, { useState, useEffect } from "react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { ArrowLeft, Plus, Trash2, Eye, Loader2, FileText } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import AppBar from "@/shared/components/AppBar";
import { getApiUrl, API_CONFIG, apiFetch } from "@/shared/config/api";
import { PrivilegeWrapper } from "@/shared/components/ui/privilege-components";

// Interface for Project data
interface Project {
  ProjectId: number;
  ProjectName: string;
  ProjectCode: string;
  ProjectType: string;
  ProjectBudget: number;
  Address: string;
  ContactPerson: string;
  Phone: string;
  Company: string;
  CreatedDate: string;
  IsActive: boolean;
}

// Interface for transfer rows with status
interface TransferRow {
  transfer: Transfer;
  status: 'InTransit' | 'Transferred' | 'Rejected';
  statusCount: number;
  rowKey: string;
}
interface ProjectsResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Project[];
  TotalRecords: number;
}

// Interface for transfer rows with status
interface TransferRow {
  transfer: Transfer;
  status: 'InTransit' | 'Transferred' | 'Rejected';
  statusCount: number;
  rowKey: string;
}
// Interface for Transfer data
interface SerialNumber {
  SerialNumber: string;
}

// Interface for transfer rows with status
interface TransferRow {
  transfer: Transfer;
  status: 'InTransit' | 'Transferred' | 'Rejected';
  statusCount: number;
  rowKey: string;
}
interface TransferProduct {
  Id: number;
  ProductId: number;
  ProductName: string;
  PartNumber: string;
  InTransit: number;
  Transfered: number;
  Rejected: number;
  Status: number;
  LastUpdatedDate: string;
  UnitPrice: number;
  GstPer: number;
  Total: number;
  RejectDump: number;
  InvRef: string;
  IndentQty: number;
  IsAsset: boolean;
  IsConsumable: boolean;
  IsInternal: boolean;
  IsExternal: boolean;
  Company: string;
  CompanyAddress: string;
  SerialNumbers: SerialNumber[];
}

// Interface for transfer rows with status
interface TransferRow {
  transfer: Transfer;
  status: 'InTransit' | 'Transferred' | 'Rejected';
  statusCount: number;
  rowKey: string;
}
interface Transfer {
  IndentNo: string;
  STNNo: number;
  FromProjectID: number;
  ToProjectID: number;
  TransferDate: string;
  carriedby: string;
  Products: TransferProduct[];
}

// Interface for transfer rows with status
interface TransferRow {
  transfer: Transfer;
  status: 'InTransit' | 'Transferred' | 'Rejected';
  statusCount: number;
  rowKey: string;
}
// Deduplicate transfers by STNNo and merge their products
const deduplicateTransfers = (transfers: Transfer[]): Transfer[] => {
  const transferMap = new Map<number, Transfer>();
  transfers.forEach((transfer) => {
    // Skip if we already processed this STNNo to avoid duplicates
    if (rows.some(row => row.transfer.STNNo === transfer.STNNo)) {
      return;
    }    const stnNo = transfer.STNNo;
    if (transferMap.has(stnNo)) {
      const existingTransfer = transferMap.get(stnNo)!;
      existingTransfer.Products = [...existingTransfer.Products, ...transfer.Products];
    } else {
      transferMap.set(stnNo, { ...transfer });
    }
  });
  return Array.from(transferMap.values());
};

// Create transfer rows with proper status separation
const createTransferRows = (transfers: Transfer[]): TransferRow[] => {
  console.log("=== createTransferRows DEBUG ===");
  console.log("Input transfers:", transfers);  const rows: TransferRow[] = [];
  // Use transfers directly without deduplication to avoid wrong counts
  transfers.forEach((transfer) => {
    // Skip if we already processed this STNNo to avoid duplicates
    if (rows.some(row => row.transfer.STNNo === transfer.STNNo)) {
      return;
    }    console.log("Processing transfer STN-", transfer.STNNo);
    console.log("Transfer products:", transfer.Products);    const statusCounts = { InTransit: 0, Transferred: 0, Rejected: 0 };
    console.log("Initial statusCounts:", JSON.stringify(statusCounts));
    transfer.Products.forEach((product) => {
      const hasSerialNumbers = product.SerialNumbers.length > 0 &&
        product.SerialNumbers.some(sn => sn.SerialNumber && sn.SerialNumber.trim() !== '');

      if (hasSerialNumbers) {
        product.SerialNumbers.forEach((serial) => {
          if (serial.SerialNumber && serial.SerialNumber.trim() !== '') {
            if (serial.InTransit > 0) statusCounts.InTransit += serial.InTransit;
            if (serial.Transfered > 0) statusCounts.Transferred += serial.Transfered;
            if (serial.Rejected > 0) statusCounts.Rejected += serial.Rejected;
          }
        });
      } else {
        if (product.SerialNumbers.length > 0) {
          const productSerial = product.SerialNumbers[0];
          if (productSerial.InTransit > 0) statusCounts.InTransit += productSerial.InTransit;
          if (productSerial.Transfered > 0) statusCounts.Transferred += productSerial.Transfered;
          if (productSerial.Rejected > 0) statusCounts.Rejected += productSerial.Rejected;
        }
      }
    });

    Object.entries(statusCounts).forEach(([status, count]) => {
    console.log("Final statusCounts for STN-", transfer.STNNo, ":", JSON.stringify(statusCounts));      if (count > 0) {
        rows.push({
          transfer,
          status: status as 'InTransit' | 'Transferred' | 'Rejected',
          statusCount: count,
          rowKey: `${transfer.STNNo}-${status}`
        });
      }
    });
  });
  return rows;
  console.log("=== CREATED ROWS DEBUG ===");
  console.log("Created rows:", rows);};
const TransferInventory = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [filters, setFilters] = useState({
    fromDate: new Date().toISOString().split('T')[0],
    toDate: new Date().toISOString().split('T')[0],
    source: "",
    destination: "",
    transfer: false,
    inTransit: false,
    rejected: false
  });

  const [selectedTransfers, setSelectedTransfers] = useState<number[]>([]);
  const [selectedTransferDetails, setSelectedTransferDetails] = useState<Transfer | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [transfersLoading, setTransfersLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<string>("");

  // Get auth headers helper function
  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch projects from API
  const fetchProjects = async () => {
    setProjectsLoading(true);
    try {
      const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_PROJECTS);
      console.log("Fetching projects from URL:", url);
      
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
      
      console.log("Projects response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: ProjectsResponse = await response.json();
      console.log("Projects API Response:", data);
      
      if (data.status === 0 && data.data) {
        setProjects(Array.isArray(data.data) ? data.data : []);
        console.log("Updated projects:", Array.isArray(data.data) ? data.data : []);
      } else {
        console.warn("Unexpected projects API response structure:", data);
        setProjects([]);
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
      setProjects([]);
    } finally {
      setProjectsLoading(false);
    }
  };

  // Fetch a single project by ID
  const fetchProjectById = async (projectId: number): Promise<Project | null> => {
    try {
      const url = getApiUrl(`/api/Projects/${projectId}`);
      console.log(`Fetching project ${projectId} from:`, url);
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
      
      console.log(`Project ${projectId} response status:`, response.status);
      
      if (response.ok) {
        const projectResponse = await response.json();
        // Check if response is wrapped in a structure or direct project object
        if (projectResponse.ProjectId) {
          // Direct project object
          console.log(`Fetched project ${projectId}:`, projectResponse);
          return projectResponse as Project;
        } else if (projectResponse.data && projectResponse.data.ProjectId) {
          // Wrapped response
          console.log(`Fetched project ${projectId} (wrapped):`, projectResponse.data);
          return projectResponse.data as Project;
        } else {
          console.warn(`Unexpected project response structure for ${projectId}:`, projectResponse);
          return null;
        }
      } else {
        const errorText = await response.text();
        console.warn(`Failed to fetch project ${projectId}: ${response.status} - ${errorText}`);
        return null;
      }
    } catch (error) {
      console.error(`Error fetching project ${projectId}:`, error);
      return null;
    }
  };

  // Fetch missing projects for transfers
  const fetchMissingProjects = async (transfers: Transfer[]) => {
    if (!transfers || transfers.length === 0) {
      return;
    }

    // Extract all unique project IDs from transfers
    const projectIds = new Set<number>();
    transfers.forEach(transfer => {
      if (transfer.FromProjectID && transfer.FromProjectID > 0) {
        projectIds.add(transfer.FromProjectID);
      }
      if (transfer.ToProjectID && transfer.ToProjectID > 0) {
        projectIds.add(transfer.ToProjectID);
      }
    });

    if (projectIds.size === 0) {
      console.log("No project IDs found in transfers");
      return;
    }

    // Find which project IDs are missing from the current projects array
    const existingProjectIds = new Set(projects.map(p => p.ProjectId));
    const missingProjectIds = Array.from(projectIds).filter(id => !existingProjectIds.has(id));

    if (missingProjectIds.length === 0) {
      console.log("All projects are already loaded");
      return; // All projects are already loaded
    }

    console.log("Missing project IDs from transfers:", missingProjectIds);
    console.log("Current projects in state:", projects.map(p => ({ id: p.ProjectId, name: p.ProjectName })));

    // First, try fetching all projects again to see if we get different results
    // (This handles cases where the initial fetch might have been filtered)
    try {
      console.log("Attempting to fetch all projects again to find missing ones");
      const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_PROJECTS);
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
      
      if (response.ok) {
        const data: ProjectsResponse = await response.json();
        if (data.status === 0 && data.data) {
          const allProjects = Array.isArray(data.data) ? data.data : [];
          // Find projects that were missing
          const foundProjects = allProjects.filter(p => missingProjectIds.includes(p.ProjectId));
          if (foundProjects.length > 0) {
            console.log("Found missing projects from full fetch:", foundProjects.map(p => ({ id: p.ProjectId, name: p.ProjectName })));
            setProjects(prev => {
              // Avoid duplicates
              const existingIds = new Set(prev.map(p => p.ProjectId));
              const newProjects = foundProjects.filter(p => !existingIds.has(p.ProjectId));
              if (newProjects.length > 0) {
                console.log("Adding projects to state:", newProjects.map(p => ({ id: p.ProjectId, name: p.ProjectName })));
                return [...prev, ...newProjects];
              }
              return prev;
            });
          }
          
          // Update the list of still missing IDs
          const stillMissingIds = missingProjectIds.filter(id => 
            !foundProjects.some(p => p.ProjectId === id)
          );
          
          // If there are still missing projects, try fetching them individually
          if (stillMissingIds.length > 0) {
            console.log("Still missing projects, trying individual fetches:", stillMissingIds);
            const missingProjects = await Promise.all(
              stillMissingIds.map(id => fetchProjectById(id))
            );

            // Filter out null results
            const validProjects = missingProjects.filter((p): p is Project => p !== null);
            
            if (validProjects.length > 0) {
              console.log("Found additional projects from individual fetches:", validProjects.map(p => ({ id: p.ProjectId, name: p.ProjectName })));
              setProjects(prev => {
                // Avoid duplicates
                const existingIds = new Set(prev.map(p => p.ProjectId));
                const newProjects = validProjects.filter(p => !existingIds.has(p.ProjectId));
                if (newProjects.length > 0) {
                  console.log("Adding individually fetched projects to state:", newProjects.map(p => ({ id: p.ProjectId, name: p.ProjectName })));
                  return [...prev, ...newProjects];
                }
                return prev;
              });
            }
          }
        }
      }
    } catch (error) {
      console.error("Error fetching all projects as fallback:", error);
    }
  };

  // Fetch transfers from API
  const fetchTransfers = async () => {
    setTransfersLoading(true);
    try {
      // Get project IDs from selected source and destination
      const fromProjectId = filters.source ? 
        projects.find(p => p.ProjectName === filters.source)?.ProjectId || 0 : 0;
      const toProjectId = filters.destination ? 
        projects.find(p => p.ProjectName === filters.destination)?.ProjectId || 0 : 0;

      const url = getApiUrl(`/api/GetTransfers?StartDate=${filters.fromDate}&EndDate=${filters.toDate}&FromProjectID=${fromProjectId}&ToProjectID=${toProjectId}`);
      console.log("Fetching transfers from URL:", url);
      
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
      
      console.log("Transfers response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: Transfer[] = await response.json();
      console.log("Transfers API Response:", data);
      
      if (Array.isArray(data)) {
        setTransfers(data);
        console.log("Updated transfers:", data);
        
        // Fetch missing projects for the transfers
        await fetchMissingProjects(data);
      } else {
        console.warn("Unexpected transfers API response structure:", data);
        setTransfers([]);
      }
    } catch (error) {
      console.error("Error fetching transfers:", error);
      setTransfers([]);
    } finally {
      setTransfersLoading(false);
    }
  };

  // Delete selected transfers
  const deleteTransfers = async () => {
    if (selectedTransfers.length === 0) {
      setDeleteMessage("No transfers selected for deletion.");
      return;
    }

    setIsDeleting(true);
    setDeleteMessage("");

    try {
      // Delete each selected transfer
      const deletePromises = selectedTransfers.map(async (stnNo) => {
        const url = getApiUrl('/api/deleteTransitTableLog');
        console.log(`Deleting transfer STN-${stnNo} from URL:`, url);
        
        const response = await apiFetch(url, {
          method: "DELETE",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          body: JSON.stringify({
            STNNo: stnNo
          }),
          mode: "cors",
          credentials: "omit",
        });

        console.log(`Delete response for STN-${stnNo} status:`, response.status);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const deleteResponse = await response.json();
        console.log(`Delete API Response for STN-${stnNo}:`, deleteResponse);
        
        return { stnNo, success: deleteResponse.status === 0, message: deleteResponse.message };
      });

      const deleteResults = await Promise.all(deletePromises);
      
      // Check results
      const successfulDeletes = deleteResults.filter(deleteResult => deleteResult.success);
      const failedDeletes = deleteResults.filter(deleteResult => !deleteResult.success);
      
      if (successfulDeletes.length === selectedTransfers.length) {
        // All successful - show success message from API
        const successMessages = successfulDeletes.map(deleteResult => deleteResult.message).filter(message => message);
        if (successMessages.length > 0) {
          setDeleteMessage(successMessages[0]); // Use the first success message from API
        } else {
          setDeleteMessage(`Successfully deleted ${successful.length} transfer(s).`);
        }
        // Refresh the transfers list
        await fetchTransfers();
        // Clear selection
        setSelectedTransfers([]);
      } else if (successful.length > 0) {
        setDeleteMessage(`Partially successful: ${successful.length} deleted, ${failed.length} failed.`);
        // Refresh the transfers list
        await fetchTransfers();
        // Clear selection
        setSelectedTransfers([]);
      } else {
        setDeleteMessage(`Failed to delete transfers. ${failed.map(f => f.message || 'Unknown error').join(', ')}`);
      }
      
    } catch (error) {
      console.error("Error deleting transfers:", error);
      setDeleteMessage(`Error deleting transfers: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Get project name by ID
  const getProjectName = (projectId: number): string => {
    if (!projectId || projectId === 0) {
      return "N/A";
    }
    const project = projects.find(p => p.ProjectId === projectId);
    if (project) {
      return project.ProjectName;
    }
    // If project not found, log it for debugging
    console.warn(`Project ${projectId} not found in projects array. Current projects:`, projects.map(p => p.ProjectId));
    return `Project ${projectId}`;
  };

  // Get status text based on product status (updated logic)
  const getStatusText = (product: TransferProduct): string => {
    if (product.InTransit > 0) return "In Transit";
    if (product.Transfered > 0) return "Transferred";
    if (product.Rejected > 0) return "Rejected";
    return "Unknown";
  };

  // Get status badge variant
  const getStatusVariant = (product: TransferProduct): "default" | "secondary" | "destructive" => {
    if (product.InTransit > 0) return "secondary";
    if (product.Transfered > 0) return "default";
    if (product.Rejected > 0) return "destructive";
    return "secondary";
  };

  // Load projects on component mount
  useEffect(() => {
    fetchProjects();
  }, []);

  // Fetch transfers when filters change
  useEffect(() => {
    if (projects.length > 0) {
      fetchTransfers();
    }
  }, [filters]);

  // Fetch missing projects whenever transfers change (but not when projects change to avoid loops)
  useEffect(() => {
    if (transfers.length > 0 && projects.length > 0) {
      // Use a small delay to ensure state is stable
      const timeoutId = setTimeout(() => {
        fetchMissingProjects(transfers);
      }, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [transfers]);

  const handleTransferSelection = (stnNo: number, checked: boolean) => {
    if (checked) {
      setSelectedTransfers(prev => {
        // Avoid duplicates
        if (prev.includes(stnNo)) return prev;
        return [...prev, stnNo];
      });
    } else {
      setSelectedTransfers(prev => prev.filter(id => id !== stnNo));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      // Get unique STNNo values from all filtered rows
      const uniqueStnNos = Array.from(new Set(filteredTransferRows.map(r => r.transfer.STNNo)));
      setSelectedTransfers(uniqueStnNos);
    } else {
      setSelectedTransfers([]);
    }
  };

  const handleDelete = () => {
    deleteTransfers();
  };

  const handleNewTransfer = () => {
    navigate("/new-transfer");
  };

  const handleCreateGatePass = (transfer: Transfer) => {
    console.log('=== CREATING GATE PASS DEBUG ===');
    console.log('Transfer object:', transfer);
    console.log('Transfer STN:', transfer.STNNo);
    console.log('Transfer Products:', transfer.Products);
    console.log('Number of products:', transfer.Products?.length);
    
    if (transfer.Products && transfer.Products.length > 0) {
      transfer.Products.forEach((product, index) => {
        console.log(`Product ${index}:`, {
          Id: product.Id,
          ProductName: product.ProductName,
          Transfered: product.Transfered,
          UnitPrice: product.UnitPrice,
          InTransit: product.InTransit,
          Rejected: product.Rejected,
          IsInternal: product.IsInternal,
          IsExternal: product.IsExternal
        });
      });
    }
    
    // Check if the transfer is internal or external based on the first product
    // (assuming all products in a transfer have the same internal/external status)
    const isInternal = transfer.Products && transfer.Products.length > 0 && transfer.Products[0].IsInternal;
    const isExternal = transfer.Products && transfer.Products.length > 0 && transfer.Products[0].IsExternal;
    
    console.log('Transfer type check:', { isInternal, isExternal });
    
    // Navigate to appropriate Gate Pass page based on transfer type
    if (isInternal) {
      console.log('Navigating to Internal Gate Pass page');
      navigate('/generate-internal-gate-pass', {
        state: {
          transferData: transfer,
          fromTransfer: true
        }
      });
    } else if (isExternal) {
      console.log('Navigating to External Gate Pass page');
      navigate('/generate-gate-pass', {
        state: {
          transferData: transfer,
          fromTransfer: true
        }
      });
    } else {
      console.log('Unknown transfer type, defaulting to External Gate Pass page');
      navigate('/generate-gate-pass', {
        state: {
          transferData: transfer,
          fromTransfer: true
        }
      });
    }
    
    console.log('=== END CREATING GATE PASS DEBUG ===');
  };

  const handleViewDetails = (transfer: Transfer, status: string) => {
    setSelectedTransferDetails(transfer);
    setSelectedStatus(status);
    setIsDetailsDialogOpen(true);
  };

  // Filter transfers based on current filters and remove duplicates
  const transferRows = createTransferRows(transfers);
  const filteredTransferRows = transferRows
    .filter((row) => {
      const statusMatch = (!filters.transfer && !filters.inTransit && !filters.rejected) || 
                         (filters.transfer && row.status === 'Transferred') || 
                         (filters.inTransit && row.status === 'InTransit') || 
                         (filters.rejected && row.status === 'Rejected');
      
      return statusMatch;
    });
  return (
    <div className="min-h-screen bg-background">
      <AppBar
        title="Transfer Inventory"
        subtitle="Manage inventory transfers between locations"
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
          <PrivilegeWrapper requiredPrivilege={['Create Transfer', 'Add Transfer', 'Transfer Inventory']}>
            <Button
              variant="secondary"
              size="lg"
              onClick={handleNewTransfer}
              className="shadow-lg w-full sm:w-auto hover:shadow-xl transition-all duration-300"
            >
              <Plus className="w-5 h-5 mr-2" />
              New Transfer
            </Button>
          </PrivilegeWrapper>
        }
      />

      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8">
          {/* Filters Section */}
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm mb-8">
            <CardHeader>
              <CardTitle>Filters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* From Date */}
                <div className="space-y-2">
                  <Label htmlFor="fromDate">From Date</Label>
                  <Input
                    id="fromDate"
                    type="date"
                    value={filters.fromDate}
                    onChange={(e) => setFilters(prev => ({ ...prev, fromDate: e.target.value }))}
                    className="h-12 shadow-sm"
                  />
                </div>

                {/* To Date */}
                <div className="space-y-2">
                  <Label htmlFor="toDate">To Date</Label>
                  <Input
                    id="toDate"
                    type="date"
                    value={filters.toDate}
                    onChange={(e) => setFilters(prev => ({ ...prev, toDate: e.target.value }))}
                    className="h-12 shadow-sm"
                  />
                </div>

                {/* Source */}
                <div className="space-y-2">
                  <Label htmlFor="source">Source</Label>
                  <select
                    id="source"
                    value={filters.source}
                    onChange={(e) => setFilters(prev => ({ ...prev, source: e.target.value }))}
                    disabled={projectsLoading}
                    className="w-full h-12 px-3 py-2 border border-input rounded-md bg-background text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                  >
                    <option value="">All Sources</option>
                    {projects.map((project) => (
                      <option key={project.ProjectId} value={project.ProjectName}>
                        {project.ProjectName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Destination */}
                <div className="space-y-2">
                  <Label htmlFor="destination">Destination</Label>
                  <select
                    id="destination"
                    value={filters.destination}
                    onChange={(e) => setFilters(prev => ({ ...prev, destination: e.target.value }))}
                    disabled={projectsLoading}
                    className="w-full h-12 px-3 py-2 border border-input rounded-md bg-background text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                  >
                    <option value="">All Destinations</option>
                    {projects.map((project) => (
                      <option key={project.ProjectId} value={project.ProjectName}>
                        {project.ProjectName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Status Checkboxes */}
              <div className="flex flex-wrap gap-6">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="transfer"
                    checked={filters.transfer}
                    onCheckedChange={(checked) => setFilters(prev => ({ ...prev, transfer: checked as boolean }))}
                  />
                  <Label htmlFor="transfer" className="text-sm font-medium">Transferred</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="inTransit"
                    checked={filters.inTransit}
                    onCheckedChange={(checked) => setFilters(prev => ({ ...prev, inTransit: checked as boolean }))}
                  />
                  <Label htmlFor="inTransit" className="text-sm font-medium">In Transit</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="rejected"
                    checked={filters.rejected}
                    onCheckedChange={(checked) => setFilters(prev => ({ ...prev, rejected: checked as boolean }))}
                  />
                  <Label htmlFor="rejected" className="text-sm font-medium">Rejected</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <PrivilegeWrapper requiredPrivilege={['Delete Transfers', 'Delete Transfer']}>
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <Button
                variant="destructive"
                size="lg"
                onClick={handleDelete}
                disabled={selectedTransfers.length === 0 || isDeleting}
                className="shadow-lg hover:shadow-xl transition-all duration-300"
              >
                {isDeleting ? (
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="w-5 h-5 mr-2" />
                )}
                {isDeleting ? 'Deleting...' : `Delete (${selectedTransfers.length})`}
              </Button>
            </div>
          </PrivilegeWrapper>

          {/* Delete Message */}
          {deleteMessage && (
            <div className={`mb-4 p-4 rounded-lg ${
              deleteMessage.includes('Successfully') || deleteMessage.includes('successful') 
                ? 'bg-green-100 text-green-800 border border-green-200' 
                : 'bg-red-100 text-red-800 border border-red-200'
            }`}>
              {deleteMessage}
            </div>
          )}

          {/* Transfers Table */}
          <Card className="shadow-lg border-0 bg-white/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Transfer History</CardTitle>
            </CardHeader>
            <CardContent>
              {transfersLoading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading transfers...</p>
                </div>
              ) : isMobile ? (
                // Mobile Cards Layout
                <div className="space-y-4">
                  {filteredTransferRows.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground text-lg">No transfers found</p>
                      <p className="text-muted-foreground text-sm">Try adjusting your filters</p>
                    </div>
                  ) : (
                    filteredTransferRows.map((row) => (
                      <Card key={row.rowKey} className="shadow-md">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center space-x-3">
                              <Checkbox
                                checked={selectedTransfers.includes(row.transfer.STNNo)}
                                onCheckedChange={(checked) => handleTransferSelection(row.transfer.STNNo, checked as boolean)}
                                disabled={isDeleting}
                              />
                              <div>
                                <h3 className="font-bold text-lg">STN-{row.transfer.STNNo}</h3>
                                <p className="text-sm text-muted-foreground">{new Date(row.transfer.TransferDate).toLocaleDateString()}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                row.status === 'Transferred' ? 'bg-green-100 text-green-800' :
                                row.status === 'InTransit' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'}                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {row.status}                              </span>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div>
                              <Label className="text-xs text-muted-foreground">Source → Destination</Label>
                              <p className="text-sm">{getProjectName(row.transfer.FromProjectID)} → {getProjectName(row.transfer.ToProjectID)}</p>
                            </div>
                            <div>
                              <Label className="text-xs text-muted-foreground">Products</Label>
                              <p className="text-sm">{row.statusCount} items</p>
                            </div>
                          </div>
                          
                          <div className="flex justify-end space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDetails(row.transfer, row.status)}
                              disabled={isDeleting}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View Details
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              ) : (
                // Desktop Table Layout
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50 sticky top-0">
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium w-12">
                          <Checkbox
                            checked={filteredTransferRows.length > 0 && 
                              Array.from(new Set(filteredTransferRows.map(r => r.transfer.STNNo))).every(stnNo => selectedTransfers.includes(stnNo))}
                            onCheckedChange={handleSelectAll}
                            disabled={isDeleting}
                          />
                        </th>
                        <th className="text-left p-4 font-medium">STN No</th>
                        <th className="text-left p-4 font-medium">Transfer Date</th>
                        <th className="text-left p-4 font-medium">Status</th>
                        <th className="text-left p-4 font-medium">Quantity</th>
                        <th className="text-left p-4 font-medium">Source → Destination</th>
                        <th className="text-left p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransferRows.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8">
                            <p className="text-muted-foreground text-lg">No transfers found</p>
                            <p className="text-muted-foreground text-sm">Try adjusting your filters</p>
                          </td>
                        </tr>
                      ) : (
                        filteredTransferRows.map((row, index) => (
                          <tr
                            key={row.rowKey}
                            className={`border-b transition-colors ${
                              selectedTransfers.includes(row.transfer.STNNo) 
                                ? 'bg-blue-50 hover:bg-blue-100' 
                                : index % 2 === 0 
                                  ? 'bg-white' 
                                  : 'bg-muted/30'
                            } hover:bg-muted/50`}
                          >
                            <td className="p-4">
                              <Checkbox
                                checked={selectedTransfers.includes(row.transfer.STNNo)}
                                onCheckedChange={(checked) => handleTransferSelection(row.transfer.STNNo, checked as boolean)}
                                disabled={isDeleting}
                              />
                            </td>
                            <td className="p-4 font-medium">STN-{row.transfer.STNNo}</td>
                            <td className="p-4 text-sm">
                              {new Date(row.transfer.TransferDate).toLocaleDateString()}
                            </td>
                            <td className="p-4">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                row.status === 'Transferred' ? 'bg-green-100 text-green-800' :
                                row.status === 'InTransit' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {row.status}
                              </span>
                            </td>
                            <td className="p-4 font-medium text-center">
                              {row.statusCount}
                            </td>
                            <td className="p-4 text-sm">
                              {getProjectName(row.transfer.FromProjectID)} → {getProjectName(row.transfer.ToProjectID)}
                            </td>
                            <td className="p-4">
                              <div className="flex space-x-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleViewDetails(row.transfer, row.status)}
                                  disabled={isDeleting}
                                >
                                  <Eye className="w-4 h-4 mr-1" />
                                  View Details
                                </Button>
                              </div>
                            </td>
                          </tr>                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Transfer Details - ${selectedStatus} Dialog */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="max-w-6xl max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Eye className="w-5 h-5 mr-2 text-primary" />
              Transfer Details - ${selectedStatus} - STN-{selectedTransferDetails?.STNNo}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 overflow-y-auto">
            {selectedTransferDetails && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 bg-secondary/20 rounded-lg">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">STN No</Label>
                    <p className="font-semibold">STN-{selectedTransferDetails.STNNo}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Transfer Date</Label>
                    <p className="font-semibold">{new Date(selectedTransferDetails.TransferDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Source</Label>
                    <p className="font-semibold">{getProjectName(selectedTransferDetails.FromProjectID)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Destination</Label>
                    <p className="font-semibold">{getProjectName(selectedTransferDetails.ToProjectID)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Carried By</Label>
                    <p className="font-semibold">{selectedTransferDetails.carriedby || "-"}</p>
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-muted-foreground mb-2 block">Products</Label>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr className="border-b">
                          <th className="text-left p-3 font-medium">Product Name</th>
                          <th className="text-left p-3 font-medium">Part Number</th>
                          <th className="text-left p-3 font-medium">Unit Price</th>
                          <th className="text-left p-3 font-medium">Total</th>
                          <th className="text-left p-3 font-medium">Transferred Qty</th>
                          <th className="text-left p-3 font-medium">Transferred Count</th>
                          <th className="text-left p-3 font-medium">Serial Numbers</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedTransferDetails.Products
                          .filter((product: TransferProduct) => {
                            if (!selectedStatus) return true;
                            
                            const hasSerialNumbers = product.SerialNumbers.length > 0 &&
                              product.SerialNumbers.some(sn => sn.SerialNumber && sn.SerialNumber.trim() !== '');
                            
                            if (hasSerialNumbers) {
                              return product.SerialNumbers.some((serial) => {
                                if (serial.SerialNumber && serial.SerialNumber.trim() !== '') {
                                  if (selectedStatus === 'InTransit' && serial.InTransit > 0) return true;
                                  if (selectedStatus === 'Transferred' && serial.Transfered > 0) return true;
                                  if (selectedStatus === 'Rejected' && serial.Rejected > 0) return true;
                                }
                                return false;
                              });
                            } else {
                              if (product.SerialNumbers.length > 0) {
                                const productSerial = product.SerialNumbers[0];
                                if (selectedStatus === 'InTransit' && productSerial.InTransit > 0) return true;
                                if (selectedStatus === 'Transferred' && productSerial.Transfered > 0) return true;
                                if (selectedStatus === 'Rejected' && productSerial.Rejected > 0) return true;
                              }
                            }
                            return false;
                          })
                          .flatMap((product: TransferProduct, index: number) => {
                            const filteredSerials = product.SerialNumbers
                              .filter((serial) => {
                                if (!serial.SerialNumber || serial.SerialNumber.trim() === '') return false;
                                if (!selectedStatus) return true;
                                if (selectedStatus === 'InTransit') return serial.InTransit > 0;
                                if (selectedStatus === 'Transferred') return serial.Transfered > 0;
                                if (selectedStatus === 'Rejected') return serial.Rejected > 0;
                                return false;
                              });

                            // If no serials (consumable), keep single row layout
                            if (filteredSerials.length === 0) {
                              return [(
                                <tr key={`prod-${index}`} className="border-b">
                                  <td className="p-3 font-medium">{product.ProductName}</td>
                                  <td className="p-3">{product.PartNumber}</td>
                                  <td className="p-3">₹{product.UnitPrice.toLocaleString()}</td>
                                  <td className="p-3 font-semibold">₹{product.Total.toLocaleString()}</td>
                                  <td className="p-3">{product.IndentQty}</td>
                                  <td className="p-3">-</td>
                                  <td className="p-3"><span className="text-muted-foreground">-</span></td>
                                </tr>
                              )];
                            }

                            // With serials: render a row per serial, repeating product details
                            const rows = filteredSerials.map((serial, sIdx) => (
                              <tr key={`prod-${index}-sn-${sIdx}`} className="border-b">
                                <td className="p-3 font-medium">{product.ProductName}</td>
                                <td className="p-3">{product.PartNumber}</td>
                                <td className="p-3">₹{product.UnitPrice.toLocaleString()}</td>
                                <td className="p-3 font-semibold">₹{product.Total.toLocaleString()}</td>
                                <td className="p-3">-</td>
                                <td className="p-3">{product.IndentQty}</td>
                                <td className="p-3">
                                  <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-1 mb-1">{serial.SerialNumber}</span>
                                </td>
                              </tr>
                            ));

                            return rows;
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TransferInventory;
