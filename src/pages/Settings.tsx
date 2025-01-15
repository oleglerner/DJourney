import React, { useState } from "react";
import { MessageSquare, TestTube2 } from "lucide-react";
import { BumbleLogin } from "../components/BumbleLogin";
import { TinderLogin } from "../components/TinderLogin";
import { BumbleService } from "../services/bumble";
import { supabase } from "../lib/supabase";

export function Settings() {
  const [showBumbleLogin, setShowBumbleLogin] = useState(false);
  const [showTinderLogin, setShowTinderLogin] = useState(false);
  const [showTestMessages, setShowTestMessages] = useState(false);
  const [bumbleConnected, setBumbleConnected] = useState(false);
  const [tinderConnected, setTinderConnected] = useState(false);
  const [testMessages, setTestMessages] = useState<any[]>([]);
  const [testError, setTestError] = useState<string | null>(null);

  React.useEffect(() => {
    async function checkConnections() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const { data: credentials } = await supabase
          .from("dating_app_credentials")
          .select("*")
          .eq("id", user.id);

        if (credentials) {
          credentials.forEach((cred) => {
            if (cred.platform === "bumble") {
              setBumbleConnected(true);
            } else if (cred.platform === "tinder") {
              setTinderConnected(true);
            }
          });
        }
      } catch (error) {
        console.error("Error checking connections:", error);
      }
    }

    checkConnections();
  }, []);

  // Bumble handlers
  const handleBumbleConnect = () => setShowBumbleLogin(true);
  const handleBumbleLoginSuccess = () => {
    setBumbleConnected(true);
    setShowBumbleLogin(false);
  };
  const handleBumbleLoginCancel = () => setShowBumbleLogin(false);

  // Tinder handlers
  const handleTinderConnect = () => setShowTinderLogin(true);
  const handleTinderLoginSuccess = () => {
    setTinderConnected(true);
    setShowTinderLogin(false);
  };
  const handleTinderLoginCancel = () => setShowTinderLogin(false);

  const handleTestMessages = async () => {
    try {
      const bumbleService = BumbleService.getInstance();
      const messages = await bumbleService.getUnreadMessages();

      if (!bumbleService.isAuthenticated()) {
        setTestError(
          "Not authenticated. Please connect to a platform first to fetch messages."
        );
      } else if (messages.length === 0) {
        setTestError(
          "No messages found. This could be because you're not authenticated or there are no unread messages."
        );
      } else {
        setTestError(null);
      }

      setTestMessages(messages);
      setShowTestMessages(true);
    } catch (error) {
      setTestError(
        error instanceof Error ? error.message : "Unknown error occurred"
      );
    }
  };

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">
          App Settings
        </h2>

        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-gray-800 mb-4">
              Dating App Integrations
            </h3>
            <div className="space-y-4">
              {/* Tinder Integration */}
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-purple-200 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-red-500 rounded-xl flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">
                      Tinder
                    </h4>
                    <p className="text-sm text-gray-500">
                      {tinderConnected ? "Connected" : "Not connected"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleTinderConnect}
                  className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-pink-500 to-red-500 rounded-lg hover:from-pink-600 hover:to-red-600 transition-colors"
                >
                  {tinderConnected ? "Edit Credentials" : "Connect"}
                </button>
              </div>

              {/* Bumble Integration */}
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-purple-200 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-[#F5C015] rounded-xl flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">
                      Bumble
                    </h4>
                    <p className="text-sm text-gray-500">
                      {bumbleConnected ? "Connected" : "Not connected"}
                    </p>
                    {bumbleConnected &&
                      BumbleService.getInstance().getCurrentCredentials(
                        "bumble"
                      )?.type === "custom" && (
                        <p className="text-xs text-gray-400 mt-1">
                          Using custom credentials
                        </p>
                      )}
                  </div>
                </div>
                <button
                  onClick={handleBumbleConnect}
                  className="px-4 py-2 text-sm font-medium text-gray-900 bg-[#F5C015] rounded-lg hover:bg-[#e0af13] transition-colors"
                >
                  {bumbleConnected
                    ? BumbleService.getInstance().getCurrentCredentials(
                        "bumble"
                      )?.type === "custom"
                      ? "Edit Credentials"
                      : "Disconnect"
                    : "Connect"}
                </button>
              </div>

              {/* Hinge Integration */}
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-purple-200 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-[#FF4D79] rounded-xl flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">Hinge</h4>
                    <p className="text-sm text-gray-500">Not connected</p>
                  </div>
                </div>
                <button className="px-4 py-2 text-sm font-medium text-white bg-[#FF4D79] rounded-lg hover:bg-[#ff3366] transition-colors">
                  Connect
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-800 mb-4">
                Testing Tools
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <TestTube2 className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">
                        Test Message Retrieval
                      </h4>
                      <p className="text-sm text-gray-500">
                        Get all unread messages from Bumble
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleTestMessages}
                    className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Test Messages
                  </button>
                </div>
                {testError && (
                  <div className="text-sm text-red-600 mt-2">{testError}</div>
                )}
              </div>
            </div>

            <h3 className="text-lg font-medium text-gray-800 mb-4">
              AI Assistant Settings
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">
                    Auto-Response
                  </h4>
                  <p className="text-sm text-gray-500">
                    Automatically generate responses for new messages
                  </p>
                </div>
                <button className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-purple-600 focus:ring-offset-2 bg-gray-200">
                  <span className="translate-x-0 pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out" />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">
                    Response Review
                  </h4>
                  <p className="text-sm text-gray-500">
                    Review AI responses before sending
                  </p>
                </div>
                <button className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-purple-600 focus:ring-offset-2 bg-purple-600">
                  <span className="translate-x-5 pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showBumbleLogin && (
        <BumbleLogin
          onSuccess={handleBumbleLoginSuccess}
          onCancel={handleBumbleLoginCancel}
        />
      )}

      {showTinderLogin && (
        <TinderLogin
          onSuccess={handleTinderLoginSuccess}
          onCancel={handleTinderLoginCancel}
        />
      )}

      {/* Test Messages Modal */}
      {showTestMessages && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-800">
                Unread Messages
              </h2>
              <button
                onClick={() => setShowTestMessages(false)}
                className="text-gray-400 hover:text-gray-500"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              {testMessages.length === 0 ? (
                <p className="text-gray-600">No unread messages found.</p>
              ) : (
                testMessages.map((message, index) => (
                  <div key={index} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          {message.from}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          {message.content}
                        </p>
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(message.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
