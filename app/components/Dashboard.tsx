import Image from "next/image";
import Link from "next/link";
import { readOrganizationsForUser } from "@/global_actions/database/workspaceCRUD";
import OrganizationCard from "./OrganizationCard";
import Header from "@/components/header/Header";
import Breadcrumb from "@/components/header/components/Breadcrumb";
import BillingWarningBanner from "@/components/header/components/BillingWarningBanner";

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
  let organizations = null;
  let error = null;

  try {
    const result = await readOrganizationsForUser();
    organizations = result.result;
    error = result.error;
  } catch (e) {
    console.error('Error fetching organizations:', e);
    error = 'Database connection error. Please check your database configuration.';
  }

  const totalWorkspaces = organizations?.reduce((t, o) => t + o.workspaceCount, 0) ?? 0;
  const totalAttention = organizations?.reduce((t, o) => t + o.accountsNeedingAttention, 0) ?? 0;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header user={user} variant="dashboard" currentPage="dashboard" />

      <Breadcrumb items={[{ label: 'Dashboard' }]} />
      <BillingWarningBanner />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Welcome Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Welcome back, {user.first_name || user.email}!
              </h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                Manage your organizations, workspaces, and connected accounts.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        {organizations && organizations.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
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
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">{organizations.length}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{organizations.length === 1 ? 'Organization' : 'Organizations'}</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="shrink-0">
                  <div className="w-8 h-8 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">{totalWorkspaces}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{totalWorkspaces === 1 ? 'Workspace' : 'Workspaces'}</p>
                </div>
              </div>
            </div>

            {totalAttention > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-amber-200 dark:border-amber-800 p-6">
                <div className="flex items-center">
                  <div className="shrink-0">
                    <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/20 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-amber-600 dark:text-amber-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-2xl font-semibold text-amber-600 dark:text-amber-400">{totalAttention}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Need Attention</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Organizations Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 gap-3 sm:gap-0">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white">
              Your Organizations
            </h2>
            <Link href="/organization/create" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors w-full sm:w-auto inline-block text-center">
              Create Organization
            </Link>
          </div>

          {error ? (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <p className="text-sm sm:text-base text-red-800 dark:text-red-400">Error loading organizations: {error}</p>
            </div>
          ) : organizations && organizations.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {organizations.map((org) => (
                <OrganizationCard key={org.id} org={org} />
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 sm:p-8 text-center">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <Image
                  aria-hidden
                  src="/window.svg"
                  alt="No organizations icon"
                  width={24}
                  height={24}
                  className="dark:invert opacity-50 sm:w-8 sm:h-8"
                />
              </div>
              <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">
                No organizations yet
              </h3>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-4">
                Get started by creating your first organization to manage workspaces and team members.
              </p>
              <Link href="/organization/create" className="bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6 py-2 rounded-lg text-sm sm:text-base font-medium transition-colors w-full sm:w-auto inline-block text-center">
                Create Your First Organization
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}