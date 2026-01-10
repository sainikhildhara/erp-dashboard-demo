import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Building2, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { API_CONFIG, getApiUrl, apiFetch } from "@/config/api";
import { useToast } from "@/hooks/use-toast";

const CreateSupplier = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
    email: "",
    contactPerson: "",
    contactMobile: "",
    gstin: "",
    state: ""
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    
    try {
      const requestBody = {
        Name: formData.name,
        Phone: formData.phone,
        Email: formData.email,
        Address: formData.address,
        State: formData.state,
        ContactName: formData.contactPerson,
        ContactMobile: formData.contactMobile,
        GSTN: formData.gstin
      };
      
      // Get auth headers
      const getAuthHeaders = (): Record<string, string> => {
        const token = localStorage.getItem('constelli_access_token');
        return token ? { Authorization: `Bearer ${token}` } : {};
      };
      
      console.log('Creating supplier with URL:', getApiUrl(API_CONFIG.ENDPOINTS.ADD_SUPPLIER));
      console.log('Request body:', JSON.stringify(requestBody, null, 2));
      console.log('Auth headers:', getAuthHeaders());
      
      const response = await apiFetch(getApiUrl(API_CONFIG.ENDPOINTS.ADD_SUPPLIER), {
        method: 'POST',
        headers: {
          ...API_CONFIG.REQUEST_CONFIG.headers,
          ...getAuthHeaders(),
        },
        body: JSON.stringify(requestBody)
      });
      
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error('Access denied. You do not have permission to create suppliers.');
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }
      
      const result = await response.json();
      
      console.log('API Response:', result);
      
      if (result.status === 0) {
        toast({
          title: "Success",
          description: "Supplier created successfully!",
          variant: "default"
        });
        
        // Reset form
        setFormData({
          name: "",
          phone: "",
          address: "",
          email: "",
          contactPerson: "",
          contactMobile: "",
          gstin: "",
          state: ""
        });
        
        // Navigate back to purchases page
        navigate('/purchases');
      } else {
        toast({
          title: "Error",
          description: result.message || "Failed to create supplier",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error creating supplier:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create supplier. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const states = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
    "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
    "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Delhi", "Jammu and Kashmir", "Ladakh", "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu", "Lakshadweep", "Puducherry"
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary to-primary/90 shadow-xl">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <Link to="/purchases">
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10 backdrop-blur-sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                Create Supplier
              </h1>
              <p className="text-primary-foreground/80 text-sm">
                Add a new supplier to your directory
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
                <Building2 className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="text-2xl font-bold text-foreground">
                Supplier Information
              </CardTitle>
              <p className="text-hint mt-2">
                Fill in the details below to create a new supplier account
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
                      <Label htmlFor="name" className="text-sm font-medium">
                        Supplier Name *
                      </Label>
                      <Input
                        id="name"
                        placeholder="Enter supplier name"
                        value={formData.name}
                        onChange={(e) => handleInputChange("name", e.target.value)}
                        className="h-12 shadow-sm"
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-sm font-medium">
                        Phone Number *
                      </Label>
                      <Input
                        id="phone"
                        placeholder="Enter phone number"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        className="h-12 shadow-sm"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="address" className="text-sm font-medium">
                      Address *
                    </Label>
                    <Input
                      id="address"
                      placeholder="Enter complete address"
                      value={formData.address}
                      onChange={(e) => handleInputChange("address", e.target.value)}
                      className="h-12 shadow-sm"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-sm font-medium">
                        Email Address
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter email address"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        className="h-12 shadow-sm"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="state" className="text-sm font-medium">
                        State *
                      </Label>
                      <Select value={formData.state} onValueChange={(value) => handleInputChange("state", value)}>
                        <SelectTrigger className="h-12 shadow-sm">
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent>
                          {states.map((state) => (
                            <SelectItem key={state} value={state}>
                              {state}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border/50 pb-2">
                    Contact Information
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="contactPerson" className="text-sm font-medium">
                        Contact Person
                      </Label>
                      <Input
                        id="contactPerson"
                        placeholder="Enter contact person name"
                        value={formData.contactPerson}
                        onChange={(e) => handleInputChange("contactPerson", e.target.value)}
                        className="h-12 shadow-sm"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="contactMobile" className="text-sm font-medium">
                        Contact Mobile
                      </Label>
                      <Input
                        id="contactMobile"
                        placeholder="Enter contact mobile number"
                        value={formData.contactMobile}
                        onChange={(e) => handleInputChange("contactMobile", e.target.value)}
                        className="h-12 shadow-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Business Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border/50 pb-2">
                    Business Information
                  </h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="gstin" className="text-sm font-medium">
                      GSTIN
                    </Label>
                    <Input
                      id="gstin"
                      placeholder="Enter GSTIN (e.g., 29ABCDE1234F1Z5)"
                      value={formData.gstin}
                      onChange={(e) => handleInputChange("gstin", e.target.value)}
                      className="h-12 shadow-sm font-mono"
                    />
                    <p className="text-xs text-hint">
                      Format: 2 digits state code + 10 digits PAN + 1 digit entity + 1 digit check sum
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-border/50">
                  <Link to="/purchases" className="w-full sm:w-auto">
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
                    variant="hero" 
                    size="lg" 
                    className="w-full sm:w-auto h-12 shadow-lg hover:shadow-xl transition-all duration-300"
                    disabled={isSubmitting}
                  >
                    <Save className="w-5 h-5 mr-2" />
                    {isSubmitting ? 'Creating...' : 'Create Supplier'}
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

export default CreateSupplier; 