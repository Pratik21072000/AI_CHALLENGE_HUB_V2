// Suppress HMR and analytics related errors
export function suppressHmrErrors() {
  if (typeof window === 'undefined') return;
  
  // Suppress common HMR reload errors
  const originalConsoleError = console.error;
  console.error = (...args) => {
    const message = args.join(' ').toLowerCase();
    
    // Suppress common development/analytics errors
    if (message.includes('loading chunk') ||
        message.includes('network error') ||
        message.includes('fetch') ||
        message.includes('fullstory') ||
        message.includes('analytics')) {
      return; // Don't log these errors
    }
    
    // Log all other errors normally
    originalConsoleError.apply(console, args);
  };
  
  // Suppress unhandled promise rejections for network/analytics
  window.addEventListener('unhandledrejection', (event) => {
    const message = event.reason?.message?.toLowerCase() || '';
    if (message.includes('loading chunk') ||
        message.includes('network error') ||
        message.includes('fetch')) {
      event.preventDefault();
    }
  });
  
  console.log('🛡️ HMR error suppression activated');
}
