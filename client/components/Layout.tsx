import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Trophy,
  Home,
  Upload,
  Search,
  FileText,
  LogOut,
  Mail,
  MailX,
  Settings
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import CreateChallengeDialog from '@/components/CreateChallengeDialog';
import UserPointsDisplay from '@/components/UserPointsDisplay';
import PointsSystemMonitor from '@/components/PointsSystemMonitor';
import MySQLStatusIndicator from '@/components/MySQLStatusIndicator';
import { toast } from '@/hooks/use-toast';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasAccess } = useAuth();

  // Subscription state management
  const [isSubscribed, setIsSubscribed] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  // Load subscription status from localStorage on mount
  useEffect(() => {
    if (user?.username) {
      const subscriptions = JSON.parse(localStorage.getItem('challengeHub_subscriptions') || '{}');
      setIsSubscribed(subscriptions[user.username] || false);
    }
  }, [user?.username]);

  // Listen for email notification events
  useEffect(() => {
    const handleEmailsSent = (event: CustomEvent) => {
      const { count, total, challengeTitle } = event.detail;
      if (user?.role === 'Management' || user?.role === 'Admin' || user?.role === 'Employee') {
        toast({
          title: "Email Notifications Sent!",
          description: `Notified ${count}/${total} subscribed users about "${challengeTitle}"`,
          duration: 5000,
        });
      }
    };

    window.addEventListener('challengeHub:emailsSent', handleEmailsSent as EventListener);
    return () => window.removeEventListener('challengeHub:emailsSent', handleEmailsSent as EventListener);
  }, [user?.role]);

  // Save subscription status to localStorage
  const updateSubscriptionStatus = (subscribed: boolean) => {
    if (user?.username) {
      const subscriptions = JSON.parse(localStorage.getItem('challengeHub_subscriptions') || '{}');
      subscriptions[user.username] = subscribed;
      localStorage.setItem('challengeHub_subscriptions', JSON.stringify(subscriptions));
      setIsSubscribed(subscribed);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSubscribe = () => {
    updateSubscriptionStatus(true);
    toast({
      title: "Subscribed Successfully!",
      description: "You will now receive email notifications when new challenges are created.",
      duration: 3000,
    });
  };

  const handleUnsubscribe = () => {
    updateSubscriptionStatus(false);
    toast({
      title: "Unsubscribed",
      description: "You will no longer receive email notifications for new challenges.",
      duration: 3000,
    });
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Brand */}
            <div className="flex items-center space-x-4">
              <Link to="/" className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg">
                  <Trophy className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <span className="text-label-primary font-subheading text-primary">
                    InnovatePlatform
                  </span>
                  <div className="text-small-primary text-gray-500">Challenge Hub</div>
                </div>
              </Link>
            </div>



            {/* Navigation and User */}
            <div className="flex items-center space-x-4">
              
              <Avatar className="w-8 h-8">
                <AvatarImage src="/placeholder.svg" />
                <AvatarFallback>{user?.displayName.split(' ').map(n => n[0]).join('') || 'U'}</AvatarFallback>
              </Avatar>

              <div className="hidden sm:block">
                <div className="text-small-primary font-label text-gray-900">{user?.displayName}</div>
                <div className="text-small-primary text-gray-500">{user?.department} | {user?.role}</div>
              </div>

              <UserPointsDisplay userId={user?.username || 'user-1'} userName={user?.username || 'User'} />

              {/* Subscribe/Unsubscribe Buttons - For all users */}
              {user && (
                <>
                  {!isSubscribed ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSubscribe}
                      title="Subscribe to new challenge notifications"
                      className="text-green-600 border-green-200 hover:text-green-700 hover:bg-green-50 hover:border-green-300 flex items-center gap-2"
                    >
                      <Mail className="w-4 h-4" />
                      <span className="hidden md:inline">Subscribe</span>
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleUnsubscribe}
                      title="You're subscribed to new challenge notifications - Click to unsubscribe"
                      className="text-green-700 border-green-300 bg-green-50 hover:text-orange-600 hover:bg-orange-50 hover:border-orange-300 flex items-center gap-2"
                    >
                      <Mail className="w-4 h-4 fill-current" />
                      <span className="hidden md:inline">Unsubscribe</span>
                    </Button>
                  )}
                </>
              )}

              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                title="Logout"
                className="text-gray-600 hover:text-red-600"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div className="flex space-x-8">
              <Link
                to="/"
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                  isActive('/')
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Home className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>

              <Link
                to="/my-submissions"
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                  isActive('/my-submissions')
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>My Submissions</span>
              </Link>

              {/* Review Challenges - Only visible to Management */}
              {hasAccess('Management') && (
                <Link
                  to="/review-challenges"
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    isActive('/review-challenges')
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Review Challenges</span>
                </Link>
              )}

              <Link
                to="/leaderboard"
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                  isActive('/leaderboard')
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span>Leaderboard</span>
              </Link>

              {/* Scoring Config - Only visible to Management */}
              {hasAccess('Management') && (
                <Link
                  to="/scoring-config"
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    isActive('/scoring-config')
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>Scoring Config</span>
                </Link>
              )}
            </div>

            {/* Create Challenge Button on Right - Visible to both Employees and Management */}
            {(hasAccess('Employee') || hasAccess('Management')) && (
              <div className="py-4">
                <CreateChallengeDialog />
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* MySQL Status Indicator - Hidden per user request */}
      {/* <MySQLStatusIndicator /> */}
    </div>
  );
}
