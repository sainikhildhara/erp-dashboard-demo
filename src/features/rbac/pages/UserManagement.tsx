import React, { useState, useEffect } from 'react';
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Input } from "@/shared/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { 
  Search, 
  Plus, 
  Trash2, 
  UserPlus,
  Shield,
  MapPin,
  Hash,
  Building2,
  Users,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Loader2,
  Edit
} from "lucide-react";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import AppBar from "@/shared/components/AppBar";
import { useNavigate, Link } from 'react-router-dom';
import { fetchUsers, User as ApiUser } from "@/features/rbac/services/usersService";
import { deleteUser } from "@/features/rbac/services/userService";
import { fetchRoles, Role } from "@/features/rbac/services/rolesService";
import { PrivilegeWrapper } from "@/shared/components/ui/privilege-components";

const UserManagement = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [deleteMessage, setDeleteMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  // Fetch roles from API on component mount
  useEffect(() => {
    const loadRoles = async () => {
      try {
        setRolesLoading(true);
        const rolesData = await fetchRoles('');
        setRoles(rolesData);
        console.log('Roles loaded:', rolesData);
      } catch (error) {
        console.error('Error loading roles:', error);
        // Don't set error state for roles, just log it
        // Users can still be displayed even if roles fail to load
      } finally {
        setRolesLoading(false);
      }
    };

    loadRoles();
  }, []);

  // Fetch users from API with debounced search
  useEffect(() => {
    const loadUsers = async () => {
      try {
        setUsersLoading(true);
        setUsersError(null);
        const usersData = await fetchUsers(searchQuery);
        setUsers(usersData);
      } catch (error) {
        console.error('Error loading users:', error);
        setUsersError(error instanceof Error ? error.message : 'Failed to load users');
      } finally {
        setUsersLoading(false);
      }
    };

    // Debounce search to avoid too many API calls
    const timeoutId = setTimeout(() => {
      loadUsers();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Filter users based on search query (client-side filtering as backup)
  const filteredUsers = users.filter(user =>
    user.UserId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.UserName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle user selection (only one at a time)
  const handleUserSelection = (userId: string) => {
    if (selectedUser === userId) {
      setSelectedUser(null);
    } else {
      setSelectedUser(userId);
    }
  };

  // Handle actions
  // Handle delete user
  const handleDelete = async () => {
    if (!selectedUser) {
      return;
    }

    setIsDeleting(true);
    setDeleteMessage(null);

    try {
      // Find the selected user data
      const userToDelete = users.find(user => user.Id.toString() === selectedUser);
      if (!userToDelete) {
        throw new Error('User not found');
      }

      console.log('Deleting user:', userToDelete);
      
      const response = await deleteUser({ Id: userToDelete.Id });
      
      if (response.status === 0) {
        setDeleteMessage({
          type: 'success',
          text: response.message || 'User deleted successfully!'
        });
        
        // Remove the deleted user from the local state
        setUsers(prevUsers => prevUsers.filter(user => user.Id !== userToDelete.Id));
        
        // Clear selection
        setSelectedUser(null);
        
        // Clear message after 3 seconds
        setTimeout(() => {
          setDeleteMessage(null);
        }, 3000);
      } else {
        throw new Error(response.message || 'Failed to delete user');
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      setDeleteMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to delete user. Please try again.'
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateUser = () => {
    if (selectedUser) {
      // Find the selected user data
      const userToUpdate = users.find(user => user.Id.toString() === selectedUser);
      if (userToUpdate) {
        // Navigate to update user page with user data
        navigate('/update-user', { state: { userData: userToUpdate } });
      }
    }
  };

  const handleAddUser = () => {
    navigate('/add-user');
  };

  const handleAddRole = () => {
    navigate('/role-management');
  };

  // Get role name from role ID using fetched roles from API
  const getRoleName = (roleId: number): string => {
    const role = roles.find(r => r.RoleId === roleId);
    return role ? role.RoleName : 'Unknown Role';
  };

  // Get role color for badges
  const getRoleColor = (roleId: number) => {
    const roleName = getRoleName(roleId);
    switch (roleName.toLowerCase()) {
      case 'administrator':
        return 'bg-destructive/20 text-destructive';
      case 'manager':
        return 'bg-primary/20 text-primary';
      case 'supplier':
        return 'bg-secondary/20 text-secondary-foreground';
      case 'customer':
        return 'bg-accent/50 text-accent-foreground';
      case 'operator':
        return 'bg-muted/20 text-muted-foreground';
      default:
        return 'bg-secondary/20 text-secondary-foreground';
    }
  };

  // Get type color for badges based on usertype
  const getTypeColor = (userType: number) => {
    return userType === 1 
      ? 'bg-primary/20 text-primary' 
      : 'bg-secondary/20 text-secondary-foreground';
  };

  // Get type name from usertype
  const getTypeName = (userType: number): string => {
    return userType === 1 ? 'Internal' : 'External';
  };

  // Get project name from project ID (you might want to fetch this from projects API)
  const getProjectName = (projectId: string): string => {
    const projectMap: { [key: string]: string } = {
      '1': 'Inventory Vault',
      '10': 'super',
      '13': 'HP123',
      '15': 'HP12390'
    };
    return projectMap[projectId] || `Project ${projectId}`;
  };

  // Get company name from company ID
  const getCompanyName = (companyId: number): string => {
    const companyMap: { [key: number]: string } = {
      1: 'Enterprise Inventory ERP (Demo)'
    };
    return companyMap[companyId] || `Company ${companyId}`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* AppBar */}
      <AppBar 
        title="User Management"
        subtitle="Manage user accounts, roles, and permissions"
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
        <PrivilegeWrapper requiredPrivilege={['Add New Role', 'Create Role', 'User Management', 'View Existing Role']}>
          <Button 
            variant="secondary" 
            size="lg" 
            className="shadow-lg w-full sm:w-auto hover:shadow-xl transition-all duration-300"
            onClick={handleAddRole}
          >
            <Shield className="w-5 h-5 mr-2" />
            Add New Role
          </Button>
        </PrivilegeWrapper>
      </AppBar>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-6">
          {/* Search Section */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Search Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                <Input
                  placeholder="Search by user name, role, project, company, or any other field..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-background"
                />
              </div>
              <p className="text-sm text-hint mt-2">
                Found {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <PrivilegeWrapper requiredPrivilege={['Delete Users', 'Delete User', 'User Management']}>
              <Button
                variant="destructive"
                size="lg"
                onClick={handleDelete}
                disabled={!selectedUser || isDeleting}
                className="flex items-center gap-2"
              >
                {isDeleting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Trash2 className="w-5 h-5" />
                )}
                {isDeleting ? 'Deleting...' : 'Delete'}
              </Button>
            </PrivilegeWrapper>
            <PrivilegeWrapper requiredPrivilege={['Update User', 'Edit User', 'User Management']}>
              <Button
                variant="default"
                size="lg"
                onClick={handleUpdateUser}
                disabled={!selectedUser}
                className="flex items-center gap-2"
              >
                <Edit className="w-5 h-5" />
                Update User
              </Button>
            </PrivilegeWrapper>
            <PrivilegeWrapper requiredPrivilege={['Add User', 'Create User', 'User Management']}>
              <Button
                variant="default"
                size="lg"
                onClick={handleAddUser}
                className="flex items-center gap-2"
              >
                <UserPlus className="w-5 h-5" />
                Add User
              </Button>
            </PrivilegeWrapper>
          </div>

          {/* Delete Message */}
          {deleteMessage && (
            <div className={`mb-4 p-4 rounded-lg flex items-center gap-2 ${
              deleteMessage.type === 'success' 
                ? 'bg-green-50 text-green-800 border border-green-200' 
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}>
              {deleteMessage.type === 'success' ? (
                <CheckCircle className="w-5 h-5" />
              ) : (
                <XCircle className="w-5 h-5" />
              )}
              <span className="font-medium">{deleteMessage.text}</span>
            </div>
          )}

          {/* Users Display */}
          {usersLoading ? (
            <Card className="text-center py-12">
              <CardContent>
                <Loader2 className="w-16 h-16 text-hint mx-auto mb-4 animate-spin" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Loading users...</h3>
                <p className="text-hint">Please wait while we fetch the user data.</p>
              </CardContent>
            </Card>
          ) : usersError ? (
            <Card className="text-center py-12">
              <CardContent>
                <XCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Error loading users</h3>
                <p className="text-hint mb-4">{usersError}</p>
                <Button onClick={() => window.location.reload()}>
                  Try Again
                </Button>
              </CardContent>
            </Card>
          ) : filteredUsers.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Users className="w-16 h-16 text-hint mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No users found</h3>
                <p className="text-hint mb-4">
                  {searchQuery ? 'No users match your search criteria. Try adjusting your search terms.' : 'No users available.'}
                </p>
                {searchQuery && (
                  <Button onClick={() => setSearchQuery("")}>
                    Clear Search
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : isMobile ? (
            /* Mobile Cards View */
            <div className="space-y-4">
              {filteredUsers.map((user) => (
                <Card 
                  key={user.Id} 
                  className={`hover:shadow-lg transition-all duration-200 cursor-pointer ${
                    selectedUser === user.Id.toString() ? 'ring-2 ring-primary bg-primary/5' : ''
                  }`}
                  onClick={() => handleUserSelection(user.Id.toString())}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Checkbox
                            checked={selectedUser === user.Id.toString()}
                            onChange={() => handleUserSelection(user.Id.toString())}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <h3 className="font-semibold text-foreground text-lg">{user.UserName}</h3>
                          <Badge variant="outline" className="text-xs">
                            {user.UserId}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-2 mb-3">
                          <Badge className={getRoleColor(user.Roleid)}>
                            {getRoleName(user.Roleid)}
                          </Badge>
                          <Badge className={getTypeColor(user.usertype)}>
                            {getTypeName(user.usertype)}
                          </Badge>
                          {user.isCustomer && (
                            <Badge className="bg-accent/50 text-accent-foreground">
                              Customer
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-hint" />
                        <span className="text-hint">Role ID:</span>
                        <span className="text-foreground">{user.Roleid}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-hint" />
                        <span className="text-hint">Project:</span>
                        <span className="text-foreground">{getProjectName(user.Location)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-hint" />
                        <span className="text-hint">Phone:</span>
                        <span className="text-foreground font-mono">{user.pphone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-hint" />
                        <span className="text-hint">Company:</span>
                        <span className="text-foreground">{getCompanyName(user.CompanyID)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            /* Desktop Table View */
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedUser !== null && filteredUsers.length > 0}
                        onCheckedChange={(checked) => {
                          if (checked && filteredUsers.length > 0) {
                            setSelectedUser(filteredUsers[0].Id.toString());
                          } else {
                            setSelectedUser(null);
                          }
                        }}
                      />
                    </TableHead>
                    <TableHead>User ID</TableHead>
                    <TableHead>User Name</TableHead>
                    <TableHead>Role Name</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Company</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow 
                      key={user.Id} 
                      className={`hover:bg-accent/50 cursor-pointer transition-colors ${
                        selectedUser === user.Id.toString() ? 'bg-primary/10' : ''
                      }`}
                      onClick={() => handleUserSelection(user.Id.toString())}
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedUser === user.Id.toString()}
                          onChange={() => handleUserSelection(user.Id.toString())}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{user.UserId}</TableCell>
                      <TableCell className="text-foreground">{user.UserName}</TableCell>
                      <TableCell>
                        <Badge className={getRoleColor(user.Roleid)}>
                          {getRoleName(user.Roleid)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-foreground">{getProjectName(user.Location)}</TableCell>
                      <TableCell className="font-mono text-foreground">{user.pphone}</TableCell>
                      <TableCell className="text-foreground">{getCompanyName(user.CompanyID)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}

        </div>
      </main>
    </div>
  );
};

export default UserManagement; 