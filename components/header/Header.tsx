import Image from "next/image";
import Link from "next/link";
import LogoutButton from "./components/LogoutButton";
import ThemeToggle from "./components/ThemeToggle";
import { WorkspaceSummary } from '@/global_actions/database/workspaceCRUD';

interface User {
  id?: string;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface HeaderProps {
  user?: User | null;
  variant?: 'landing' | 'dashboard' | 'app';
  showNavigation?: boolean;
  currentPage?: string;
  workspaces?: WorkspaceSummary[];
}

export default function Header({ 
  user, 
  variant = 'landing',
  showNavigation = true,
  currentPage = '',
  workspaces = []
}: HeaderProps) {
  
  const isAuthenticated = !!user;
  
  if (variant === 'landing') {
    return (
      <header className="sticky top-0 z-50 w-full px-4 py-4 sm:py-6 sm:px-6 lg:px-8 bg-linear-to-br from-slate-50/95 to-blue-50/95 dark:from-slate-900/95 dark:to-blue-900/95 backdrop-blur-md border-b border-slate-200/20 dark:border-slate-700/20">
        <nav className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2">
            <Link href="/" className="flex items-center space-x-2">
              <span className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">mimosa</span>
              <Image
                src="/mimosa.svg"
                alt="Mimosa Logo"
                width={32}
                height={32}
                priority
              />
              <span className="text-xl sm:text-2xl font-medium text-gray-700 dark:text-gray-300">messenger</span>
            </Link>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4">
            <ThemeToggle />
            <Link
              href="/auth/signin"
              className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors px-2 py-2 text-xs sm:text-sm font-medium sm:px-3"
            >
              Sign In
            </Link>
            <Link
              href="/auth/signup"
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors sm:px-4"
            >
              Get Started
            </Link>
          </div>
        </nav>
      </header>
    );
  }

  // Dashboard/App variant for authenticated users
  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md shadow-sm border-b border-gray-200 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-3 sm:py-4">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Link href="/" className="flex items-center space-x-2">
              <span className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">mimosa</span>
              <Image
                src="/mimosa.svg"
                alt="Mimosa Logo"
                width={28}
                height={28}
                priority
              />
              <span className="text-lg sm:text-xl font-medium text-gray-700 dark:text-gray-300">messenger</span>
            </Link>
            {showNavigation && (
              <nav className="hidden lg:flex space-x-6 xl:space-x-8">
                <Link 
                  href="/" 
                  className={`text-sm ${currentPage === 'dashboard' ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                >
                  Dashboard
                </Link>
              </nav>
            )}
          </div>
          
          {isAuthenticated ? (
            <div className="flex items-center space-x-2 sm:space-x-4">
              <ThemeToggle />
              <div className="hidden sm:block text-xs sm:text-sm text-gray-700 dark:text-gray-300 truncate max-w-32 sm:max-w-none">
                Welcome, {user.first_name || user.email}
              </div>
              <div className="flex items-center space-x-1 sm:space-x-2">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt="Profile"
                    width={28}
                    height={28}
                    className="rounded-full sm:w-8 sm:h-8"
                  />
                ) : (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs sm:text-sm font-medium">
                    {user.first_name?.[0] || user.email?.[0] || 'U'}
                  </div>
                )}
                <LogoutButton />
              </div>
            </div>
          ) : (
            <div className="flex items-center space-x-2 sm:space-x-4">
              <ThemeToggle />
              <Link
                href="/auth/signin"
                className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors px-2 py-2 text-xs sm:text-sm font-medium sm:px-3"
              >
                Sign In
              </Link>
              <Link
                href="/auth/signup"
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors sm:px-4"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
        
        {/* Mobile Navigation */}
        {showNavigation && isAuthenticated && (
          <nav className="lg:hidden border-t border-gray-200 dark:border-gray-700 py-2">
            <div className="flex space-x-6 overflow-x-auto">
              <Link 
                href="/" 
                className={`text-sm whitespace-nowrap ${currentPage === 'dashboard' ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
              >
                Dashboard
              </Link>
              <Link 
                href="/workspaces" 
                className={`text-sm whitespace-nowrap ${currentPage === 'workspaces' ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
              >
                Workspaces
              </Link>
              <Link 
                href="/media-accounts/scheduled-posts" 
                className={`text-sm whitespace-nowrap ${currentPage === 'scheduled-posts' ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
              >
                Posts
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}