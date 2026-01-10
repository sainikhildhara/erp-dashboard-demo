import React from 'react';
import { useNavigation } from '@/shared/components/NavigationDrawer';
import MobileMenuButton from '@/shared/components/MobileMenuButton';
import { Button } from '@/shared/components/ui/button';
import { Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePrivilegeUI } from '@/shared/hooks/use-privileges';

interface AppBarProps {
  title: string;
  subtitle?: string;
  showLogo?: boolean;
  children?: React.ReactNode;
  backButton?: React.ReactNode;
  actionButton?: React.ReactNode;
}

export default function AppBar({ title, subtitle, showLogo = true, children, backButton, actionButton }: AppBarProps) {
  const { isMobileOpen, toggleMobileDrawer } = useNavigation();
  const { shouldShow } = usePrivilegeUI();

  // Debug: Log when showing logo
  React.useEffect(() => {
    if (title === "Enterprise Inventory ERP (Demo)") {
      console.log('AppBar: Showing logo for title:', title);
    }
  }, [title]);

  const isHomePage = title === "Enterprise Inventory ERP (Demo)";

  return (
    <header className="bg-primary shadow-lg overflow-visible">
      <style>{`
        @media (max-width: 639px) {
          .home-logo-mobile {
            height: 27px !important;
            width: auto !important;
            max-height: none !important;
            max-width: none !important;
          }
        }
      `}</style>
      <div className={`container mx-auto px-4 sm:px-6 ${isHomePage ? 'py-4 sm:py-4 md:py-6' : 'py-2 sm:py-3'}`}>
        {isHomePage ? (
          // Home page layout: Menu | Logo (centered) | Settings
          <div className="flex items-center justify-between">
            {/* Left side - Menu Button */}
            <div className="flex items-center space-x-3 sm:space-x-4 flex-1">
              <MobileMenuButton isOpen={isMobileOpen} onToggle={toggleMobileDrawer} />
              {backButton}
            </div>
            
            {/* Center - Logo */}
            <div className="flex-1 flex justify-center items-center overflow-visible">
              <img 
                src="/erp-appbar.svg" 
                alt="ERP Logo" 
                className="home-logo-mobile sm:h-12 md:h-14"
                style={{ 
                  display: 'block', 
                  visibility: 'visible',
                  opacity: 1,
                  width: 'auto',
                  marginTop: '0px',
                  marginBottom: '0px',
                  objectFit: 'contain'
                }}
              />
            </div>
            
            {/* Right side - Settings Button */}
            <div className="flex-1 flex justify-end">
              {shouldShow("View Settings") && (
                <Link to="/settings">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-primary-foreground hover:bg-white/10"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="hidden sm:inline ml-2">Settings</span>
                  </Button>
                </Link>
              )}
              {actionButton || children}
            </div>
          </div>
        ) : (
          // Other pages layout
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto">
              {/* Mobile Menu Button - Always visible on mobile, positioned first */}
              <MobileMenuButton isOpen={isMobileOpen} onToggle={toggleMobileDrawer} />
              
              {/* Back Button - If provided */}
              {backButton}
              
              {/* Logo - Hidden on mobile, visible on desktop, and hidden on homepage */}
              {showLogo && !isHomePage && (
                <div className="hidden md:block">
                  <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center p-1">
                    <img 
                      src="/erp-logo.svg" 
                      alt="ERP Logo" 
                      className="w-full h-full"
                    />
                  </div>
                </div>
              )}
              
              {/* App Title - Center, responsive sizing */}
              <div className="flex-1 sm:flex-none text-center sm:text-left px-2">
                <>
                  <h1 className="text-xl sm:text-2xl md:text-4xl font-bold text-primary-foreground tracking-wide">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="hidden sm:block text-primary-foreground/80 mt-1 sm:mt-2 text-sm sm:text-lg">
                      {subtitle}
                    </p>
                  )}
                </>
              </div>
            </div>
            
            {/* Right side content or spacer for balance */}
            <div className="w-full sm:w-auto flex justify-end">
              {actionButton || children}
            </div>
          </div>
        )}
      </div>
    </header>
  );
} 