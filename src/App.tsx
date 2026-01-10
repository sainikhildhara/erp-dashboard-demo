import { Toaster } from "@/shared/components/ui/toaster";
import { Toaster as Sonner } from "@/shared/components/ui/sonner";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "@/features/auth/contexts/AuthContext";
import NavigationDrawer from "@/shared/components/NavigationDrawer";
import { ProtectedRoute } from "@/shared/components/route-protection";
import BackButtonHandler from "@/shared/components/BackButtonHandler";
import Login from "@/features/auth/pages/Login";
import Index from "@/shared/pages/Index";
import Products from "@/features/products/pages/Products";
import CreateProduct from "@/features/products/pages/CreateProduct";
import EditProduct from "@/features/products/pages/EditProduct";
import ProductLogs from "@/features/products/pages/ProductLogs";
import RaiseIndent from "@/features/indents/pages/RaiseIndent";
import CreateIndent from "@/features/indents/pages/CreateIndent";
import UpdateSerial from "@/features/indents/pages/UpdateSerial";
import TransferInventory from "@/features/transfers/pages/TransferInventory";
import NewTransfer from "@/features/transfers/pages/NewTransfer";
import AcceptInventory from "@/features/transfers/pages/AcceptInventory";
import GatePass from "@/features/gate-pass/pages/GatePass";
import GenerateGatePass from "@/features/gate-pass/pages/GenerateGatePass";
import GenerateInternalGatePass from "@/features/gate-pass/pages/GenerateInternalGatePass";
import UserManagement from "@/features/rbac/pages/UserManagement";
import AddUser from "@/features/rbac/pages/AddUser";
import UpdateUser from "@/features/rbac/pages/UpdateUser";
import RoleManagement from "@/features/rbac/pages/RoleManagement";
import Settings from "@/shared/pages/Settings";
import Reports from "@/features/reports/pages/Reports";
import NotFound from "@/shared/pages/NotFound";

const queryClient = new QueryClient();

// Protected Routes Component
const ProtectedRoutes = () => {
  const { isAuthenticated, isLoading, privilegesLoaded } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <NavigationDrawer>
      <BackButtonHandler />
      <Routes>
            <Route path="/" element={<Index />} />
            
            {/* Product Management Routes */}
            <Route path="/products" element={
              <ProtectedRoute requiredPrivilege={['Products', 'View Products']}>
                <Products />
              </ProtectedRoute>
            } />
            <Route path="/create-product" element={
              <ProtectedRoute requiredPrivilege="Add Products">
                <CreateProduct />
              </ProtectedRoute>
            } />
            <Route path="/edit-product/:id" element={
              <ProtectedRoute requiredPrivilege="Edit Products">
                <EditProduct />
              </ProtectedRoute>
            } />
            <Route path="/product-logs/:id" element={
              <ProtectedRoute requiredPrivilege={['Products', 'View Products']}>
                <ProductLogs />
              </ProtectedRoute>
            } />
            
            
            {/* Indent Management Routes */}
            <Route path="/raise-indent" element={
              <ProtectedRoute requiredPrivilege={['Raise Indent', 'View Indent']}>
                <RaiseIndent />
              </ProtectedRoute>
            } />
            <Route path="/create-indent" element={
              <ProtectedRoute requiredPrivilege={['Add Indent', 'Raise Indent']}>
                <CreateIndent />
              </ProtectedRoute>
            } />
            <Route path="/update-serial" element={
              <ProtectedRoute requiredPrivilege={['Raise Indent', 'View Indent']}>
                <UpdateSerial />
              </ProtectedRoute>
            } />
            
            {/* Inventory Management Routes */}
            <Route path="/transfer-inventory" element={
              <ProtectedRoute requiredPrivilege={['Transfer Inventory', 'View InvnetoryTransfers', 'View Transfers']}>
                <TransferInventory />
              </ProtectedRoute>
            } />
            <Route path="/new-transfer" element={
              <ProtectedRoute requiredPrivilege={['Create Transfer', 'Add Transfer', 'Transfer Inventory']}>
                <NewTransfer />
              </ProtectedRoute>
            } />
            <Route path="/accept-inventory" element={
              <ProtectedRoute requiredPrivilege={['Accept Inventory', 'Accept Invnetory']}>
                <AcceptInventory />
              </ProtectedRoute>
            } />
            
            {/* Gate Pass Routes */}
            <Route path="/gate-pass" element={
              <ProtectedRoute requiredPrivilege={['Gate Pass', 'View GatePass', 'ViewAndPrint GatePass']}>
                <GatePass />
              </ProtectedRoute>
            } />
            <Route path="/generate-gate-pass" element={
              <ProtectedRoute requiredPrivilege={['Create Gate Pass', 'Add Gate Pass', 'Gate Pass']}>
                <GenerateGatePass />
              </ProtectedRoute>
            } />
            <Route path="/generate-internal-gate-pass" element={
              <ProtectedRoute requiredPrivilege={['Create Gate Pass', 'Add Gate Pass', 'Gate Pass']}>
                <GenerateInternalGatePass />
              </ProtectedRoute>
            } />
            
            {/* User Management Routes */}
            <Route path="/user-management" element={
              <ProtectedRoute requiredPrivilege={['User Management', 'View Users']}>
                <UserManagement />
              </ProtectedRoute>
            } />
            <Route path="/add-user" element={
              <ProtectedRoute requiredPrivilege="User Management">
                <AddUser />
              </ProtectedRoute>
            } />
            <Route path="/update-user" element={
              <ProtectedRoute requiredPrivilege="User Management">
                <UpdateUser />
              </ProtectedRoute>
            } />
            <Route path="/role-management" element={
              <ProtectedRoute requiredPrivilege="User Management">
                <RoleManagement />
              </ProtectedRoute>
            } />
            
            {/* Settings Route */}
            <Route path="/settings" element={
              <ProtectedRoute requiredPrivilege="View Settings">
                <Settings />
              </ProtectedRoute>
            } />
            
            {/* Reports Route */}
            <Route path="/reports" element={
              <ProtectedRoute requiredPrivilege={['Reports', 'View Reports']}>
                <Reports />
              </ProtectedRoute>
            } />
            
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
    </NavigationDrawer>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <ProtectedRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
