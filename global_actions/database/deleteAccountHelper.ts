'use server'

import { deleteMediaAccount } from './mediaAccountsCRUD';
import { getMediaAccountPosts, deleteScheduledPost } from './postsCRUD';
import { io } from 'socket.io-client';

export interface DeleteAccountResult {
  success: boolean;
  error?: string;
  deletedCounts?: {
    posts: number;
    files: number;
    account: boolean;
  };
}

/**
 * Comprehensive account deletion that removes:
 * 1. All scheduled posts for the account
 * 2. All associated files and post_files relationships
 * 3. The media account itself
 * 4. Calls Unipile API to delete the account externally
 * 5. Sends WebSocket webhook notification about the deletion
 */
export const deleteAccountCompletely = async (
  accountId: string,
  unipileAccountId: string,
  accessToken: string,
  processUrl?: string
): Promise<DeleteAccountResult> => {
  try {
    let deletedPostsCount = 0;
    let deletedFilesCount = 0;

    // Step 1: Get all posts for this account
    const postsResult = await getMediaAccountPosts(accountId);
    if (postsResult.error) {
      return {
        success: false,
        error: `Failed to fetch account posts: ${postsResult.error}`
      };
    }

    const posts = postsResult.result || [];

    // Step 2: Delete all posts (this will also handle file relationships via Prisma cascade)
    for (const post of posts) {
      const deleteResult = await deleteScheduledPost(post.id);
      if (deleteResult.error) {
        console.error(`Failed to delete post ${post.id}:`, deleteResult.error);
        // Continue with other posts even if one fails
      } else {
        deletedPostsCount++;
        // Count files that were associated with this post
        deletedFilesCount += post.postAttached?.length || 0;
      }
    }

    // Step 3: Call Unipile API to delete the account
    try {
      const unipileResponse = await fetch(`https://api.unipile.com/api/v1/accounts/${unipileAccountId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!unipileResponse.ok) {
        const errorData = await unipileResponse.text();
        console.error('Unipile API error:', errorData);
        // Don't fail the entire operation if Unipile deletion fails
        // The account might already be deleted or the API might be down
      }
    } catch (unipileError) {
      console.error('Failed to call Unipile delete API:', unipileError);
      // Continue with local deletion even if Unipile fails
    }

    // Step 4: Delete the media account from local database
    const accountDeleteResult = await deleteMediaAccount(accountId);
    if (accountDeleteResult.error) {
      return {
        success: false,
        error: `Failed to delete media account: ${accountDeleteResult.error}`
      };
    }

    // Step 5: Send WebSocket webhook notification about account deletion
    if (processUrl) {
      try {
        const socket = io(processUrl, {
          auth: {
            token: accessToken || 'system' // Use system token if no access token available
          },
          timeout: 5000,
          transports: ['websocket', 'polling']
        });

        // Send account deletion webhook notification
        const webhookData = {
          event_type: 'account.deleted',
          account_id: accountId,
          unipile_account_id: unipileAccountId,
          deleted_counts: {
            posts: deletedPostsCount,
            files: deletedFilesCount
          },
          timestamp: new Date().toISOString(),
          source: 'mimosa_workspace'
        };

        socket.emit('webhook_notification', webhookData);
        
        // Wait a moment for the webhook to be sent, then disconnect
        setTimeout(() => {
          socket.disconnect();
        }, 1000);

        console.log('WebSocket webhook notification sent for deleted account:', accountId);
      } catch (webhookError) {
        console.error('Failed to send WebSocket webhook notification:', webhookError);
        // Don't fail the deletion if webhook fails
      }
    }

    return {
      success: true,
      deletedCounts: {
        posts: deletedPostsCount,
        files: deletedFilesCount,
        account: true
      }
    };

  } catch (error) {
    console.error('Error in deleteAccountCompletely:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
};