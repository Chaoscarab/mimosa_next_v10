import Link from 'next/link';
import type { OrganizationSummary } from '@/global_actions/database/workspaceCRUD';

const billingBadge: Record<string, { label: string; classes: string }> = {
  active: { label: 'Active', classes: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  past_due: { label: 'Past Due', classes: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  grace_period: { label: 'Grace Period', classes: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  canceled: { label: 'Canceled', classes: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  none: { label: 'No Subscription', classes: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400' },
};

const roleBadge: Record<string, { label: string; classes: string }> = {
  owner: { label: 'Owner', classes: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  admin: { label: 'Admin', classes: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  member: { label: 'Member', classes: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400' },
};

export default function OrganizationCard({ org }: { org: OrganizationSummary }) {
  const billing = billingBadge[org.billingStatus] ?? billingBadge.none;
  const role = roleBadge[org.role] ?? roleBadge.member;
  const hasAttention = org.accountsNeedingAttention > 0;

  return (
    <Link
      href={`/organization/${org.id}`}
      className="block bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-200"
    >
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-6m-2-5.5v3m0 0h-6m6 0V9" />
              </svg>
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                {org.name}
              </h3>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${role.classes}`}>
                  {role.label}
                </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${billing.classes}`}>
                  {billing.label}
                </span>
              </div>
            </div>
          </div>

          {/* Attention indicator */}
          {hasAttention && (
            <div className="relative shrink-0 ml-2" title={`${org.accountsNeedingAttention} account${org.accountsNeedingAttention !== 1 ? 's' : ''} need attention`}>
              <svg className="w-6 h-6 text-amber-500 dark:text-amber-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
              </svg>
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {org.accountsNeedingAttention > 9 ? '9+' : org.accountsNeedingAttention}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="p-6">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{org.workspaceCount}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {org.workspaceCount === 1 ? 'Workspace' : 'Workspaces'}
            </p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{org.totalAccounts}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {org.totalAccounts === 1 ? 'Account' : 'Accounts'}
            </p>
          </div>
          <div>
            <p className={`text-2xl font-bold ${hasAttention ? 'text-amber-600 dark:text-amber-400' : 'text-green-600 dark:text-green-400'}`}>
              {org.accountsNeedingAttention}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Need Attention</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
