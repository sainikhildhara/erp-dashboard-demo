import React, { useState, createContext, useContext, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { cn } from '@/shared/lib/utils';
import { useAuth } from '@/features/auth/contexts/AuthContext';
import { Button } from '@/shared/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { usePrivilegeUI, useUserPrivileges } from '@/shared/hooks/use-privileges';
import { 
  Home,
  Package,
  FileText,
  Truck,
  CheckCircle,
  ArrowRight,
  Users,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Shield,
  BarChart3
} from 'lucide-react';

// Context for sharing navigation state
interface NavigationContextType {
  isMobileOpen: boolean;
  toggleMobileDrawer: () => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within NavigationDrawer');
  }
  return context;
};

interface NavigationItem {
  id: string;
  label: string;
  path: string;
  icon: React.ElementType;
  requiredPrivilege?: string | string[];
}

const navigationItems: NavigationItem[] = [
  { id: 'home', label: 'Home', path: '/', icon: Home },
  { id: 'products', label: 'Products', path: '/products', icon: Package, requiredPrivilege: ['Products', 'View Products'] },
  { id: 'raise-indent', label: 'Raise Indent', path: '/raise-indent', icon: FileText, requiredPrivilege: ['Raise Indent', 'View Indent'] },
  { id: 'transfer-inventory', label: 'Transfer Inventory', path: '/transfer-inventory', icon: Truck, requiredPrivilege: ['Transfer Inventory', 'View InvnetoryTransfers', 'View Transfers'] },
  { id: 'accept-inventory', label: 'Accept Inventory', path: '/accept-inventory', icon: CheckCircle, requiredPrivilege: ['Accept Inventory', 'Accept Invnetory'] },
  { id: 'gate-pass', label: 'Gate Pass', path: '/gate-pass', icon: ArrowRight, requiredPrivilege: ['Gate Pass', 'View GatePass', 'ViewAndPrint GatePass'] },
  { id: 'reports', label: 'Reports', path: '/reports', icon: BarChart3, requiredPrivilege: ['Reports', 'View Reports'] },
  { id: 'user-management', label: 'User Management', path: '/user-management', icon: Users, requiredPrivilege: ['User Management', 'View Users'] },
];

interface NavigationDrawerProps {
  children: React.ReactNode;
}

