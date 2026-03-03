
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useSocket } from '@/lib/socket/SocketProvider';

type idObject = {
    id: string,
    label: string
}

interface LinkedinSearchParameter {
  object: "LinkedinSearchParameter";
  title: string;
  id: string;
}

const IdResultSelector = (props: {
  keyword: string;
  parameterType: string;
  type: 'include' | 'exclude';
  updateState: (selectedIds: idObject[], type: "include" | "exclude") => void;
  mediaAccountId: string;
  workspaceId: string;
  userId: string;
}) => {
        const {keyword, type, parameterType, updateState, mediaAccountId, workspaceId, userId} = props
        const socket = useSocket();
        const [searchParameters, setSearchParameters] = useState<LinkedinSearchParameter[]>([])
        const [selected, setSelected] = useState<Set<string>>(new Set())
        const [searchUuid, setSearchUuid] = useState<string>('')
        const [status, setStatus] = useState<'idle' | 'connecting' | 'searching' | 'results' | 'error'>('idle')
        const [error, setError] = useState<string | null>(null)


        const toggleSelect = (id: string) => {
          setSelected(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
              newSet.delete(id);
            } else {
              newSet.add(id);
            }
            return newSet;
          });
        }

        const removeFromSelected = (id: string) => {
          setSelected(prev => {
            const newSet = new Set(prev);
            newSet.delete(id);
            return newSet;
          });
        }
  
        // Start search when component mounts or keyword changes
        useEffect(() => {
          if (!keyword || !socket) return;
          // socket is from shared SocketProvider

          // KNOWN ISSUE: Backend worker may truncate keywords
          // Example: "houston, texas" becomes "hous" (4 chars)
          // See backend logs for task processing between received and executed tasks
          // Backend creates new task IDs with truncated keywords

          // Check if socket is connected
          if (!socket.connected) {
            console.error('Socket not connected for search', { 
              mediaAccountId, 
              parameterType, 
              keyword,
              socketId: socket.id 
            });
            setStatus('error');
            setError('Socket not connected. Please wait for connection or refresh the page.');
            return;
          }

          const uuid = uuidv4();
          setSearchUuid(uuid);
          setStatus('connecting');
          setError(null);

          console.log('🔎 Starting LinkedIn ID search via WebSocket', {
            parameterType,
            keyword,
            keywordLength: keyword.length,
            uuid,
            socketId: socket.id,
            connected: socket.connected,
            mediaAccountId
          });

          // Validate keyword
          if (!keyword || keyword.trim().length < 2) {
            setStatus('error');
            setError('Search keyword must be at least 2 characters');
            return;
          }

          // Emit via v10 action:submit envelope
          socket.emit('action:submit', {
            mediaAccountId,
            type: 'search_linkedin_id',
            data: {
              uuid,
              workspaceId,
              userId,
              parameterType,
              keyword: keyword.trim(),
              limit: 20,
            },
          });

          console.log('✅ Search request emitted', { uuid, keyword: keyword.trim() });
        }, [keyword, socket, mediaAccountId, workspaceId, userId, parameterType]);

        // Listen for worker:event responses — v10 contract
        useEffect(() => {
          if (!socket) return;

          const handleWorkerEvent = (payload: { id: string; type: string; data: unknown }) => {
            // Only process events targeted at this account with the expected response type
            if (payload.id !== mediaAccountId) return;
            if (payload.type !== 'search_linkedin_id_response') return;

            const data = payload.data as any;

            try {
              // Only process responses for our search UUID
              if (data.uuid !== searchUuid) return;

              if (data.status === 'searching') {
                setStatus('searching');
              } else if (data.status === 'results') {
                setStatus('results');
                setSearchParameters(
                  (data.items ?? []).map((item: any) => ({
                    object: 'LinkedinSearchParameter',
                    title: item.title || item.object?.title || 'Unknown',
                    id: item.id || item.object?.id || Math.random().toString(),
                  })),
                );
                setError(null);
              } else if (data.status === 'error') {
                setStatus('error');
                setError(data.message || 'Search failed');
              }
            } catch (err) {
              console.error('Error in search_linkedin_id_response handler:', err);
              setStatus('error');
              setError('An error occurred while processing search results');
            }
          };

          socket.on('worker:event', handleWorkerEvent);
          return () => { socket.off('worker:event', handleWorkerEvent); };
        }, [socket, mediaAccountId, searchUuid]);

    const handleStateUpdate = () => {
      const selectedItems = searchParameters.filter(item => selected.has(item.id));
      const outputSelected = selectedItems.map((item) => ({ 
        id: item.id, 
        label: item.title 
      }));
      
      if (outputSelected.length > 0) {
        updateState(outputSelected, type);
        setSelected(new Set()); // Clear selection after adding
      }
    }

    const getSelectedItems = () => {
      return searchParameters.filter(item => selected.has(item.id));
    }
    
    return (
      <div className="space-y-4 mt-4 p-4 border border-gray-600 rounded-lg bg-gray-800">
        {/* Search info */}
        {keyword && (
          <div className="text-xs text-gray-400 bg-gray-700/50 px-3 py-2 rounded border border-gray-600">
            <span className="font-semibold">Searching for:</span> "{keyword}" 
            <span className="ml-2">({keyword.length} characters)</span>
          </div>
        )}

        {/* Loading state */}
        {(status === 'connecting' || status === 'searching') && (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
            <span>{status === 'connecting' ? 'Connecting...' : 'Searching...'}</span>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="p-3 bg-red-900/50 border border-red-600 rounded text-red-200 text-sm">
            Error: {error}
          </div>
        )}

        {/* Selected items list */}
        {selected.size > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-300">
              Selected ({selected.size}):
            </div>
            <div className="flex flex-wrap gap-2">
              {getSelectedItems().map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors text-sm"
                >
                  <span className="text-white">{item.title}</span>
                  <X
                    size={16}
                    className="text-blue-200 cursor-pointer hover:text-white"
                    onClick={() => removeFromSelected(item.id)}
                  />
                </div>
              ))}
            </div>
            <button
              onClick={handleStateUpdate}
              className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm"
            >
              Add Selected to {type === 'include' ? 'Include' : 'Exclude'} List
            </button>
          </div>
        )}

        {/* Results list */}
        {status === 'results' && searchParameters.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-300">
              Search Results ({searchParameters.length}):
            </div>
            <div className="max-h-60 overflow-y-auto space-y-1 pr-2">
              {searchParameters.map((item) => (
                <label
                  key={item.id}
                  className="flex items-center gap-3 p-3 bg-gray-700 hover:bg-gray-600 rounded-lg cursor-pointer transition-colors border border-gray-600"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(item.id)}
                    onChange={() => toggleSelect(item.id)}
                    className="w-4 h-4 text-blue-600 bg-gray-600 border-gray-500 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <span className="flex-1 text-sm text-gray-200">{item.title}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* No results message */}
        {status === 'results' && searchParameters.length === 0 && (
          <div className="text-center py-4 text-sm text-gray-400">
            No items found for "{keyword}"
          </div>
        )}
      </div>
    )
}

export default IdResultSelector