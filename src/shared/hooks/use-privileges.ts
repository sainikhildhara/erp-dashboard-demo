/**
 * React Hooks for Privilege Management
 * 
 * Custom hooks that provide easy access to privilege checking functionality
 * throughout the React application.
 */

import { useCallback, useEffect, useState } from 'react';
import { privilegeManager, UserPrivilege, Privilege } from '@/features/rbac/services/privilegeManager';

/**
 * Hook for checking individual privileges
 */
export const usePrivilege = () => {
  const [isReady, setIsReady] = useState(privilegeManager.isReady());

  useEffect(() => {
    // Check immediately
    setIsReady(privilegeManager.isReady());
    
    // Poll for privilege manager initialization (in case it's still loading)
    const interval = setInterval(() => {
      const ready = privilegeManager.isReady();
      setIsReady(ready);
      // Clear interval once ready
      if (ready) {
        clearInterval(interval);
      }
    }, 100);
    
    // Cleanup interval after 5 seconds max
    const timeout = setTimeout(() => {
      clearInterval(interval);
    }, 5000);
    
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  const hasPrivilege = useCallback((privilegeName: string): boolean => {
    return privilegeManager.hasPrivilege(privilegeName);
  }, []);

  const hasPrivilegeById = useCallback((privilegeId: number): boolean => {
    return privilegeManager.hasPrivilegeById(privilegeId);
  }, []);

  const hasAny = useCallback((privilegeNamesOrIds: (string | number)[]): boolean => {
    return privilegeManager.hasAny(privilegeNamesOrIds);
  }, []);

  const hasAll = useCallback((privilegeNamesOrIds: (string | number)[]): boolean => {
    return privilegeManager.hasAll(privilegeNamesOrIds);
  }, []);

  return {
    hasPrivilege,
    hasPrivilegeById,
    hasAny,
    hasAll,
    isReady,
  };
};

/**
 * Hook for getting user privileges and information
 */
export const useUserPrivileges = () => {
  const [privileges, setPrivileges] = useState<UserPrivilege[]>([]);
  const [allPrivileges, setAllPrivileges] = useState<Privilege[]>([]);
  const [userInfo, setUserInfo] = useState<{ userId: string; userName: string; roleId: number; roleName: string } | null>(null);
  const [isReady, setIsReady] = useState(privilegeManager.isReady());

  useEffect(() => {
    const updateState = () => {
      setPrivileges(privilegeManager.getPrivileges());
      setAllPrivileges(privilegeManager.getAllPrivileges());
      setUserInfo(privilegeManager.getUserInfo());
      setIsReady(privilegeManager.isReady());
    };

    updateState();
  }, []);

  const refreshPrivileges = useCallback(async () => {
    try {
      await privilegeManager.refreshUserPrivileges();
      setPrivileges(privilegeManager.getPrivileges());
      setUserInfo(privilegeManager.getUserInfo());
    } catch (error) {
      console.error('Failed to refresh privileges:', error);
      throw error;
    }
  }, []);

  return {
    privileges,
    allPrivileges,
    userInfo,
    isReady,
    refreshPrivileges,
  };
};

/**
 * Hook for privilege-based conditional rendering
 */
export const usePrivilegeGuard = () => {
  const { hasPrivilege, hasPrivilegeById, hasAny, hasAll, isReady } = usePrivilege();

  const canAccess = useCallback((privilegeName: string): boolean => {
    return hasPrivilege(privilegeName);
  }, [hasPrivilege]);

  const canAccessById = useCallback((privilegeId: number): boolean => {
    return hasPrivilegeById(privilegeId);
  }, [hasPrivilegeById]);

  const canAccessAny = useCallback((privilegeNamesOrIds: (string | number)[]): boolean => {
    return hasAny(privilegeNamesOrIds);
  }, [hasAny]);

  const canAccessAll = useCallback((privilegeNamesOrIds: (string | number)[]): boolean => {
    return hasAll(privilegeNamesOrIds);
  }, [hasAll]);

  return {
    canAccess,
    canAccessById,
    canAccessAny,
    canAccessAll,
    isReady,
  };
};

/**
 * Hook for privilege-based UI state management
 */
export const usePrivilegeUI = () => {
  const { hasPrivilege, hasAny, isReady } = usePrivilege();

  const getButtonProps = useCallback((requiredPrivilege: string | string[], disabledMessage = "You don't have permission to perform this action.") => {
    const privileges = Array.isArray(requiredPrivilege) ? requiredPrivilege : [requiredPrivilege];
    const hasRequiredPrivilege = hasAny(privileges);
    
    return {
      disabled: !hasRequiredPrivilege,
      title: !hasRequiredPrivilege ? disabledMessage : undefined,
    };
  }, [hasAny]);

  const getVisibilityProps = useCallback((requiredPrivilege: string | string[]) => {
    const privileges = Array.isArray(requiredPrivilege) ? requiredPrivilege : [requiredPrivilege];
    const hasRequiredPrivilege = hasAny(privileges);
    
    return {
      style: { display: hasRequiredPrivilege ? 'block' : 'none' },
    };
  }, [hasAny]);

  const shouldShow = useCallback((requiredPrivilege: string | string[]): boolean => {
    const privileges = Array.isArray(requiredPrivilege) ? requiredPrivilege : [requiredPrivilege];
    return hasAny(privileges);
  }, [hasAny]);

  const shouldEnable = useCallback((requiredPrivilege: string | string[]): boolean => {
    const privileges = Array.isArray(requiredPrivilege) ? requiredPrivilege : [requiredPrivilege];
    return hasAny(privileges);
  }, [hasAny]);

  return {
    getButtonProps,
    getVisibilityProps,
    shouldShow,
    shouldEnable,
    isReady,
  };
};

/**
 * Hook for route protection based on privileges
 */
export const useRouteGuard = () => {
  const { hasPrivilege, hasAny, isReady } = usePrivilege();

  const canAccessRoute = useCallback((routePrivilege: string | string[]): boolean => {
    if (!isReady) {
      return false; // Don't allow access while privileges are loading
    }
    
    const privileges = Array.isArray(routePrivilege) ? routePrivilege : [routePrivilege];
    return hasAny(privileges);
  }, [hasAny, isReady]);

  const getRouteAccessDeniedMessage = useCallback((routeName: string): string => {
    return `Access denied. You don't have permission to access ${routeName}.`;
  }, []);

  return {
    canAccessRoute,
    getRouteAccessDeniedMessage,
    isReady,
  };
};
