import React, { useState, useEffect } from 'react';
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { 
  ArrowLeft, 
  Shield, 
  Plus, 
  Trash2, 
  Eye, 
  CheckSquare,
  X,
  Search,
  Loader2
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AppBar from "@/shared/components/AppBar";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { fetchRoles, Role as ApiRole, addRole, AddRoleRequest, deleteRole, getRolePrivileges, RolePrivilege, addRolePrivilege, AddRolePrivilegeRequest } from "@/features/rbac/services/rolesService";
import { fetchPrivileges, Privilege as ApiPrivilege } from "@/features/rbac/services/privilegesService";



const RoleManagement = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [selectedPrivileges, setSelectedPrivileges] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [showPrivilegesDialog, setShowPrivilegesDialog] = useState(false);
  const [selectedPrivilegesInRole, setSelectedPrivilegesInRole] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [roles, setRoles] = useState<ApiRole[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState<string | null>(null);
  const [privileges, setPrivileges] = useState<ApiPrivilege[]>([]);
  const [privilegesLoading, setPrivilegesLoading] = useState(true);
  const [privilegesError, setPrivilegesError] = useState<string | null>(null);
  const [addRoleMessage, setAddRoleMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isAddingRole, setIsAddingRole] = useState(false);
  const [deleteRoleMessage, setDeleteRoleMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isDeletingRole, setIsDeletingRole] = useState(false);
  const [rolePrivileges, setRolePrivileges] = useState<RolePrivilege[]>([]);
  const [rolePrivilegesLoading, setRolePrivilegesLoading] = useState(false);
  const [rolePrivilegesError, setRolePrivilegesError] = useState<string | null>(null);
  const [appendRoleMessage, setAppendRoleMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isAppendingRole, setIsAppendingRole] = useState(false);
  const [formData, setFormData] = useState({
    roleName: '',
    description: ''
  });

  useEffect(() => {
    const loadPrivileges = async () => {
      try {
        setPrivilegesLoading(true);
        setPrivilegesError(null);
        console.log('Loading privileges...');
        
        const privilegesData = await fetchPrivileges();
        setPrivileges(privilegesData);
        console.log('Privileges loaded:', privilegesData);
      } catch (error) {
        console.error('Error loading privileges:', error);
        setPrivilegesError(error instanceof Error ? error.message : 'Failed to load privileges');
        setPrivileges([]);
      } finally {
        setPrivilegesLoading(false);
      }
    };

    loadPrivileges();
  }, []);

  // Fetch roles from API with debounced search
  useEffect(() => {
    const loadRoles = async () => {
      try {
        setRolesLoading(true);
        setRolesError(null);
        console.log('Loading roles with search:', debouncedSearchQuery);
        
        const rolesData = await fetchRoles(debouncedSearchQuery);
        setRoles(rolesData);
        console.log('Roles loaded:', rolesData);
      } catch (error) {
        console.error('Error loading roles:', error);
        setRolesError(error instanceof Error ? error.message : 'Failed to load roles');
        setRoles([]);
      } finally {
        setRolesLoading(false);
      }
    };

    loadRoles();
  }, [debouncedSearchQuery]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter roles based on search query (API handles the filtering)
  const filteredRoles = roles;

  // Handle privilege selection
  const handlePrivilegeSelection = (privilegeId: number) => {
    const privilegeIdString = privilegeId.toString();
    setSelectedPrivileges(prev => 
      prev.includes(privilegeIdString) 
        ? prev.filter(id => id !== privilegeIdString)
        : [...prev, privilegeIdString]
    );
  };

  // Handle select all privileges
  const handleSelectAllPrivileges = (checked: boolean) => {
    if (checked) {
      setSelectedPrivileges(privileges.map(p => p.PrevilageId.toString()));
    } else {
      setSelectedPrivileges([]);
    }
  };

  // Handle role selection (only one at a time)
  const handleRoleSelection = (roleId: number) => {
    const roleIdString = roleId.toString();
    if (selectedRole === roleIdString) {
      setSelectedRole(null);
    } else {
      setSelectedRole(roleIdString);
    }
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle add new role
  const handleAddNewRole = async () => {
    if (!formData.roleName.trim() || selectedPrivileges.length === 0) {
      return;
    }

    setIsAddingRole(true);
    setAddRoleMessage(null);

    try {
      // Convert selected privilege IDs from strings to numbers
      const privilegeIds = selectedPrivileges.map(id => parseInt(id));
      
      const roleData: AddRoleRequest = {
        rolename: formData.roleName.trim(),
        description: formData.description.trim(),
        preidList: privilegeIds
      };

      console.log('Adding new role:', roleData);
      
      const response = await addRole(roleData);
      
      if (response.status === 0) {
        setAddRoleMessage({
          type: 'success',
          text: `Role '${formData.roleName.trim()}' added successfully.`
        });
        
        // Reset form
        setFormData({ roleName: '', description: '' });
        setSelectedPrivileges([]);
        
        // Refresh roles list
        const rolesData = await fetchRoles(debouncedSearchQuery);
        setRoles(rolesData);
        
        // Clear message after 3 seconds
        setTimeout(() => {
          setAddRoleMessage(null);
        }, 3000);
      } else {
        throw new Error(response.message || 'Failed to create role');
      }
    } catch (error) {
      console.error('Error adding role:', error);
      setAddRoleMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to create role. Please try again.'
      });
    } finally {
      setIsAddingRole(false);
    }
  };

  // Handle append to existing role
  const handleAppendToExistingRole = async () => {
    if (!selectedRole || selectedPrivileges.length === 0) {
      return;
    }

    setIsAppendingRole(true);
    setAppendRoleMessage(null);

    try {
      // Find the selected role data
      const roleToAppend = roles.find(role => role.RoleId.toString() === selectedRole);
      if (!roleToAppend) {
        throw new Error('Role not found');
      }

      // Convert selected privilege IDs from strings to numbers
      const privilegeIds = selectedPrivileges.map(id => parseInt(id));
      
      const rolePrivilegeData: AddRolePrivilegeRequest = {
        roleid: roleToAppend.RoleId,
        preidList: privilegeIds
      };

      console.log('Adding privileges to role:', rolePrivilegeData);
      
      const response = await addRolePrivilege(rolePrivilegeData);
      
      if (response.status === 0) {
        setAppendRoleMessage({
          type: 'success',
          text: response.message || `Privileges added successfully to role '${roleToAppend.RoleName}'.`
        });
        
        // Reset selections
        setSelectedPrivileges([]);
        setSelectedRole(null);
        
        // Clear message after 5 seconds
        setTimeout(() => {
          setAppendRoleMessage(null);
        }, 5000);
      } else {
        throw new Error(response.message || 'Failed to add privileges to role');
      }
    } catch (error) {
      console.error('Error adding privileges to role:', error);
      setAppendRoleMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to add privileges to role. Please try again.'
      });
    } finally {
      setIsAppendingRole(false);
    }
  };

  // Handle delete role
  const handleDeleteRole = async () => {
    if (!selectedRole) {
      return;
    }

    setIsDeletingRole(true);
    setDeleteRoleMessage(null);

    try {
      // Find the selected role data
      const roleToDelete = roles.find(role => role.RoleId.toString() === selectedRole);
      if (!roleToDelete) {
        throw new Error('Role not found');
      }

      console.log('Deleting role:', roleToDelete);
      
      const response = await deleteRole({ RoleId: roleToDelete.RoleId });
      
      if (response.status === 0) {
        setDeleteRoleMessage({
          type: 'success',
          text: `Role '${roleToDelete.RoleName}' deleted successfully.`
        });
        
        // Remove the deleted role from the local state
        setRoles(prevRoles => prevRoles.filter(role => role.RoleId !== roleToDelete.RoleId));
        
        // Clear selection
        setSelectedRole(null);
        
        // Clear message after 3 seconds
        setTimeout(() => {
          setDeleteRoleMessage(null);
        }, 3000);
      } else {
        throw new Error(response.message || 'Failed to delete role');
      }
    } catch (error) {
      console.error('Error deleting role:', error);
      setDeleteRoleMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to delete role. Please try again.'
      });
    } finally {
      setIsDeletingRole(false);
    }
  };

  // Handle check privileges
  const handleCheckPrivileges = async () => {
    if (!selectedRole) {
      return;
    }

    setRolePrivilegesLoading(true);
    setRolePrivilegesError(null);

    try {
      // Find the selected role data
      const roleToCheck = roles.find(role => role.RoleId.toString() === selectedRole);
      if (!roleToCheck) {
        throw new Error('Role not found');
      }

      console.log('Getting privileges for role:', roleToCheck);
      
      const privilegesData = await getRolePrivileges({ roleid: roleToCheck.RoleId });
      setRolePrivileges(privilegesData);
      setShowPrivilegesDialog(true);
      
      console.log('Role privileges loaded:', privilegesData);
    } catch (error) {
      console.error('Error getting role privileges:', error);
      setRolePrivilegesError(error instanceof Error ? error.message : 'Failed to load role privileges');
      setRolePrivileges([]);
    } finally {
      setRolePrivilegesLoading(false);
    }
  };

  // Handle privilege selection in role dialog
  const handlePrivilegeSelectionInRole = (privilegeId: string) => {
    setSelectedPrivilegesInRole(prev => 
      prev.includes(privilegeId) 
        ? prev.filter(id => id !== privilegeId)
        : [...prev, privilegeId]
    );
  };

  // Handle delete privileges from role
  const handleDeletePrivilegesFromRole = () => {
    if (selectedPrivilegesInRole.length > 0) {
      console.log('Deleting privileges from role:', selectedPrivilegesInRole);
      
      // Reset selections
      setSelectedPrivilegesInRole([]);
      setShowPrivilegesDialog(false);
      
      // Here you would typically send the delete request to your backend
      alert('Privileges removed successfully!');
    }
  };

  // Get selected role object
  const getSelectedRole = () => roles.find(r => r.RoleId.toString() === selectedRole);

  return (
    <div className="min-h-screen bg-background">
      {/* AppBar */}
      <AppBar 
        title="Role Management"
        subtitle="Manage user roles and privileges"
        showLogo={false}
        backButton={
          <Link to="/user-management">
            <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        }
      />

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-6">
          {/* Privileges Selection Table */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Privileges Selection
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Loading State */}
              {privilegesLoading && (
                <div className="text-center py-8">
                  <div className="inline-flex items-center gap-2 text-hint">
                    <div className="w-4 h-4 border-2 border-hint border-t-transparent rounded-full animate-spin"></div>
                    Loading privileges...
                  </div>
                </div>
              )}
              
              {/* Error State */}
              {privilegesError && !privilegesLoading && (
                <div className="text-center py-8 text-red-600">
                  <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="font-medium">Error loading privileges</p>
                  <p className="text-sm text-hint">{privilegesError}</p>
                </div>
              )}
              
              {/* No privileges available */}
              {!privilegesLoading && !privilegesError && privileges.length === 0 && (
                <div className="text-center py-8 text-hint">
                  <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No privileges available</p>
                </div>
              )}
              
              {/* Privileges Content */}
              {!privilegesLoading && !privilegesError && privileges.length > 0 && (
              <>
              {isMobile ? (
                /* Mobile Cards View for Privileges */
                <div className="space-y-3">
                  {/* Select All Checkbox */}
                  <div className="flex items-center space-x-2 p-3 bg-accent/20 rounded-lg">
                    <Checkbox
                      checked={selectedPrivileges.length === privileges.length}
                      onCheckedChange={handleSelectAllPrivileges}
                    />
                    <Label className="text-foreground font-medium cursor-pointer">
                      Select All Privileges
                    </Label>
                  </div>
                  
                  {/* Individual Privilege Cards */}
                  {privileges.map((privilege) => (
                    <div key={privilege.PrevilageId} className="flex items-center space-x-3 p-3 border border-border rounded-lg">
                      <Checkbox
                        checked={selectedPrivileges.includes(privilege.PrevilageId.toString())}
                        onCheckedChange={() => handlePrivilegeSelection(privilege.PrevilageId)}
                      />
                      <div className="flex-1">
                        <div className="font-medium text-foreground">{privilege.PrevilageName}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Desktop Table View for Privileges */
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedPrivileges.length === privileges.length}
                          onCheckedChange={handleSelectAllPrivileges}
                        />
                      </TableHead>
                      <TableHead>Privileges</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {privileges.map((privilege) => (
                      <TableRow key={privilege.PrevilageId} className="hover:bg-accent/50">
                        <TableCell>
                          <Checkbox
                            checked={selectedPrivileges.includes(privilege.PrevilageId.toString())}
                            onCheckedChange={() => handlePrivilegeSelection(privilege.PrevilageId)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground">{privilege.PrevilageName}</div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              </>
              )}
            </CardContent>
          </Card>

          {/* Role Creation Section */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Role Creation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="space-y-2">
                  <Label htmlFor="roleName" className="text-foreground">
                    Role Name *
                  </Label>
                  <Input
                    id="roleName"
                    placeholder="Enter Role Name"
                    value={formData.roleName}
                    onChange={(e) => handleInputChange('roleName', e.target.value)}
                    className="bg-background"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-foreground">
                    Description
                  </Label>
                  <Input
                    id="description"
                    placeholder="Enter Role Description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    className="bg-background"
                  />
                </div>
              </div>
              
              {/* Add Role Message */}
              {addRoleMessage && (
                <div className={`mb-4 p-4 rounded-lg flex items-center gap-2 ${
                  addRoleMessage.type === 'success' 
                    ? 'bg-green-50 text-green-800 border border-green-200' 
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}>
                  {addRoleMessage.type === 'success' ? (
                    <CheckSquare className="w-5 h-5" />
                  ) : (
                    <X className="w-5 h-5" />
                  )}
                  <span className="font-medium">{addRoleMessage.text}</span>
                </div>
              )}
              
              {/* Append Role Message */}
              {appendRoleMessage && (
                <div className={`mb-4 p-4 rounded-lg flex items-center gap-2 ${
                  appendRoleMessage.type === 'success' 
                    ? 'bg-green-50 text-green-800 border border-green-200' 
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}>
                  {appendRoleMessage.type === 'success' ? (
                    <CheckSquare className="w-5 h-5" />
                  ) : (
                    <X className="w-5 h-5" />
                  )}
                  <span className="font-medium">{appendRoleMessage.text}</span>
                </div>
              )}
              
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={handleAddNewRole}
                  disabled={!formData.roleName.trim() || selectedPrivileges.length === 0 || isAddingRole}
                  className="flex items-center gap-2"
                >
                  {isAddingRole ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  {isAddingRole ? 'Adding Role...' : 'Add New Role'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleAppendToExistingRole}
                  disabled={!selectedRole || selectedPrivileges.length === 0 || isAppendingRole}
                  className="flex items-center gap-2"
                >
                  {isAppendingRole ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  {isAppendingRole ? 'Adding Privileges...' : 'Append to Existing Role'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Existing Roles Table */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Existing Roles
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Search Box */}
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                  <Input
                    placeholder="Search roles by name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-background"
                  />
                </div>
              </div>
              
              {/* Loading State */}
              {rolesLoading && (
                <div className="text-center py-8">
                  <div className="inline-flex items-center gap-2 text-hint">
                    <div className="w-4 h-4 border-2 border-hint border-t-transparent rounded-full animate-spin"></div>
                    Loading roles...
                  </div>
                </div>
              )}
              
              {/* Error State */}
              {rolesError && !rolesLoading && (
                <div className="text-center py-8 text-red-600">
                  <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="font-medium">Error loading roles</p>
                  <p className="text-sm text-hint">{rolesError}</p>
                </div>
              )}
              
              {/* No roles found message */}
              {!rolesLoading && !rolesError && filteredRoles.length === 0 && debouncedSearchQuery && (
                <div className="text-center py-8 text-hint">
                  <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No roles found matching "{debouncedSearchQuery}"</p>
                </div>
              )}
              
              {/* No roles at all */}
              {!rolesLoading && !rolesError && filteredRoles.length === 0 && !debouncedSearchQuery && (
                <div className="text-center py-8 text-hint">
                  <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No roles available</p>
                </div>
              )}
              
              {isMobile ? (
                /* Mobile Cards View for Roles */
                <div className="space-y-3">
                  {filteredRoles.map((role) => (
                    <div 
                      key={role.RoleId} 
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedRole === role.RoleId.toString() ? 'border-primary bg-primary/5' : 'border-border hover:bg-accent/20'
                      }`}
                      onClick={() => handleRoleSelection(role.RoleId)}
                    >
                      <div className="flex items-start space-x-3">
                        <Checkbox
                          checked={selectedRole === role.RoleId.toString()}
                          onChange={() => handleRoleSelection(role.RoleId)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="flex-1">
                          <div className="font-medium text-foreground">{role.RoleName}</div>
                          <div className="text-sm text-hint">{role.Description}</div>
                          <div className="text-xs text-hint mt-1">
                            Created: {new Date(role.CreatedDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Desktop Table View for Roles */
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedRole !== null}
                          onCheckedChange={(checked) => {
                            if (checked && filteredRoles.length > 0) {
                              setSelectedRole(filteredRoles[0].RoleId.toString());
                            } else {
                              setSelectedRole(null);
                            }
                          }}
                        />
                      </TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Created Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRoles.map((role) => (
                      <TableRow 
                        key={role.RoleId} 
                        className={`hover:bg-accent/50 cursor-pointer transition-colors ${
                          selectedRole === role.RoleId.toString() ? 'bg-primary/10' : ''
                        }`}
                        onClick={() => handleRoleSelection(role.RoleId)}
                      >
                        <TableCell>
                          <Checkbox
                            checked={selectedRole === role.RoleId.toString()}
                            onChange={() => handleRoleSelection(role.RoleId)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </TableCell>
                        <TableCell className="font-medium text-foreground">{role.RoleName}</TableCell>
                        <TableCell className="text-foreground">{role.Description}</TableCell>
                        <TableCell className="text-foreground">{new Date(role.CreatedDate).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Role Actions */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Role Actions</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Delete Role Message */}
              {deleteRoleMessage && (
                <div className={`mb-4 p-4 rounded-lg flex items-center gap-2 ${
                  deleteRoleMessage.type === 'success' 
                    ? 'bg-green-50 text-green-800 border border-green-200' 
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}>
                  {deleteRoleMessage.type === 'success' ? (
                    <CheckSquare className="w-5 h-5" />
                  ) : (
                    <X className="w-5 h-5" />
                  )}
                  <span className="font-medium">{deleteRoleMessage.text}</span>
                </div>
              )}
              
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="destructive"
                  onClick={handleDeleteRole}
                  disabled={!selectedRole || isDeletingRole}
                  className="flex items-center gap-2"
                >
                  {isDeletingRole ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  {isDeletingRole ? 'Deleting...' : 'Delete'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleCheckPrivileges}
                  disabled={!selectedRole}
                  className="flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  Check Privileges
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Privileges Dialog */}
      {showPrivilegesDialog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-4xl max-h-[80vh] overflow-hidden">
            <CardHeader className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Privileges for {getSelectedRole()?.RoleName}
              </CardTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowPrivilegesDialog(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent className="overflow-y-auto max-h-[60vh]">
              {/* Loading State */}
              {rolePrivilegesLoading && (
                <div className="text-center py-8">
                  <div className="inline-flex items-center gap-2 text-hint">
                    <div className="w-4 h-4 border-2 border-hint border-t-transparent rounded-full animate-spin"></div>
                    Loading privileges...
                  </div>
                </div>
              )}
              
              {/* Error State */}
              {rolePrivilegesError && !rolePrivilegesLoading && (
                <div className="text-center py-8 text-red-600">
                  <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="font-medium">Error loading privileges</p>
                  <p className="text-sm text-hint">{rolePrivilegesError}</p>
                </div>
              )}
              
              {/* No privileges available */}
              {!rolePrivilegesLoading && !rolePrivilegesError && rolePrivileges.length === 0 && (
                <div className="text-center py-8 text-hint">
                  <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No privileges assigned to this role</p>
                </div>
              )}
              
              {/* Privileges Content */}
              {!rolePrivilegesLoading && !rolePrivilegesError && rolePrivileges.length > 0 && (
              <>
              {isMobile ? (
                /* Mobile Cards View for Role Privileges */
                <div className="space-y-3">
                  {rolePrivileges.map((privilege) => (
                    <div key={privilege.Id} className="flex items-center space-x-3 p-3 border border-border rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium text-foreground">{privilege.PrevilageName}</div>
                        <div className="text-sm text-hint">Privilege ID: {privilege.PrevilageId}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Desktop Table View for Role Privileges */
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Privilege Name</TableHead>
                      <TableHead>Privilege ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rolePrivileges.map((privilege) => (
                      <TableRow key={privilege.Id} className="hover:bg-accent/50">
                        <TableCell className="font-medium text-foreground">{privilege.PrevilageName}</TableCell>
                        <TableCell className="text-foreground">{privilege.PrevilageId}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default RoleManagement; 