// Suppress HMR and analytics related fetch errors that don't affect app functionality
export function suppressHmrErrors() {
  // Only run in development
  if (import.meta.env.PROD) return;

  // Override console.error to filter out HMR related errors
  const originalConsoleError = console.error;
  console.error = (...args: any[]) => {
    const message = args.join(' ');
    
    // Suppress specific HMR and FullStory related errors
    if (
      message.includes('Failed to fetch') &&
      (message.includes('vite/client') ||
       message.includes('fullstory') ||
       message.includes('ping') ||
       message.includes('waitForSuccessfulPing') ||
       message.includes('HMR'))
    ) {
      console.warn('🔇 Suppressed HMR/Analytics error:', message);
      return;
    }
    
    // Call original console.error for other errors
    originalConsoleError.apply(console, args);
  };

  // Add error event listener to catch and suppress fetch errors
  window.addEventListener('error', (event) => {
    if (event.error?.message?.includes('Failed to fetch') &&
        (event.error?.stack?.includes('vite/client') ||
         event.error?.stack?.includes('fullstory') ||
         event.error?.stack?.includes('ping'))) {
      console.warn('🔇 Suppressed HMR/Analytics error event:', event.error.message);
      event.preventDefault();
      return false;
    }
  });

  console.log('🔇 HMR error suppression enabled');
}
