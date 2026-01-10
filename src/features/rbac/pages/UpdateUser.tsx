import React, { useState, useEffect } from 'react';
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { ArrowLeft, UserPlus, MapPin, Building2, Shield, Hash, Loader2, Phone, Edit, Eye, EyeOff } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import AppBar from "@/shared/components/AppBar";
import { fetchRoles, Role } from "@/features/rbac/services/rolesService";
import { fetchProjects, Project } from "@/features/products/services/projectsService";
import { updateUser, UpdateUserRequest } from "@/features/rbac/services/userService";

const UpdateUser = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const userData = location.state?.userData;
  
  const [formData, setFormData] = useState({
    userId: '',
    userName: '',
    password: '',
    emailId: '',
    phoneNumber: '',
    location: '',
    companyName: '',
    roleName: '',
    supplier: ''
  });
  
  // State for roles from API
  const [roles, setRoles] = useState<Role[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState<string | null>(null);
  
  // State for projects from API
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  
  // State for form submission
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // State for password visibility
  const [showPassword, setShowPassword] = useState(false);

  // Sample data for dropdowns
  const companies = [
    'Enterprise Inventory ERP (Demo)'
  ];

  // Pre-fill form data when component mounts and when projects/roles are loaded
  useEffect(() => {
    if (userData && projects.length > 0 && roles.length > 0) {
      // Find the project that matches userData.Location
      const selectedProject = projects.find(p => 
        p.ProjectId.toString() === userData.Location || 
        p.ProjectCode === userData.Location ||
        p.ProjectName === userData.Location
      );
      
      // Find the role that matches userData.Roleid
      const selectedRole = roles.find(r => r.RoleId === userData.Roleid);
      
      // Map CompanyID to company name (assuming CompanyID 1 = "Enterprise Inventory ERP (Demo)")
      const companyName = userData.CompanyID === 1 ? 'Enterprise Inventory ERP (Demo)' : 'Enterprise Inventory ERP (Demo)';
      
      setFormData({
        userId: userData.UserId || '',
        userName: userData.UserName || '',
        password: '', // Don't pre-fill password for security
        emailId: '', // Email not available in API response
        phoneNumber: userData.pphone || '',
        location: selectedProject ? selectedProject.ProjectId.toString() : (userData.Location || ''),
        companyName: companyName,
        roleName: selectedRole ? selectedRole.RoleName : (getRoleNameFromId(userData.Roleid) || ''),
        supplier: ''
      });
    } else if (userData) {
      // Initial load - set basic data, dropdowns will be set when data loads
      setFormData({
        userId: userData.UserId || '',
        userName: userData.UserName || '',
        password: '',
        emailId: '',
        phoneNumber: userData.pphone || '',
        location: userData.Location || '',
        companyName: 'Enterprise Inventory ERP (Demo)',
        roleName: getRoleNameFromId(userData.Roleid) || '',
        supplier: ''
      });
    }
  }, [userData, projects, roles]);


  // Get role name from role ID
  const getRoleNameFromId = (roleId: number): string => {
    const roleMap: { [key: number]: string } = {
      1: 'Administrator',
      2: 'Manager', 
      3: 'Operator',
      4: 'Supplier',
      5: 'Customer',
      6: 'Viewer'
    };
    return roleMap[roleId] || '';
  };

  // Fetch roles and projects from API on component mount
  useEffect(() => {
    const loadData = async () => {
      // Load roles
      try {
        setRolesLoading(true);
        setRolesError(null);
        const rolesData = await fetchRoles();
        setRoles(rolesData);
      } catch (error) {
        console.error('Error loading roles:', error);
        setRolesError(error instanceof Error ? error.message : 'Failed to load roles');
      } finally {
        setRolesLoading(false);
      }
      
      // Load projects
      try {
        setProjectsLoading(true);
        setProjectsError(null);
        const projectsData = await fetchProjects();
        setProjects(projectsData);
      } catch (error) {
        console.error('Error loading projects:', error);
        setProjectsError(error instanceof Error ? error.message : 'Failed to load projects');
      } finally {
        setProjectsLoading(false);
      }
    };

    loadData();
  }, []);

  // Handle form field changes
  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isFormValid()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage(null);

    try {
      // Find the selected role to get its ID
      const selectedRole = roles.find(role => role.RoleName === formData.roleName);
      if (!selectedRole) {
        throw new Error('Please select a valid role');
      }

      // Prepare the API request data
      const userUpdateData: UpdateUserRequest = {
        Id: userData.Id, // User ID from the selected user
        user_id: formData.userId,
        user_name: formData.userName,
        password: formData.password || 'dummy_password', // Use existing password if not changed
        email_id: formData.emailId,
        project: formData.location, // This is the project ID
        companyid: "1", // Fixed value as per requirement
        roleid: selectedRole.RoleId,
        is_customer: false,
        is_supplier: false,
        supplierid: 0,
        phone: formData.phoneNumber
      };

      console.log('Updating user data:', userUpdateData);
      
      const response = await updateUser(userUpdateData);
      
      if (response.status === 0) {
        setSubmitMessage({
          type: 'success',
          text: response.message || 'User updated successfully!'
        });
        
        // Navigate back after a short delay to show success message
        setTimeout(() => {
          navigate('/user-management');
        }, 2000);
      } else {
        throw new Error(response.message || 'Failed to update user');
      }
    } catch (error) {
      console.error('Error updating user:', error);
      setSubmitMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to update user. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if form is valid
  const isFormValid = () => {
    return (
      formData.userId.trim() !== '' &&
      formData.userName.trim() !== '' &&
      formData.location !== '' &&
      formData.companyName !== '' &&
      formData.roleName !== ''
    );
  };

  // Redirect if no user data is provided
  if (!userData) {
    return (
      <div className="min-h-screen bg-background">
        <AppBar 
          title="Update User"
          subtitle="User not found"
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
        <main className="bg-canvas min-h-[calc(100vh-200px)]">
          <div className="container mx-auto px-4 sm:px-6 py-6">
            <Card className="max-w-2xl mx-auto">
              <CardContent className="text-center py-12">
                <h3 className="text-lg font-semibold text-foreground mb-2">No user selected</h3>
                <p className="text-hint mb-4">Please select a user from the User Management page to update.</p>
                <Link to="/user-management">
                  <Button>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* AppBar */}
      <AppBar 
        title="Update User"
        subtitle={`Update details for ${userData.UserName}`}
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
          {/* Form Card */}
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Edit className="w-5 h-5" />
                Update User Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Text Fields Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                    Basic Information
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* User ID */}
                    <div className="space-y-2">
                      <Label htmlFor="userId" className="text-foreground">
                        User ID *
                      </Label>
                      <div className="relative">
                        <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                        <Input
                          id="userId"
                          placeholder="Enter User ID"
                          value={formData.userId}
                          onChange={(e) => handleInputChange('userId', e.target.value)}
                          className="pl-10 bg-background"
                          required
                        />
                      </div>
                    </div>

                    {/* User Name */}
                    <div className="space-y-2">
                      <Label htmlFor="userName" className="text-foreground">
                        User Name *
                      </Label>
                      <div className="relative">
                        <UserPlus className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                        <Input
                          id="userName"
                          placeholder="Enter User Name"
                          value={formData.userName}
                          onChange={(e) => handleInputChange('userName', e.target.value)}
                          className="pl-10 bg-background"
                          required
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-foreground">
                        New Password (leave blank to keep current)
                      </Label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter new password"
                          value={formData.password}
                          onChange={(e) => handleInputChange('password', e.target.value)}
                          className="bg-background pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-hint" />
                          ) : (
                            <Eye className="h-4 w-4 text-hint" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Email ID */}
                    <div className="space-y-2">
                      <Label htmlFor="emailId" className="text-foreground">
                        Email ID
                      </Label>
                      <Input
                        id="emailId"
                        type="email"
                        placeholder="Enter email ID"
                        value={formData.emailId}
                        onChange={(e) => handleInputChange('emailId', e.target.value)}
                        className="h-12 shadow-sm"
                      />
                    </div>

                    {/* Phone Number */}
                    <div className="space-y-2">
                      <Label htmlFor="phoneNumber" className="text-foreground">
                        Phone Number
                      </Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                        <Input
                          id="phoneNumber"
                          type="tel"
                          placeholder="Enter phone number"
                          value={formData.phoneNumber}
                          onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                          className="pl-10 bg-background"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dropdowns Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                    Organization Details
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Project Dropdown */}
                    <div className="space-y-2">
                      <Label htmlFor="project" className="text-foreground">
                        Project *
                      </Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                        <Select
                          value={formData.location}
                          onValueChange={(value) => handleInputChange('location', value)}
                          required
                          disabled={projectsLoading}
                        >
                          <SelectTrigger className="pl-10 bg-background">
                            <SelectValue placeholder={projectsLoading ? "Loading projects..." : projectsError ? "Error loading projects" : "Select Project"} />
                          </SelectTrigger>
                          <SelectContent>
                            {projectsLoading ? (
                              <div className="flex items-center justify-center p-4">
                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                Loading projects...
                              </div>
                            ) : projectsError ? (
                              <div className="p-4 text-center text-destructive">
                                {projectsError}
                              </div>
                            ) : projects.length === 0 ? (
                              <div className="p-4 text-center text-muted-foreground">
                                No projects available
                              </div>
                            ) : (
                              projects.map((project) => (
                                <SelectItem key={project.ProjectId} value={project.ProjectId.toString()}>
                                  {project.ProjectName} ({project.ProjectCode})
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      {projectsError && (
                        <p className="text-sm text-destructive mt-1">
                          {projectsError}
                        </p>
                      )}
                    </div>

                    {/* Company Name Dropdown */}
                    <div className="space-y-2">
                      <Label htmlFor="companyName" className="text-foreground">
                        Company Name *
                      </Label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                        <Select
                          value={formData.companyName}
                          onValueChange={(value) => handleInputChange('companyName', value)}
                          required
                        >
                          <SelectTrigger className="pl-10 bg-background">
                            <SelectValue placeholder="Select Company" />
                          </SelectTrigger>
                          <SelectContent>
                            {companies.map((company) => (
                              <SelectItem key={company} value={company}>
                                {company}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Role Name Dropdown */}
                    <div className="space-y-2">
                      <Label htmlFor="roleName" className="text-foreground">
                        Role Name *
                      </Label>
                      <div className="relative">
                        <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-hint w-4 h-4" />
                        <Select
                          value={formData.roleName}
                          onValueChange={(value) => handleInputChange('roleName', value)}
                          required
                          disabled={rolesLoading}
                        >
                          <SelectTrigger className="pl-10 bg-background">
                            <SelectValue placeholder={rolesLoading ? "Loading roles..." : rolesError ? "Error loading roles" : "Select Role"} />
                          </SelectTrigger>
                          <SelectContent>
                            {rolesLoading ? (
                              <div className="flex items-center justify-center p-4">
                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                Loading roles...
                              </div>
                            ) : rolesError ? (
                              <div className="p-4 text-center text-destructive">
                                {rolesError}
                              </div>
                            ) : roles.length === 0 ? (
                              <div className="p-4 text-center text-muted-foreground">
                                No roles available
                              </div>
                            ) : (
                              roles.map((role) => (
                                <SelectItem key={role.RoleId} value={role.RoleName}>
                                  {role.RoleName}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      {rolesError && (
                        <p className="text-sm text-destructive mt-1">
                          {rolesError}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Success/Error Message */}
                {submitMessage && (
                  <div className={`p-4 rounded-md ${
                    submitMessage.type === 'success' 
                      ? 'bg-green-50 border border-green-200 text-green-800' 
                      : 'bg-red-50 border border-red-200 text-red-800'
                  }`}>
                    <div className="flex items-center">
                      {submitMessage.type === 'success' ? (
                        <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                      )}
                      {submitMessage.text}
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <div className="pt-4 border-t border-border">
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full md:w-auto"
                    disabled={!isFormValid() || isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Updating User...
                      </>
                    ) : (
                      <>
                        <Edit className="w-5 h-5 mr-2" />
                        Update User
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

export default UpdateUser;
