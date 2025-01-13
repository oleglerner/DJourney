import React, { useState } from "react";
import { BumbleService } from "../services/bumble";

type TestResult = {
  success: boolean;
  data?: unknown;
  message?: {
    type: "error" | "success";
    message: string;
  };
};

export function BumbleTest() {
  const [result, setResult] = useState<TestResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const testFunctions = [
    {
      name: "test-bumble-auth",
      action: "get_conversations",
      displayName: "Test Auth - Get Conversations",
    },
    {
      name: "bumble-conversations",
      action: "get_all_conversations",
      displayName: "Get All Conversations",
    },
    {
      name: "bumble-conversations",
      action: "get_unread_conversations",
      displayName: "Get Unread Conversations",
    },
    {
      name: "Get Awaiting Replies",
      action: "get_awaiting_reply",
    },
    {
      name: "Get All Awaiting with History",
      action: "get_all_awaiting",
    },
  ];

  const handleTest = async (fn) => {
    setIsLoading(true);
    setResult(null);

    try {
      const bumbleService = BumbleService.getInstance();
      const { data, error } = await bumbleService.getUnreadMessages();

      if (error) throw error;
      setResult(data as TestResult);
    } catch (error) {
      setResult({
        success: false,
        message: {
          type: "error",
          message:
            error instanceof Error ? error.message : "Unknown error occurred",
        },
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Bumble API Test Page</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {testFunctions.map((func) => (
            <button
              key={`${func.name}-${func.action}`}
              onClick={() => handleTest(func)}
              disabled={isLoading}
              className="p-4 bg-purple-100 hover:bg-purple-200 rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoading ? "Testing..." : func.displayName}
            </button>
          ))}
        </div>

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
              {result.message && (
                <p className="mt-2">{result.message.message}</p>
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
