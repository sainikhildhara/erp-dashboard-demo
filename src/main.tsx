import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { mockApiFetch } from './shared/services/mockApiService'

// Override global fetch to use mock service for all API calls
const originalFetch = window.fetch;
window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  
  // Only intercept API calls to the configured base URL or any /api/ calls
  if (url.includes('/api/') || url.includes('/Token')) {
    return mockApiFetch(url, init);
  }
  
  // For non-API calls, use original fetch
  return originalFetch(input, init);
};

createRoot(document.getElementById("root")!).render(<App />);
