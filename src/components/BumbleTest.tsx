import React, { useState } from "react";
import { BumbleService } from "../services/bumble";

type Platform = "bumble" | "tinder";
type TestResult = {
  success: boolean;
  data?: unknown;
  error?: string;
};

type TestFunction = {
  name: string;
  action: string;
  handler: (platform: Platform) => Promise<unknown>;
  description: string;
};

export function BumbleTest() {
  const [result, setResult] = useState<TestResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>("bumble");

  const bumbleService = BumbleService.getInstance();

  const testFunctions: TestFunction[] = [
    {
      name: "Get All Conversations",
      action: "get_all_conversations",
      handler: (platform) => bumbleService.getAllConversations(platform),
      description: "Fetch all conversations from selected platform",
    },
    {
      name: "Get Unread Conversations",
      action: "get_unread_conversations",
      handler: (platform) => bumbleService.getUnreadConversations(platform),
      description: "Fetch only unread conversations",
    },
    {
      name: "Get Chat History",
      action: "get_conversation",
      handler: (platform) => {
        if (!selectedConversationId) {
          throw new Error("Please enter a conversation ID");
        }
        return bumbleService.getChatHistory(platform, selectedConversationId);
      },
      description: "Fetch chat history for a specific conversation",
    },
  ];

  const handleTest = async (func: TestFunction) => {
    setIsLoading(true);
    setResult(null);

    try {
      const data = await func.handler(selectedPlatform);
      setResult({
        success: true,
        data,
      });
    } catch (error) {
      setResult({
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Dating API Test Page</h1>

        {/* Platform Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Platform
          </label>
          <div className="flex space-x-4">
            <button
              onClick={() => setSelectedPlatform("bumble")}
              className={`px-4 py-2 rounded-lg transition-colors ${
                selectedPlatform === "bumble"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
            >
              Bumble
            </button>
            <button
              onClick={() => setSelectedPlatform("tinder")}
              className={`px-4 py-2 rounded-lg transition-colors ${
                selectedPlatform === "tinder"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
            >
              Tinder
            </button>
          </div>
        </div>

        {/* Test Functions */}
        <div className="space-y-4 mb-8">
          {testFunctions.map((func) => (
            <div
              key={func.action}
              className="p-4 bg-white rounded-lg shadow space-y-2"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{func.name}</h3>
                  <p className="text-sm text-gray-600">
                    {func.description} ({selectedPlatform})
                  </p>
                </div>
                <button
                  onClick={() => handleTest(func)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-purple-100 hover:bg-purple-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  {isLoading ? "Testing..." : "Test"}
                </button>
              </div>

              {/* Conversation ID input for chat history */}
              {func.action === "get_conversation" && (
                <div className="mt-2">
                  <input
                    type="text"
                    value={selectedConversationId}
                    onChange={(e) => setSelectedConversationId(e.target.value)}
                    placeholder="Enter conversation ID"
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Results Section */}
        {result && (
          <div className="mt-8">
            <h2 className="text-xl font-semibold mb-4">Test Result</h2>
            <div
              className={`p-4 rounded-lg mb-4 ${
                result.success ? "bg-green-100" : "bg-red-100"
              }`}
            >
              <p className="font-medium">
                Status: {result.success ? "Success" : "Failed"}
              </p>
              {result.error && (
                <p className="mt-2 text-red-600">{result.error}</p>
              )}
            </div>

            {result.data && (
              <div className="mt-4">
                <h3 className="text-lg font-medium mb-2">Response Data:</h3>
                <pre className="bg-gray-100 p-4 rounded-lg overflow-auto max-h-96">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
