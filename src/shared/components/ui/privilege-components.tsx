/**
 * Privilege-Aware UI Components
 * 
 * Reusable components that automatically handle privilege-based visibility
 * and functionality based on user permissions.
 */

import React from 'react';
import { Button, ButtonProps } from '@/shared/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { usePrivilegeUI } from '@/shared/hooks/use-privileges';

interface PrivilegeButtonProps extends Omit<ButtonProps, 'disabled'> {
  requiredPrivilege: string | string[];
  disabledMessage?: string;
  children: React.ReactNode;
}

/**
 * Button component that automatically disables based on privileges
 */
export const PrivilegeButton: React.FC<PrivilegeButtonProps> = ({
  requiredPrivilege,
  disabledMessage = "You don't have permission to perform this action.",
  children,
  ...buttonProps
}) => {
  const { getButtonProps, shouldEnable } = usePrivilegeUI();
  
  const buttonPropsWithPrivilege = getButtonProps(requiredPrivilege, disabledMessage);
  const isEnabled = shouldEnable(requiredPrivilege);

  if (!isEnabled) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button {...buttonProps} {...buttonPropsWithPrivilege}>
              {children}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{disabledMessage}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Button {...buttonProps}>
      {children}
    </Button>
  );
};

interface PrivilegeWrapperProps {
  requiredPrivilege: string | string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
  mode?: 'hide' | 'disable';
}

/**
 * Wrapper component that conditionally renders children based on privileges
 */
export const PrivilegeWrapper: React.FC<PrivilegeWrapperProps> = ({
  requiredPrivilege,
  children,
  fallback = null,
  mode = 'hide'
}) => {
  const { shouldShow, shouldEnable, isReady } = usePrivilegeUI();

  // If privileges aren't ready yet, show content (to avoid hiding everything during loading)
  // The privilege manager will handle the actual checks
  if (!isReady) {
    return <>{children}</>;
  }

  if (mode === 'hide') {
    return shouldShow(requiredPrivilege) ? <>{children}</> : <>{fallback}</>;
  }

  if (mode === 'disable') {
    const isEnabled = shouldEnable(requiredPrivilege);
    return (
      <div style={{ opacity: isEnabled ? 1 : 0.5, pointerEvents: isEnabled ? 'auto' : 'none' }}>
        {children}
      </div>
    );
  }

  return <>{children}</>;
};

interface PrivilegeTooltipProps {
  requiredPrivilege: string | string[];
  children: React.ReactNode;
  disabledMessage?: string;
}

/**
 * Tooltip component that shows permission message when user lacks privilege
 */
export const PrivilegeTooltip: React.FC<PrivilegeTooltipProps> = ({
  requiredPrivilege,
  children,
  disabledMessage = "You don't have permission to perform this action."
}) => {
  const { shouldEnable } = usePrivilegeUI();
  const isEnabled = shouldEnable(requiredPrivilege);

  if (isEnabled) {
    return <>{children}</>;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {children}
        </TooltipTrigger>
        <TooltipContent>
          <p>{disabledMessage}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

interface PrivilegeIconButtonProps extends Omit<ButtonProps, 'disabled'> {
  requiredPrivilege: string | string[];
  disabledMessage?: string;
  children: React.ReactNode;
}

/**
 * Icon button component with privilege checking
 */
export const PrivilegeIconButton: React.FC<PrivilegeIconButtonProps> = ({
  requiredPrivilege,
  disabledMessage = "You don't have permission to perform this action.",
  children,
  ...buttonProps
}) => {
  const { getButtonProps, shouldEnable } = usePrivilegeUI();
  
  const buttonPropsWithPrivilege = getButtonProps(requiredPrivilege, disabledMessage);
  const isEnabled = shouldEnable(requiredPrivilege);

  if (!isEnabled) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button {...buttonProps} {...buttonPropsWithPrivilege} size="icon">
              {children}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{disabledMessage}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Button {...buttonProps} size="icon">
      {children}
    </Button>
  );
};

interface PrivilegeMenuItemProps {
  requiredPrivilege: string | string[];
  children: React.ReactNode;
  disabledMessage?: string;
}

/**
 * Menu item component with privilege checking
 */
export const PrivilegeMenuItem: React.FC<PrivilegeMenuItemProps> = ({
  requiredPrivilege,
  children,
  disabledMessage = "You don't have permission to access this feature."
}) => {
  const { shouldShow } = usePrivilegeUI();

  if (!shouldShow(requiredPrivilege)) {
    return null;
  }

  return <>{children}</>;
};

/**
 * Higher-order component for privilege-based access control
 */
export const withPrivilege = <P extends object>(
  Component: React.ComponentType<P>,
  requiredPrivilege: string | string[],
  fallbackComponent?: React.ComponentType<P>
) => {
  const PrivilegeComponent: React.FC<P> = (props) => {
    const { shouldShow } = usePrivilegeUI();

    if (!shouldShow(requiredPrivilege)) {
      if (fallbackComponent) {
        return <fallbackComponent {...props} />;
      }
      return null;
    }

    return <Component {...props} />;
  };

  PrivilegeComponent.displayName = `withPrivilege(${Component.displayName || Component.name})`;
  
  return PrivilegeComponent;
};

/**
 * Hook for creating privilege-aware event handlers
 */
export const usePrivilegeHandler = () => {
  const { shouldEnable } = usePrivilegeUI();

  const createHandler = <T extends (...args: any[]) => any>(
    handler: T,
    requiredPrivilege: string | string[]
  ): T => {
    return ((...args: Parameters<T>) => {
      if (!shouldEnable(requiredPrivilege)) {
        console.warn(`Action blocked: User lacks required privilege ${requiredPrivilege}`);
        return;
      }
      return handler(...args);
    }) as T;
  };

  return { createHandler };
};
