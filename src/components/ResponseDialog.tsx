import React, { useState, useEffect } from "react";

interface ResponseDialogProps {
  isOpen: boolean;
  onClose: () => void;
  response: string | null;
  isLoading: boolean;
  onSend: (response: any) => void;
  onRegenerate: () => void;
}

export function ResponseDialog({
  isOpen,
  onClose,
  response,
  isLoading,
  onSend,
  onRegenerate,
}: ResponseDialogProps) {
  const [editedResponse, setEditedResponse] = useState("");

  // Update edited response when new response is received
  useEffect(() => {
    if (response?.suggested_response) {
      setEditedResponse(response.suggested_response);
    }
  }, [response]);

  const handleCopy = async () => {
    if (editedResponse) {
      await navigator.clipboard.writeText(editedResponse);
    }
  };

  const handleSend = () => {
    if (response && editedResponse) {
      onSend({
        ...response,
        suggested_response: editedResponse,
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Generated Response</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ×
          </button>
        </div>
        <div className="mb-6">
          {isLoading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-2"></div>
              <p>Generating response...</p>
            </div>
          ) : (
            <div>
              <textarea
                value={editedResponse}
                onChange={(e) => setEditedResponse(e.target.value)}
                className="w-full h-32 p-4 text-gray-700 bg-gray-50 rounded-lg border border-gray-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none"
                placeholder="Edit your response here..."
              />
              {!isLoading && (
                <div className="mt-2 text-right">
                  <button
                    onClick={onRegenerate}
                    className="text-sm text-purple-600 hover:text-purple-800"
                  >
                    Generate another response
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-end space-x-2 border-t pt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCopy}
            className="px-4 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
          >
            Copy
          </button>
          <button
            onClick={handleSend}
            disabled={isLoading || !editedResponse.trim()}
            className="px-4 py-2 bg-purple-600 text-white hover:bg-purple-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send Message
          </button>
        </div>
      </div>
    </div>
  );
}
