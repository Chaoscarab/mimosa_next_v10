'use client';

import { useState } from 'react';

interface WorkspaceConnectAccountButtonProps {
  provider?: string;
  className?: string;
  onConnect?: () => void;
  compact?: boolean;
  workspace: {name: string, id: string};
  disabled?: boolean;
  disabledReason?: string;
}

const providerConfig = {
  LINKEDIN: { name: 'LinkedIn', color: 'bg-blue-600 hover:bg-blue-700' },
  TWITTER: { name: 'Twitter', color: 'bg-sky-500 hover:bg-sky-600' },
  FACEBOOK: { name: 'Facebook', color: 'bg-blue-600 hover:bg-blue-700' },
  INSTAGRAM: { name: 'Instagram', color: 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600' }
};

export default function WorkspaceConnectAccountButton({ 
  provider, 
  className = "",
  onConnect,
  compact = false,
  workspace,
  disabled = false,
  disabledReason,
}: WorkspaceConnectAccountButtonProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const selectedWorkspace = workspace

  const handleConnect = async () => {
    if (isConnecting || !selectedWorkspace || disabled) {
      if (disabled && disabledReason) {
        alert(disabledReason);
      }
      console.log('❌ Cannot connect:', { isConnecting, hasWorkspace: !!selectedWorkspace, disabled });
      return;
    }
    
    console.log('🔘 Connect button clicked on iOS/mobile');
    setIsConnecting(true);
    
    try {
      console.log('📡 Making auth request with:', {
        provider: provider || 'LINKEDIN',
        workspaceId: selectedWorkspace.id,
        workspaceName: selectedWorkspace.name
      });

      const response = await fetch('/api/unipile/hosted-auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'create',
          providers: [provider || 'LINKEDIN'],
          workspaceId: selectedWorkspace.id
        }),
      });

      console.log('📥 Auth response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Hosted Auth API response:', data);
        
        if (data.success && data.authUrl) {
          console.log('🌐 Redirecting to:', data.authUrl);
          
          // Trigger onConnect callback before redirect
          if (onConnect) {
            onConnect();
          }
          
          // For iOS/mobile - use direct navigation
          // Detect iOS specifically
          const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
          
          if (isIOS) {
            // iOS: use window.location for best compatibility
            console.log('📱 iOS detected - using window.location.href');
            window.location.href = data.authUrl;
          } else {
            // Other mobile or desktop
            console.log('🖥️ Non-iOS - using window.top');
            window.top!.location.href = data.authUrl;
          }
        } else {
          console.error('❌ No authUrl in response:', data);
          throw new Error('No auth URL received from server');
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || `Authentication failed: ${response.status}`;
        console.error('❌ Auth API error:', errorMessage);
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('💥 Error connecting account:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert(`Failed to connect account: ${errorMessage}. Please try again.`);
    } finally {
      setIsConnecting(false);
    }
  };

  if (!selectedWorkspace) {
    return (
      <div className={`text-center py-4 ${className}`}>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
          Select a workspace to connect accounts
        </p>
        <button
          disabled
          className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 rounded-lg cursor-not-allowed"
        >
          Connect Account
        </button>
      </div>
    );
  }

  const providerInfo = provider ? providerConfig[provider as keyof typeof providerConfig] : null;
  const buttonText = compact 
    ? 'Add Account'
    : provider 
      ? `Connect ${providerInfo?.name || provider}` 
      : 'Connect Account';
  const buttonColor = providerInfo?.color || 'bg-blue-600 hover:bg-blue-700';

  // Compact mode for header button
  if (compact) {
    return (
      <button
        onClick={handleConnect}
        onTouchStart={(e) => {
          console.log('👆 Touch start detected');
        }}
        onTouchEnd={(e) => {
          console.log('👆 Touch end detected');
          e.preventDefault();
          if (!isConnecting) {
            handleConnect();
          }
        }}
        disabled={isConnecting}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation active:scale-95"
        style={{ 
          WebkitTapHighlightColor: 'rgba(0,0,0,0.1)',
          WebkitUserSelect: 'none',
          userSelect: 'none',
          WebkitTouchCallout: 'none'
        }}
      >
        {isConnecting ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            <span>Connecting...</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>{buttonText}</span>
          </>
        )}
      </button>
    );
  }

  // Full mode for provider-specific buttons
  return (
    <div className={className}>
      <div className="text-center mb-4">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Adding to workspace: <strong className="text-gray-900 dark:text-white">{selectedWorkspace.name}</strong>
        </p>
      </div>
      
      <button
        onClick={handleConnect}
        onTouchStart={(e) => {
          // Add visual feedback for touch on iOS
          console.log('👆 Touch start detected');
        }}
        onTouchEnd={(e) => {
          // iOS sometimes needs explicit touch handling
          console.log('👆 Touch end detected');
          e.preventDefault();
          if (!isConnecting) {
            handleConnect();
          }
        }}
        disabled={isConnecting}
        className={`w-full px-4 py-3 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation active:scale-95 ${buttonColor}`}
        style={{ 
          WebkitTapHighlightColor: 'rgba(0,0,0,0.1)',
          WebkitUserSelect: 'none',
          userSelect: 'none',
          WebkitTouchCallout: 'none'
        }}
      >
        <div className="flex items-center justify-center space-x-2">
          {isConnecting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              <span>{buttonText}</span>
            </>
          )}
        </div>
      </button>
    </div>
  );
}