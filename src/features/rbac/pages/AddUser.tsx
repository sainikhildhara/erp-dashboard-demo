import React, { useState, useEffect } from 'react';
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { ArrowLeft, UserPlus, MapPin, Building2, Shield, Hash, Loader2, Phone, Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AppBar from "@/shared/components/AppBar";
import { fetchRoles, Role } from "@/features/rbac/services/rolesService";
import { fetchProjects, Project } from "@/features/products/services/projectsService";
import { addUser, AddUserRequest } from "@/features/rbac/services/userService";

const AddUser = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    userId: '',
    userName: '',
    password: '',
    emailId: '',
    phoneNumber: '',
    location: '',
    companyName: '',
    roleName: '',
    isCustomer: false,
    isSupplier: false,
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

    // Reset supplier when isSupplier is unchecked
    if (field === 'isSupplier' && !value) {
      setFormData(prev => ({
        ...prev,
        supplier: ''
      }));
    }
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
      const userData: AddUserRequest = {
        user_id: formData.userId,
        user_name: formData.userName,
        password: formData.password,
        email_id: formData.emailId,
        project: formData.location, // This is the project ID
        companyid: "1", // Fixed value as per requirement
        roleid: selectedRole.RoleId,
        is_customer: formData.isCustomer,
        is_supplier: formData.isSupplier,
        supplierid: formData.isSupplier ? 1 : 0, // Default supplier ID if supplier is checked
        phone: formData.phoneNumber
      };

      console.log('Submitting user data:', userData);
      
      const response = await addUser(userData);
      
      if (response.status === 0) {
        setSubmitMessage({
          type: 'success',
          text: response.message || 'User added successfully!'
        });
        
        // Reset form after successful submission
        setFormData({
          userId: '',
          userName: '',
          password: '',
          emailId: '',
          phoneNumber: '',
          location: '',
          companyName: '',
          roleName: '',
          isCustomer: false,
          isSupplier: false,
          supplier: ''
        });
        
        // Navigate back after a short delay to show success message
        setTimeout(() => {
          navigate('/user-management');
        }, 2000);
      } else {
        throw new Error(response.message || 'Failed to add user');
      }
    } catch (error) {
      console.error('Error adding user:', error);
      setSubmitMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to add user. Please try again.'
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
      formData.password.trim() !== '' &&
      formData.location !== '' &&
      formData.companyName !== '' &&
      formData.roleName !== ''
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* AppBar */}
      <AppBar 
        title="Add User"
        subtitle="Create a new user account"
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
                <UserPlus className="w-5 h-5" />
                Create New User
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
                        Password *
                      </Label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter Password"
                          value={formData.password}
                          onChange={(e) => handleInputChange('password', e.target.value)}
                          className="bg-background pr-10"
                          required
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

                    {/* Email ID (optional) */}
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

                    {/* Phone Number (optional) */}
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
                        Adding User...
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-5 h-5 mr-2" />
                        Add User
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

export default AddUser; 