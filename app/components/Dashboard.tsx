import Image from "next/image";
import Link from "next/link";
import { readWorkspaceForUser } from "@/global_actions/database/workspaceCRUD";
import EnhancedWorkspaceCard from "./EnhancedWorkspaceCard";
import Header from "@/components/header/Header";
import Breadcrumb from "@/components/header/components/Breadcrumb";

interface DashboardProps {
  user: {
    id?: string;
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export default async function Dashboard({ user }: DashboardProps) {
  // Fetch user's workspaces with error handling
  let workspaces = null;
  let error = null;
  
  try {
    const result = await readWorkspaceForUser();
    workspaces = result.result;
    error = result.error;
  } catch (e) {
    console.error('Error fetching workspaces:', e);
    error = 'Database connection error. Please check your database configuration.';
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header 
        user={user} 
        variant="dashboard" 
        currentPage="dashboard" 
        workspaces={workspaces || []}
      />

      {/* Breadcrumb Navigation */}
      <Breadcrumb items={[{ label: 'Dashboard' }]} />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Welcome Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Welcome back, {user.first_name || user.email}!
              </h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                Manage your workspaces, accounts, and scheduled content from your dashboard.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        {workspaces && workspaces.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="shrink-0">
                  <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-6m-2-5.5v3m0 0h-6m6 0V9" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">{workspaces.length}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Workspaces</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="shrink-0">
                  <div className="w-8 h-8 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {workspaces.reduce((total, workspace) => total + workspace.mediaAccounts.length, 0)}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Connected Accounts</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="shrink-0">
                  <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">12</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Scheduled Posts</p>
                </div>
              </div>
            </div>
          </div>
        )}



        {/* Workspaces Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 gap-3 sm:gap-0">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white">
              Your Workspaces
            </h2>
            <Link href="/workspace/create" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors w-full sm:w-auto inline-block text-center">
              Create Workspace
            </Link>
          </div>

          {error ? (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <p className="text-sm sm:text-base text-red-800 dark:text-red-400">Error loading workspaces: {error}</p>
            </div>
          ) : workspaces && workspaces.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {workspaces.map((workspace) => (
                <EnhancedWorkspaceCard key={workspace.id} workspace={workspace} />
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 sm:p-8 text-center">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <Image
                  aria-hidden
                  src="/window.svg"
                  alt="No workspaces icon"
                  width={24}
                  height={24}
                  className="dark:invert opacity-50 sm:w-8 sm:h-8"
                />
              </div>
              <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">
                No workspaces yet
              </h3>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-4">
                Get started by creating your first workspace to organize your projects and media accounts.
              </p>
              <Link href="/workspace/create" className="bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6 py-2 rounded-lg text-sm sm:text-base font-medium transition-colors w-full sm:w-auto inline-block text-center">
                Create Your First Workspace
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}