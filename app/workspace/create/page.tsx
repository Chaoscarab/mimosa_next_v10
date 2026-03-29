'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { createWorkspace, addUserToWorkspace } from '@/global_actions/database/workspaceCRUD';
import Header from '@/components/header/Header';

interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}



export default function CreateWorkspacePage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [workspaceName, setWorkspaceName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'loading') return; // Still loading
    if (!session) {
      router.push('/auth/signin');
      return;
    }
  }, [session, status, router]);

  // Fetch organization ID
  useEffect(() => {
    const fetchOrg = async () => {
      try {
        const res = await fetch('/api/organization');
        if (res.ok) {
          const data = await res.json();
          setOrganizationId(data.organization?.id || null);
        }
      } catch {
        // silently fail
      }
    };
    fetchOrg();
  }, []);

  // Fetch users from API
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setUsersLoading(true);
        const response = await fetch('/api/users');
        if (response.ok) {
          const data = await response.json();
          setUsers(data.users || []);
        }
      } catch (error) {
        console.error('Failed to fetch users:', error);
      } finally {
        setUsersLoading(false);
      }
    };

    fetchUsers();
  }, []);



  const handleUserToggle = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationId) {
      setError('No organization found. Please set up your organization first.');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      // Create workspace
      const workspaceResult = await createWorkspace(workspaceName, organizationId);
      
      if (workspaceResult.error || !workspaceResult.result) {
        throw new Error(workspaceResult.error || 'Failed to create workspace');
      }

      const createdWorkspaceId = workspaceResult.result.id;
      setWorkspaceId(createdWorkspaceId);
      
      // Add selected users to workspace
      for (const userId of selectedUsers) {
        await addUserToWorkspace(createdWorkspaceId, userId);
      }



      setSuccess(true);
      // Don't redirect immediately - let user connect accounts first
      // They can navigate manually or we'll add a "Continue" button

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create workspace');
    } finally {
      setLoading(false);
    }
  };

  if (success && !workspaceId) {
    return (
      <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Workspace Created!</h2>
          <p className="text-gray-600">Your workspace has been successfully created.</p>
        </div>
      </div>
    );
  }

  // Show loading while checking authentication
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (!session) {
    return null;
  }

  const user = {
    id: (session.user as any)?.id,
    first_name: session.user?.name?.split(' ')[0] || null,
    last_name: session.user?.name?.split(' ')[1] || null,
    email: session.user?.email,
    image: session.user?.image,
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header user={user} variant="dashboard" currentPage="create-workspace" />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Create New Workspace</h1>
          <p className="text-gray-600 dark:text-gray-300">Set up your workspace, add team members, and connect your accounts</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-8">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-400 px-4 py-3 rounded-md">
              {error}
            </div>
          )}

          {/* Workspace Name Section */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Workspace Details</h2>
            <div>
              <label htmlFor="workspace-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Workspace Name *
              </label>
              <input
                type="text"
                id="workspace-name"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter workspace name"
                required
                maxLength={50}
              />
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Choose a descriptive name for your workspace (1-50 characters)</p>
            </div>
          </div>

          {/* Users Section */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Add Team Members</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {usersLoading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-gray-600">Loading users...</span>
                </div>
              ) : users.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-4">No users available to add</p>
              ) : (
                users.map((user) => (
                  <label key={user.id} className="flex items-center p-3 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user.id)}
                      onChange={() => handleUserToggle(user.id)}
                      className="w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-500 rounded focus:ring-blue-500"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {user.first_name} {user.last_name}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
                    </div>
                  </label>
                ))
              )}
            </div>
            {selectedUsers.length > 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {selectedUsers.length} team member{selectedUsers.length !== 1 ? 's' : ''} selected
              </p>
            )}
          </div>

          {/* Success Message after workspace creation */}
          {workspaceId && success && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-600 dark:text-green-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <p className="text-sm text-green-800 dark:text-green-200">
                  Workspace created successfully! You can now manage it from the dashboard or connect social media accounts.
                </p>
              </div>
            </div>
          )}

          {/* Submit Section */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-200 dark:border-gray-600">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Cancel
            </button>
            
            {workspaceId ? (
              <button
                type="button"
                onClick={() => {
                  // Force a hard refresh of the dashboard to show new workspace
                  window.location.href = '/';
                }}
                className="px-6 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                Continue to Dashboard
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading || !workspaceName.trim() || !organizationId}
                className="px-6 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating...
                  </span>
                ) : (
                  'Create Workspace'
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}