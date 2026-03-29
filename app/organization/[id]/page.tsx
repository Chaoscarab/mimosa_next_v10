import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readWorkspacesForOrganization } from "@/global_actions/database/workspaceCRUD";
import EnhancedWorkspaceCard from "@/app/components/EnhancedWorkspaceCard";
import { prisma } from "@/prisma";
import { auth } from "@/lib/auth-server";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function OrganizationWorkspacesPage({ params }: PageProps) {
  const { id: organizationId } = await params;

  const session = await auth();
  if (!session?.user?.id) notFound();

  // Get organization name and user role
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: session.user.id },
    },
    include: { organization: { select: { name: true } } },
  });

  if (!membership) notFound();

  const orgName = membership.organization.name;
  const isOwnerOrAdmin = membership.role === 'owner' || membership.role === 'admin';

  let workspaces = null;
  let error = null;

  try {
    const result = await readWorkspacesForOrganization(organizationId);
    workspaces = result.result;
    error = result.error;
  } catch (e) {
    console.error('Error fetching workspaces:', e);
    error = 'Database connection error.';
  }

  const totalAccounts = workspaces?.reduce((t, w) => t + w.mediaAccounts.length, 0) ?? 0;
  const needAttention = workspaces?.reduce((t, w) => t + w.mediaAccounts.filter(a => a.status !== 'connected').length, 0) ?? 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {orgName}
            </h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
              Manage workspaces and connected accounts for this organization.
            </p>
          </div>
          {isOwnerOrAdmin && (
            <Link
              href={`/organization/${organizationId}/settings`}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Settings
            </Link>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      {workspaces && workspaces.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center">
              <div className="shrink-0">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{workspaces.length}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{workspaces.length === 1 ? 'Workspace' : 'Workspaces'}</p>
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
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{totalAccounts}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Connected Accounts</p>
              </div>
            </div>
          </div>

          {needAttention > 0 && (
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
                  <p className="text-2xl font-semibold text-amber-600 dark:text-amber-400">{needAttention}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Need Attention</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Workspaces Section */}
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 gap-3 sm:gap-0">
          <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white">
            Workspaces
          </h2>
          {isOwnerOrAdmin && (
            <Link
              href={`/workspace/create?organizationId=${organizationId}`}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors w-full sm:w-auto inline-block text-center"
            >
              Create Workspace
            </Link>
          )}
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
              Create your first workspace to start connecting accounts.
            </p>
            {isOwnerOrAdmin && (
              <Link
                href={`/workspace/create?organizationId=${organizationId}`}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6 py-2 rounded-lg text-sm sm:text-base font-medium transition-colors w-full sm:w-auto inline-block text-center"
              >
                Create Your First Workspace
              </Link>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
