import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Package, FileText, Truck, CheckCircle, ArrowRight, Users, BarChart } from "lucide-react";
import { Link } from "react-router-dom";
import AppBar from "@/shared/components/AppBar";
import { PrivilegeWrapper } from "@/shared/components/ui/privilege-components";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <AppBar 
        title="Enterprise Inventory ERP (Demo)"
        subtitle="Inventory Management System"
      />

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-6 py-8">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-semibold text-foreground">
              Choose Your Workspace
            </h2>
          </div>

          {/* Action Cards */}
          <div className="space-y-8">
            {/* First Row - 2 Cards */}
            <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
              {/* Products Card */}
              <PrivilegeWrapper 
                requiredPrivilege={['Products', 'View Products', 'Add Products', 'Edit Products', 'Delete Products']}
              >
                <Card className="group hover:shadow-2xl transition-all duration-300 hover:scale-105 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <Package className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                        <h3 className="text-xl font-semibold text-foreground mb-2">
                        Products
                      </h3>
                        <p className="text-hint text-sm leading-relaxed">
                        Manage your product catalog, track inventory, and maintain detailed specifications
                      </p>
                    </div>
                    <Link to="/products" className="block">
                      <Button 
                        variant="hero" 
                        size="lg" 
                        className="w-full group/btn"
                      >
                        Access Products
                        <ArrowRight className="ml-2 w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              </PrivilegeWrapper>

              {/* Raise Indent Card */}
              <PrivilegeWrapper 
                requiredPrivilege={['Raise Indent', 'Add Indent', 'View Indent']}
              >
                <Card className="group hover:shadow-2xl transition-all duration-300 hover:scale-105 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <FileText className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-2">
                        Raise Indent
                      </h3>
                      <p className="text-hint text-sm leading-relaxed">
                        Create and manage indents for products with comprehensive tracking and approval workflow
                      </p>
                    </div>
                    <Link to="/raise-indent" className="block">
                      <Button 
                        variant="hero" 
                        size="lg" 
                        className="w-full group/btn"
                      >
                        Raise Indent
                        <ArrowRight className="ml-2 w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              </PrivilegeWrapper>
            </div>

            {/* Second Row - 4 Cards */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
              {/* Transfer Inventory Card */}
              <PrivilegeWrapper 
                requiredPrivilege={['Transfer Inventory', 'View InvnetoryTransfers', 'View Transfers']}
              >
                <Card className="group hover:shadow-2xl transition-all duration-300 hover:scale-105 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <Truck className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-2">
                        Transfer Inventory
                      </h3>
                      <p className="text-hint text-sm leading-relaxed">
                        Manage inventory transfers between locations with comprehensive tracking and status management
                      </p>
                    </div>
                    <Link to="/transfer-inventory" className="block">
                      <Button 
                        variant="hero" 
                        size="lg" 
                        className="w-full group/btn"
                      >
                        Transfer Inventory
                        <ArrowRight className="ml-2 w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              </PrivilegeWrapper>

              {/* Accept Inventory Card */}
              <PrivilegeWrapper 
                requiredPrivilege={['Accept Inventory', 'Accept Invnetory']}
              >
                <Card className="group hover:shadow-2xl transition-all duration-300 hover:scale-105 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <CheckCircle className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-2">
                        Accept Inventory
                      </h3>
                      <p className="text-hint text-sm leading-relaxed">
                        Review and accept incoming inventory transfers with approval workflow and project tracking
                      </p>
                    </div>
                    <Link to="/accept-inventory" className="block">
                      <Button 
                        variant="hero" 
                        size="lg" 
                        className="w-full group/btn"
                      >
                        Accept Inventory
                        <ArrowRight className="ml-2 w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              </PrivilegeWrapper>

              {/* Gate Pass Card */}
              <PrivilegeWrapper 
                requiredPrivilege={['Gate Pass', 'View GatePass', 'ViewAndPrint GatePass']}
              >
                <Card className="group hover:shadow-2xl transition-all duration-300 hover:scale-105 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <FileText className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-2">
                        Gate Pass
                      </h3>
                      <p className="text-hint text-sm leading-relaxed">
                        Manage gate passes, track product movements, and handle returns with comprehensive documentation
                      </p>
                    </div>
                    <Link to="/gate-pass" className="block">
                      <Button 
                        variant="hero" 
                        size="lg" 
                        className="w-full group/btn"
                      >
                        Gate Pass
                        <ArrowRight className="ml-2 w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              </PrivilegeWrapper>

              {/* User Management Card */}
              <PrivilegeWrapper 
                requiredPrivilege={['User Management', 'View Users']}
              >
                <Card className="group hover:shadow-2xl transition-all duration-300 hover:scale-105 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <Users className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-2">
                        User Management
                      </h3>
                      <p className="text-hint text-sm leading-relaxed">
                        Manage user accounts, roles, permissions, and access controls across the platform
                      </p>
                    </div>
                    <Link to="/user-management" className="block">
                      <Button 
                        variant="hero" 
                        size="lg" 
                        className="w-full group/btn"
                      >
                        User Management
                        <ArrowRight className="ml-2 w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              </PrivilegeWrapper>

              {/* Reports Card */}
              <PrivilegeWrapper 
                requiredPrivilege={['Reports', 'View Reports']}
              >
                <Card className="group hover:shadow-2xl transition-all duration-300 hover:scale-105 border-border/50 bg-white/50 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <BarChart className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-2">
                        Reports
                      </h3>
                      <p className="text-hint text-sm leading-relaxed">
                        Generate and view comprehensive reports, analytics, and insights across all modules
                      </p>
                    </div>
                    <Link to="/reports" className="block">
                      <Button 
                        variant="hero" 
                        size="lg" 
                        className="w-full group/btn"
                      >
                        Access Reports
                        <ArrowRight className="ml-2 w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
              </PrivilegeWrapper>
            </div>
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

export default Index;