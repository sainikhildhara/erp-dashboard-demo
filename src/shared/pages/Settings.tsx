import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import AppBar from "@/shared/components/AppBar";
import { useToast } from "@/shared/hooks/use-toast";
import { API_CONFIG, getApiUrl, apiFetch } from "@/shared/config/api";
import { AuthService } from "@/features/auth/services/auth";

const Settings = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    senderEmail: "",
    senderPassword: "",
    adminEmail: "",
    smtpAddress: "",
    smtpPort: ""
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    // Validate required fields
    if (!formData.senderEmail || !formData.senderPassword || !formData.adminEmail || !formData.smtpAddress || !formData.smtpPort) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    // Validate email formats
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.senderEmail)) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid sender email address.",
        variant: "destructive",
      });
      return;
    }

    if (!emailRegex.test(formData.adminEmail)) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid admin email address.",
        variant: "destructive",
      });
      return;
    }

    // Validate SMTP port is a number
    const portNumber = parseInt(formData.smtpPort);
    if (isNaN(portNumber) || portNumber < 1 || portNumber > 65535) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid SMTP port number (1-65535).",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const requestBody = {
        senderEmailid: formData.senderEmail,
        senderpassword: formData.senderPassword,
        adminEmailid: formData.adminEmail,
        SMTPAddress: formData.smtpAddress,
        SMTPport: formData.smtpPort
      };

      const response = await apiFetch(getApiUrl(API_CONFIG.ENDPOINTS.ADD_ALL_SETTINGS), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...AuthService.getAuthHeaders(),
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      // Check if the API call was successful
      if (result.status === 0) {
        toast({
          title: "Settings Saved Successfully",
          description: result.message || "Your settings have been saved successfully.",
        });
      } else {
        toast({
          title: "Error Saving Settings",
          description: result.message || "An error occurred while saving settings.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Network Error",
        description: "Unable to save settings. Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <AppBar 
        title="Settings"
        subtitle="Configure your application settings"
        showLogo={false}
        backButton={
          <Link to="/">
            <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-white/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        }
      />

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-6 py-8">
          <div className="max-w-2xl mx-auto">
            <Card className="shadow-lg border-border/50 bg-white/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold text-foreground text-center">
                  Email Configuration Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6 p-6">
                {/* Sender Email Address */}
                <div className="space-y-2">
                  <Label htmlFor="senderEmail" className="text-sm font-medium text-foreground">
                    Sender Email Address
                  </Label>
                  <Input
                    id="senderEmail"
                    type="email"
                    placeholder="Enter sender email address"
                    value={formData.senderEmail}
                    onChange={(e) => handleInputChange("senderEmail", e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* Sender Password */}
                <div className="space-y-2">
                  <Label htmlFor="senderPassword" className="text-sm font-medium text-foreground">
                    Sender Password
                  </Label>
                  <Input
                    id="senderPassword"
                    type="password"
                    placeholder="Enter sender password"
                    value={formData.senderPassword}
                    onChange={(e) => handleInputChange("senderPassword", e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* Admin Email Address */}
                <div className="space-y-2">
                  <Label htmlFor="adminEmail" className="text-sm font-medium text-foreground">
                    Admin Email Address
                  </Label>
                  <Input
                    id="adminEmail"
                    type="email"
                    placeholder="Enter admin email address"
                    value={formData.adminEmail}
                    onChange={(e) => handleInputChange("adminEmail", e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* SMTP Address */}
                <div className="space-y-2">
                  <Label htmlFor="smtpAddress" className="text-sm font-medium text-foreground">
                    SMTP Address
                  </Label>
                  <Input
                    id="smtpAddress"
                    type="text"
                    placeholder="Enter SMTP server address"
                    value={formData.smtpAddress}
                    onChange={(e) => handleInputChange("smtpAddress", e.target.value)}
                    className="w-full"
                    disabled
                  />
                </div>

                {/* SMTP Port */}
                <div className="space-y-2">
                  <Label htmlFor="smtpPort" className="text-sm font-medium text-foreground">
                    SMTP Port
                  </Label>
                  <Input
                    id="smtpPort"
                    type="number"
                    placeholder="Enter SMTP port number"
                    value={formData.smtpPort}
                    onChange={(e) => handleInputChange("smtpPort", e.target.value)}
                    className="w-full"
                    disabled
                  />
                </div>

                {/* Save Button */}
                <div className="pt-4">
                  <Button 
                    onClick={handleSave}
                    disabled={isLoading}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
                    size="lg"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Save
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-secondary border-t border-border">
        <div className="container mx-auto px-6 py-6">
          <p className="text-center text-hint text-sm">
            © 2024 Enterprise Inventory ERP (Demo). All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Settings;
