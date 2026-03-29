'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items?: BreadcrumbItem[];
}

export default function Breadcrumb({ items }: BreadcrumbProps) {
  const pathname = usePathname();
  const [workspaceNames, setWorkspaceNames] = useState<Record<string, string>>({});
  const [orgNames, setOrgNames] = useState<Record<string, string>>({});

  const segments = pathname.split('/').filter(Boolean);

  // Fetch workspace names for any workspace ID segments in the path
  useEffect(() => {
    const wsIndex = segments.indexOf('workspace');
    const wsId = wsIndex !== -1 ? segments[wsIndex + 1] : undefined;
    if (!wsId || wsId === 'create' || workspaceNames[wsId]) return;

    fetch('/api/workspaces')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (!data?.workspaces) return;
        const found = data.workspaces.find((w: { id: string; name: string }) => w.id === wsId);
        if (found) setWorkspaceNames(prev => ({ ...prev, [wsId]: found.name }));
      })
      .catch(() => {});
  }, [pathname]);

  // Fetch organization names for any organization ID segments in the path
  useEffect(() => {
    const orgIndex = segments.indexOf('organization');
    const orgId = orgIndex !== -1 ? segments[orgIndex + 1] : undefined;
    if (!orgId || orgId === 'create' || orgNames[orgId]) return;

    fetch(`/api/organization?id=${encodeURIComponent(orgId)}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.organization?.name) {
          setOrgNames(prev => ({ ...prev, [orgId]: data.organization.name }));
        }
      })
      .catch(() => {});
  }, [pathname]);

  // Generate breadcrumbs from pathname if no items provided
  const defaultItems: BreadcrumbItem[] = segments
    .map((segment, index, array) => {
      const href = '/' + array.slice(0, index + 1).join('/');

      // If this segment is a workspace ID (follows "workspace"), use the name
      // If this segment is an organization ID (follows "organization"), use the name
      const prevSegment = index > 0 ? array[index - 1] : null;
      let label: string;
      if (prevSegment === 'workspace' && workspaceNames[segment]) {
        label = workspaceNames[segment];
      } else if (prevSegment === 'organization' && orgNames[segment]) {
        label = orgNames[segment];
      } else {
        label = segment
          .split('-')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      }
      
      // Last segment is current page (no link); intermediate segments
      // that don't have their own page point appropriately:
      // - "organization" at root → dashboard
      // - "workspace" nested under org → parent org page
      const isLast = index === array.length - 1;
      let resolvedHref: string | undefined;
      if (isLast) {
        resolvedHref = undefined;
      } else if (segment === 'organization') {
        resolvedHref = '/';
      } else if (segment === 'workspace') {
        // Link to parent org page (e.g. /organization/orgId)
        const orgIdx = array.indexOf('organization');
        if (orgIdx !== -1 && orgIdx + 1 < array.length) {
          resolvedHref = '/' + array.slice(0, orgIdx + 2).join('/');
        } else {
          resolvedHref = '/';
        }
      } else {
        resolvedHref = href;
      }

      return { label, href: resolvedHref };
    });

  const breadcrumbs = items || [{ label: 'Dashboard', href: '/' }, ...defaultItems];

  return (
    <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center space-x-2 py-3">
          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
          </svg>
          
          {breadcrumbs.map((item, index) => (
            <div key={index} className="flex items-center space-x-2">
              {index > 0 && (
                <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              )}
              
              {item.href ? (
                <Link
                  href={item.href}
                  className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {item.label}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}