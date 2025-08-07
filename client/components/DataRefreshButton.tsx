import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCcw } from 'lucide-react';
import { forceDataRefresh } from '@/utils/forceDataRefresh';
import { useToast } from '@/hooks/use-toast';

interface DataRefreshButtonProps {
  className?: string;
  size?: 'sm' | 'default' | 'lg';
  variant?: 'default' | 'ghost' | 'outline';
}

export default function DataRefreshButton({ 
  className = '',
  size = 'sm',
  variant = 'ghost'
}: DataRefreshButtonProps) {
  const { toast } = useToast();
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      forceDataRefresh();
      
      // Small delay to let the refresh take effect
      await new Promise(resolve => setTimeout(resolve, 500));
      
      toast({
        title: "Data Refreshed",
        description: "All data has been refreshed successfully.",
      });
    } catch (error) {
      console.error('Error refreshing data:', error);
      toast({
        title: "Refresh Failed", 
        description: "Unable to refresh data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <Button
      size={size}
      variant={variant}
      onClick={handleRefresh}
      disabled={isRefreshing}
      className={`${className} ${isRefreshing ? 'opacity-50' : ''}`}
      title="Refresh all data"
    >
      <RefreshCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
      {size !== 'sm' && <span className="ml-2">Refresh</span>}
    </Button>
  );
}
