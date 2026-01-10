import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

/**
 * Component to handle hardware back button on mobile devices
 * Prevents app from closing and navigates back in app history instead
 */
const BackButtonHandler = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const listenerRef = useRef<any>(null);
  const historyStackRef = useRef<string[]>([location.pathname]);

  // Track navigation history
  useEffect(() => {
    if (historyStackRef.current[historyStackRef.current.length - 1] !== location.pathname) {
      historyStackRef.current.push(location.pathname);
      // Keep only last 20 entries
      if (historyStackRef.current.length > 20) {
        historyStackRef.current.shift();
      }
    }
  }, [location.pathname]);

  useEffect(() => {
    // Check if running in Capacitor (mobile app)
    const isCapacitor = (window as any).Capacitor !== undefined;

    if (isCapacitor) {
      // Try to use Capacitor App plugin
      const setupBackButton = async () => {
        try {
          // Try to import @capacitor/app
          const capacitorApp = await import('@capacitor/app').catch(() => null);
          
          if (capacitorApp && capacitorApp.App) {
            const { App } = capacitorApp;
            
            // Remove existing listener if any
            if (listenerRef.current) {
              listenerRef.current.remove();
            }

            // Add back button listener
            listenerRef.current = await App.addListener('backButton', () => {
              // Check if we have navigation history
              if (historyStackRef.current.length > 1) {
                // Remove current path from stack
                historyStackRef.current.pop();
                // Navigate back
                navigate(-1);
              } else if (location.pathname !== '/') {
                // If no history but not on home, go to home
                navigate('/', { replace: true });
              } else {
                // Already on home with no history - exit app
                App.exitApp();
              }
            });

            console.log('Capacitor back button listener registered');
          } else {
            // Fallback: Use Android back button via window events
            console.log('Capacitor App plugin not available, using fallback');
            setupFallbackBackButton();
          }
        } catch (error) {
          console.error('Error setting up back button handler:', error);
          setupFallbackBackButton();
        }
      };

      const setupFallbackBackButton = () => {
        // Fallback for when Capacitor App plugin is not available
        // This uses the browser's history API
        const handleBackButton = () => {
          if (historyStackRef.current.length > 1) {
            historyStackRef.current.pop();
            navigate(-1);
          } else if (location.pathname !== '/') {
            navigate('/', { replace: true });
          }
        };

        // Listen for popstate (browser back button)
        window.addEventListener('popstate', handleBackButton);

        return () => {
          window.removeEventListener('popstate', handleBackButton);
        };
      };

      setupBackButton();

      // Cleanup
      return () => {
        if (listenerRef.current) {
          listenerRef.current.remove().catch(() => {});
          listenerRef.current = null;
        }
      };
    } else {
      // For web browsers, React Router handles this automatically
      console.log('Not running in Capacitor, using browser navigation');
    }
  }, [navigate, location.pathname]);

  return null; // This component doesn't render anything
};

export default BackButtonHandler;
