/**
 * Route Protection Components
 * 
 * Components for protecting routes based on user privileges
 */

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRouteGuard } from '@/shared/hooks/use-privileges';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { AlertTriangle, Home, ArrowLeft } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPrivilege: string | string[];
  fallbackPath?: string;
}

/**
 * Component that protects routes based on privileges
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredPrivilege,
  fallbackPath = '/'
}) => {
  const { canAccessRoute, isReady } = useRouteGuard();
  const location = useLocation();

  // Show loading while privileges are being loaded
  if (!isReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading permissions...</p>
        </div>
      </div>
    );
  }

  // Check if user has required privilege
  if (!canAccessRoute(requiredPrivilege)) {
    return <AccessDenied requiredPrivilege={requiredPrivilege} attemptedPath={location.pathname} />;
  }

  return <>{children}</>;
};

/**
 * Access Denied page component
 */
export const AccessDenied: React.FC<{ 
  requiredPrivilege?: string | string[];
  attemptedPath?: string;
}> = ({ requiredPrivilege, attemptedPath }) => {
  const navigate = useNavigate();

  const getPrivilegeText = () => {
    if (!requiredPrivilege) return 'this resource';
    if (Array.isArray(requiredPrivilege)) {
      // Format privilege names nicely
      const formatted = requiredPrivilege.map(p => `"${p}"`).join(', ');
      return formatted;
    }
    return `"${requiredPrivilege}"`;
  };

  const getPageName = () => {
    if (!attemptedPath) return 'this page';
    // Extract page name from path
    const pathParts = attemptedPath.split('/').filter(p => p);
    if (pathParts.length === 0) return 'Home';
    // Capitalize and format
    return pathParts[pathParts.length - 1]
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-lg shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <CardTitle className="text-2xl mb-2">Access Denied</CardTitle>
          <CardDescription className="text-base">
            You don't have the required permission to access this page.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <p className="text-sm font-medium text-foreground">
              Required Privilege:
            </p>
            <p className="text-sm text-muted-foreground">
              {getPrivilegeText()}
            </p>
            {attemptedPath && (
              <>
                <p className="text-sm font-medium text-foreground mt-3">
                  Page:
                </p>
                <p className="text-sm text-muted-foreground">
                  {getPageName()}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Button 
              onClick={() => navigate(-1)} 
              variant="outline" 
              className="w-full sm:w-auto"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
            <Button 
              onClick={() => navigate('/')} 
              className="w-full sm:w-auto"
            >
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

/**
 * Higher-order component for protecting routes
 */
export const withRouteProtection = <P extends object>(
  Component: React.ComponentType<P>,
  requiredPrivilege: string | string[],
  fallbackPath?: string
) => {
  const ProtectedComponent: React.FC<P> = (props) => {
    return (
      <ProtectedRoute requiredPrivilege={requiredPrivilege} fallbackPath={fallbackPath}>
        <Component {...props} />
      </ProtectedRoute>
    );
  };

  ProtectedComponent.displayName = `withRouteProtection(${Component.displayName || Component.name})`;
  
  return ProtectedComponent;
};

/**
 * Hook for programmatic route protection
 */
export const useRouteProtection = () => {
  const { canAccessRoute, isReady } = useRouteGuard();
  const location = useLocation();

  const protectRoute = (requiredPrivilege: string | string[], fallbackPath = '/') => {
    if (!isReady) {
      return false; // Don't allow navigation while privileges are loading
    }

    if (!canAccessRoute(requiredPrivilege)) {
      // Redirect to fallback path
      window.location.href = fallbackPath;
      return false;
    }

    return true;
  };

  const checkRouteAccess = (requiredPrivilege: string | string[]): boolean => {
    if (!isReady) {
      return false;
    }
    return canAccessRoute(requiredPrivilege);
  };

  return {
    protectRoute,
    checkRouteAccess,
    isReady,
    currentPath: location.pathname,
  };
};
