

'use client';

import React, { useState, useEffect } from 'react';

interface MessageFormProps {
  mediaAccountId: string;
  onMessageSaved?: () => void;
  onCancel?: () => void;
}

interface MessageFormData {
  name: string;
  messageText: string;
  wordCount: number;
}

interface SavedMessage {
  id: string;
  name: string;
  messageText: string;
  wordCount: number;
  createdAt: string;
}

const Message: React.FC<MessageFormProps> = ({
  mediaAccountId,
  onMessageSaved,
  onCancel
}) => {
  const [messageForm, setMessageForm] = useState<MessageFormData>({
    name: '',
    messageText: '',
    wordCount: 0
  });

  const [savedMessages, setSavedMessages] = useState<SavedMessage[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Word count calculator
  const calculateWordCount = (text: string): number => {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };

  // Handle message text change
  const handleMessageTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    const words = calculateWordCount(text);

    if (words <= 200) {
      setMessageForm({
        ...messageForm,
        messageText: text,
        wordCount: words
      });
      setErrorMessage(null);
    } else {
      setErrorMessage('Maximum 200 words allowed');
    }
  };

  // Handle message name change
  const handleMessageNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageForm({
      ...messageForm,
      name: e.target.value
    });
    setErrorMessage(null);
  };

  // Load saved messages from API
  const loadSavedMessages = async () => {
    try {
      const response = await fetch(`/api/connection-messages?mediaAccountId=${mediaAccountId}`);
      if (response.ok) {
        const data = await response.json();
        setSavedMessages(data.connectionMessages || []);
      } else {
        console.error('Failed to load messages', {
          status: response.status,
          statusText: response.statusText,
          mediaAccountId
        });
      }
    } catch (error) {
      console.error('Error loading messages', {
        error: error instanceof Error ? error.message : 'Unknown error',
        mediaAccountId
      });
    }
  };

  // Load saved messages on mount
  useEffect(() => {
    loadSavedMessages();
  }, [mediaAccountId]);

  // Save message form
  const saveMessageForm = async () => {
    if (!messageForm.name || !messageForm.messageText) {
      setErrorMessage('Please fill in both message name and text');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const formData = {
        ...messageForm,
        mediaAccountId
      };

      console.log('Sending message data to API', {
        formData,
        mediaAccountId
      });

      const response = await fetch('/api/connection-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const responseData = await response.json();
      console.log('Connection message API response', {
        status: response.status,
        data: responseData,
        mediaAccountId
      });

      if (response.ok) {
        console.log('Message saved successfully', {
          messageId: responseData.id,
          messageName: formData.name,
          mediaAccountId
        });

        // Reset form
        setMessageForm({
          name: '',
          messageText: '',
          wordCount: 0
        });

        // Refresh saved messages list
        await loadSavedMessages();

        // Trigger callback if provided
        if (onMessageSaved) {
          onMessageSaved();
        }

        setErrorMessage(null);
      } else {
        const errorMsg = responseData.error || 'Unknown error';
        console.error('Failed to save message', {
          status: response.status,
          error: responseData,
          formData,
          mediaAccountId
        });
        setErrorMessage(`Error saving message: ${errorMsg}`);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      console.error('Error saving message', {
        error: errorMsg,
        messageName: messageForm.name,
        mediaAccountId
      });
      setErrorMessage(`Error saving message: ${errorMsg}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Load a saved message
  const loadMessage = (messageId: string) => {
    const selected = savedMessages.find(m => m.id === messageId);
    if (selected) {
      setMessageForm({
        name: selected.name,
        messageText: selected.messageText,
        wordCount: selected.wordCount
      });
      setErrorMessage(null);
    }
  };

  // Clear form
  const clearForm = () => {
    setMessageForm({
      name: '',
      messageText: '',
      wordCount: 0
    });
    setErrorMessage(null);
  };

  return (
    <div className="space-y-4">
      {/* Error Message Display */}
      {errorMessage && (
        <div className="p-3 bg-red-900 border border-red-700 rounded-lg text-red-200 text-sm">
          {errorMessage}
        </div>
      )}

      {/* Message Name Input */}
      <div>
        <label className="block text-sm font-medium mb-2 text-gray-300">
          Message Name
          <span
            className="ml-1 text-gray-400 cursor-help"
            title="Name to identify this message template"
          >
            ?
          </span>
        </label>
        <input
          type="text"
          value={messageForm.name}
          onChange={handleMessageNameChange}
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-200 placeholder-gray-400"
          placeholder="Enter message name..."
        />
      </div>

      {/* Message Text Input */}
      <div>
        <label className="block text-sm font-medium mb-2 text-gray-300">
          Message Text
          <span className="ml-2 text-sm text-gray-400">
            ({messageForm.wordCount}/200 words)
          </span>
        </label>
        <textarea
          value={messageForm.messageText}
          onChange={handleMessageTextChange}
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-200 placeholder-gray-400 h-40"
          placeholder="Enter your connection message..."
        />
        <p className="mt-1 text-xs text-gray-400">
          Maximum 200 words. Word count updates as you type.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          onClick={saveMessageForm}
          disabled={!messageForm.name || !messageForm.messageText || isSaving}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          {isSaving && (
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
          )}
          {isSaving ? 'Saving...' : 'Save Message'}
        </button>

        <button
          onClick={clearForm}
          className="px-4 py-2 bg-gray-700 text-gray-200 rounded-lg hover:bg-gray-600 transition-colors"
        >
          Clear
        </button>

        {onCancel && (
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-700 text-gray-200 rounded-lg hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Load Saved Messages */}
      {savedMessages.length > 0 && (
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-300">
            Load Saved Message
          </label>
          <select
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-200"
            onChange={(e) => {
              if (e.target.value) {
                loadMessage(e.target.value);
                e.target.value = '';
              }
            }}
          >
            <option value="">Select a saved message...</option>
            {savedMessages.map((message) => (
              <option key={message.id} value={message.id}>
                {message.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Saved Messages List */}
      {savedMessages.length > 0 && (
        <div className="border border-gray-600 rounded-lg p-4 bg-gray-800">
          <h3 className="text-sm font-medium text-gray-300 mb-3">Saved Messages</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {savedMessages.map((message) => (
              <div
                key={message.id}
                className="p-2 bg-gray-700 rounded border border-gray-600 text-sm text-gray-300 hover:bg-gray-600 transition-colors cursor-pointer"
                onClick={() => loadMessage(message.id)}
              >
                <div className="font-medium">{message.name}</div>
                <div className="text-gray-400 text-xs mt-1 line-clamp-2">
                  {message.messageText}
                </div>
                <div className="text-gray-500 text-xs mt-1">
                  {message.wordCount} words
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Message;