const DrawerContent = ({ isMobile = false, isExpanded = false, onNavigate, onToggleExpanded }: {
  isMobile?: boolean;
  isExpanded?: boolean;
  onNavigate: (path: string) => void;
  onToggleExpanded?: () => void;
}) => {
  const location = useLocation();
  const { logout, username } = useAuth();
  const { shouldShow } = usePrivilegeUI();
  const { userInfo } = useUserPrivileges();
  
  const isActiveRoute = (path: string) => {
    return location.pathname === path;
  };

  // Check if user has Administrator role (bypass privilege checks)
  const isAdministrator = userInfo?.roleName?.toLowerCase() === 'administrator';

  // Filter navigation items based on privileges
  const visibleNavigationItems = navigationItems.filter(item => {
    if (!item.requiredPrivilege) {
      return true; // Home page is always visible
    }
    // Administrator role has access to all features
    if (isAdministrator) {
      return true;
    }
    return shouldShow(item.requiredPrivilege);
  });

  return (
    <TooltipProvider>
    <div className="flex flex-col h-full">
      {/* Header Section */}
        <div className={cn(
          "bg-primary py-8 px-6 shadow-lg flex-shrink-0",
          !isMobile && !isExpanded && "relative"
        )}>
        <div className="flex items-center justify-between h-full">
          {/* Logo and App Name */}
          <div className="flex items-center space-x-3">
              {/* Show company icon only when expanded or on mobile */}
              {(isMobile || isExpanded) ? (
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center p-1">
              <img 
                src="/erp-logo.svg" 
                alt="ERP Logo" 
                className="w-full h-full"
              />
            </div>
              ) : (
                /* Show expand button when collapsed on desktop */
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 bg-white/20 hover:bg-white/30 text-white transition-all duration-200 rounded-lg"
                  onClick={onToggleExpanded}
                  aria-label="Expand navigation"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            {(isMobile || isExpanded) && (
              <div className="flex flex-col">
                <span className="font-semibold text-white text-sm">Enterprise Inventory</span>
                  <span className="text-xs text-white/80">ERP (Demo)</span>
              </div>
            )}
          </div>
          
          {/* Collapse button when expanded on desktop */}
          {!isMobile && isExpanded && onToggleExpanded && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 bg-white/20 hover:bg-white/30 text-white transition-all duration-200 rounded-lg"
              onClick={onToggleExpanded}
              aria-label="Collapse navigation"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Navigation Items */}
      <div className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {visibleNavigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = isActiveRoute(item.path);
          
            const buttonContent = (
            <Button
              key={item.id}
              variant="ghost"
              className={cn(
                "w-full justify-start px-3 py-2.5 h-auto transition-all duration-200",
                "hover:bg-accent hover:text-accent-foreground",
                isActive 
                  ? "bg-primary/10 text-primary font-medium" 
                  : "text-foreground",
                !isMobile && !isExpanded ? "justify-center px-2" : ""
              )}
              onClick={() => onNavigate(item.path)}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className={cn(
                "h-5 w-5 flex-shrink-0",
                (isMobile || isExpanded) ? "mr-3" : ""
              )} />
              {(isMobile || isExpanded) && (
                <span className="truncate text-sm">{item.label}</span>
              )}
            </Button>
          );

            // Wrap with tooltip when collapsed on desktop
            if (!isMobile && !isExpanded) {
              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>
                    {buttonContent}
                  </TooltipTrigger>
                  <TooltipContent side="right" className="bg-card border border-border">
                    <p>{item.label}</p>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return buttonContent;
        })}
      </div>

      {/* User Profile Section */}
      <div className="p-4 border-t border-border flex-shrink-0">
        <div className="space-y-3">
          {/* User Info */}
          <div className={cn(
            "flex items-center",
            (isMobile || isExpanded) ? "space-x-3" : "justify-center"
          )}>
            <Avatar className="h-8 w-8 ring-2 ring-border">
              <AvatarImage src="" alt="User" />
              <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                {username ? username.substring(0, 2).toUpperCase() : 'U'}
              </AvatarFallback>
            </Avatar>
            {(isMobile || isExpanded) && (
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-foreground truncate">
                  {username || 'User'}
                </span>
                <span className="text-xs text-muted-foreground">Logged in</span>
              </div>
            )}
          </div>

          {/* Logout Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => logout()}
            className={cn(
              "w-full transition-all duration-200 text-foreground hover:bg-destructive/90 hover:text-destructive-foreground",
              (isMobile || isExpanded) ? "justify-start px-3" : "justify-center px-2"
            )}
          >
            <LogOut className={cn(
              "h-4 w-4",
              (isMobile || isExpanded) ? "mr-2" : ""
            )} />
            {(isMobile || isExpanded) && (
              <span className="text-sm">Logout</span>
            )}
          </Button>
        </div>
      </div>
    </div>
    </TooltipProvider>
  );
};

export default function NavigationDrawer({ children }: NavigationDrawerProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const navigate = useNavigate();
  const drawerRef = useRef<HTMLDivElement>(null);

  // Lock background scroll when mobile drawer is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileOpen]);

  // Handle ESC key to close mobile drawer
  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isMobileOpen) {
        setIsMobileOpen(false);
      }
    };

    if (isMobileOpen) {
      document.addEventListener('keydown', handleEscKey);
    }

    return () => {
      document.removeEventListener('keydown', handleEscKey);
    };
  }, [isMobileOpen]);

  // Handle edge swipe to open drawer (mobile)
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let isSwiping = false;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      isSwiping = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isSwiping) {
        const deltaX = e.touches[0].clientX - startX;
        const deltaY = e.touches[0].clientY - startY;
        
        // Check if it's a horizontal swipe from left edge
        if (Math.abs(deltaX) > Math.abs(deltaY) && deltaX > 50 && startX < 50) {
          isSwiping = true;
          if (!isMobileOpen) {
            setIsMobileOpen(true);
          }
        }
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
    };
  }, [isMobileOpen]);

  const handleNavigation = (path: string) => {
    navigate(path);
    setIsMobileOpen(false);
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  const toggleMobileDrawer = () => {
    setIsMobileOpen(!isMobileOpen);
  };

  const contextValue: NavigationContextType = {
    isMobileOpen,
    toggleMobileDrawer,
  };

  return (
    <NavigationContext.Provider value={contextValue}>
      <div className="flex h-screen bg-background">
        {/* Mobile Navigation Drawer - Only visible when open */}
        {isMobileOpen && (
          <div 
            ref={drawerRef}
            className="fixed left-0 top-0 h-full w-[85%] max-w-sm bg-card border-r border-border shadow-xl z-50 md:hidden transition-transform duration-300 ease-out"
            role="navigation"
            aria-label="Main navigation"
            aria-expanded={isMobileOpen}
          >
            <DrawerContent 
              isMobile={true} 
              onNavigate={handleNavigation} 
            />
          </div>
        )}

        {/* Desktop Navigation Drawer - Always visible on desktop */}
        <div 
          className={cn(
            "hidden md:block h-full bg-card border-r border-border shadow-xl transition-all duration-300 ease-out",
            isExpanded ? "w-72" : "w-16"
          )}
          role="navigation"
          aria-label="Main navigation"
          aria-expanded={isExpanded}
        >
          <DrawerContent 
            isMobile={false} 
            isExpanded={isExpanded}
            onNavigate={handleNavigation}
            onToggleExpanded={toggleExpanded}
          />
        </div>

        {/* Mobile Overlay/Scrim - Only visible when mobile drawer is open */}
        {isMobileOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Main Content - Full width on mobile, adjusted on desktop */}
        <div className="flex-1 transition-all duration-300 ease-out overflow-hidden">
          <div className="h-full overflow-auto">
            {children}
          </div>
        </div>
      </div>
    </NavigationContext.Provider>
  );
} 