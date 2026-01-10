/**
 * Privilege Status Indicator Component
 * 
 * Shows the current user's privilege status and provides debugging information
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { useUserPrivileges } from '@/shared/hooks/use-privileges';
import { useAuth } from '@/features/auth/contexts/AuthContext';
import { RefreshCw, Shield, User, AlertCircle } from 'lucide-react';

interface PrivilegeStatusProps {
  showDetails?: boolean;
  className?: string;
}

export const PrivilegeStatus: React.FC<PrivilegeStatusProps> = ({ 
  showDetails = false, 
  className = '' 
}) => {
  const { privileges, userInfo, isReady, refreshPrivileges } = useUserPrivileges();
  const { privilegesLoaded } = useAuth();

  const handleRefresh = async () => {
    try {
      await refreshPrivileges();
    } catch (error) {
      console.error('Failed to refresh privileges:', error);
    }
  };

  if (!showDetails) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <Shield className="h-4 w-4" />
        <span className="text-sm">
          {isReady ? `${privileges.length} privileges` : 'Loading...'}
        </span>
        {!privilegesLoaded && (
          <AlertCircle className="h-4 w-4 text-yellow-500" />
        )}
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <CardTitle className="text-lg">Privilege Status</CardTitle>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={!isReady}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
        <CardDescription>
          Current user privileges and role information
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* User Information */}
        {userInfo && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <User className="h-4 w-4" />
              <span className="font-medium">User Information</span>
            </div>
            <div className="pl-6 space-y-1 text-sm">
              <div><strong>User ID:</strong> {userInfo.userId}</div>
              <div><strong>Name:</strong> {userInfo.userName}</div>
              <div><strong>Role ID:</strong> {userInfo.roleId}</div>
              <div><strong>Role:</strong> {userInfo.roleName}</div>
            </div>
          </div>
        )}

        {/* Status Indicators */}
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Shield className="h-4 w-4" />
            <span className="font-medium">Status</span>
          </div>
          <div className="pl-6 space-y-2">
            <div className="flex items-center space-x-2">
              <Badge variant={isReady ? "default" : "secondary"}>
                {isReady ? "Ready" : "Loading"}
              </Badge>
              <Badge variant={privilegesLoaded ? "default" : "destructive"}>
                {privilegesLoaded ? "Loaded" : "Failed"}
              </Badge>
            </div>
            <div className="text-sm text-muted-foreground">
              Total privileges: {privileges.length}
            </div>
          </div>
        </div>

        {/* Privileges List */}
        {privileges.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Shield className="h-4 w-4" />
              <span className="font-medium">User Privileges</span>
            </div>
            <div className="pl-6">
              <div className="flex flex-wrap gap-2">
                {privileges.map((privilege) => (
                  <Badge key={privilege.Id} variant="outline">
                    {privilege.PrevilageName}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Error State */}
        {!privilegesLoaded && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-yellow-600">
              <AlertCircle className="h-4 w-4" />
              <span className="font-medium">Warning</span>
            </div>
            <div className="pl-6 text-sm text-muted-foreground">
              Unable to load user privileges. Some features may be unavailable.
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

/**
 * Compact privilege indicator for headers/toolbars
 */
export const PrivilegeIndicator: React.FC = () => {
  const { privileges, isReady } = useUserPrivileges();
  const { privilegesLoaded } = useAuth();

  if (!isReady) {
    return (
      <div className="flex items-center space-x-1 text-muted-foreground">
        <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
        <span className="text-xs">Loading privileges...</span>
      </div>
    );
  }

  if (!privilegesLoaded) {
    return (
      <div className="flex items-center space-x-1 text-yellow-600">
        <div className="w-2 h-2 bg-yellow-500 rounded-full" />
        <span className="text-xs">Limited access</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-1 text-green-600">
      <div className="w-2 h-2 bg-green-500 rounded-full" />
      <span className="text-xs">{privileges.length} privileges</span>
    </div>
  );
};
