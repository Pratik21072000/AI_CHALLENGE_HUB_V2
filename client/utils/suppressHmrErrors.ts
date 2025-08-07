// Suppress HMR and analytics related fetch errors that don't affect app functionality
export function suppressHmrErrors() {
  // Run in both development and production to handle analytics errors

  // Override console.error to filter out network-related errors
  const originalConsoleError = console.error;
  console.error = (...args: any[]) => {
    const message = args.join(' ');

    // Suppress all fetch-related errors from HMR, FullStory, and other analytics
    if (
      message.includes('Failed to fetch') ||
      message.includes('NetworkError') ||
      (message.includes('fetch') && (
        message.includes('vite/client') ||
        message.includes('fullstory') ||
        message.includes('fs.js') ||
        message.includes('ping') ||
        message.includes('waitForSuccessfulPing') ||
        message.includes('HMR') ||
        message.includes('WebSocket') ||
        message.includes('edge.fullstory.com')
      ))
    ) {
      console.warn('🔇 Suppressed network/analytics error:', message.substring(0, 100) + '...');
      return;
    }

    // Call original console.error for other errors
    originalConsoleError.apply(console, args);
  };

  // Add error event listener to catch and suppress fetch errors
  window.addEventListener('error', (event) => {
    const error = event.error;
    if (error?.message?.includes('Failed to fetch') ||
        error?.message?.includes('NetworkError') ||
        (error?.stack && (
          error.stack.includes('vite/client') ||
          error.stack.includes('fullstory') ||
          error.stack.includes('fs.js') ||
          error.stack.includes('ping') ||
          error.stack.includes('edge.fullstory.com')
        ))) {
      console.warn('🔇 Suppressed network/analytics error event:', error?.message);
      event.preventDefault();
      return false;
    }
  });

  // Suppress unhandled rejections from network errors
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    if (reason?.message?.includes('Failed to fetch') ||
        reason?.message?.includes('NetworkError') ||
        (reason?.stack && (
          reason.stack.includes('fullstory') ||
          reason.stack.includes('fs.js') ||
          reason.stack.includes('vite/client') ||
          reason.stack.includes('edge.fullstory.com')
        ))) {
      console.warn('🔇 Suppressed unhandled network rejection:', reason?.message);
      event.preventDefault();
    }
  });

  console.log('🔇 Enhanced error suppression enabled for network/analytics errors');
}
