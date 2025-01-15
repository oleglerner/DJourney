import React, { useState } from "react";
import { MessageSquare, MessagesSquare } from "lucide-react";
import { BumbleService } from "../services/bumble";
import { ResponseDialog } from "../components/ResponseDialog";
import { useSnackbar } from "../contexts/SnackbarContext";
import { ChatHistoryDialog } from "../components/ChatHistoryDialog";

interface Message {
  id: string;
  platform: "Tinder" | "Bumble" | "Hinge";
  from: string;
  content: string;
  timestamp: string;
  profilePic: string;
  unread: boolean;
}

function formatProfilePhoto(platform: string, photoUrl: string): string {
  if (!photoUrl) return "";

  if (platform === "bumble") {
    return `https:${photoUrl}`;
  }

  // For Tinder and other platforms, use the URL directly
  return photoUrl;
}

export function Messages() {
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [generatedResponse, setGeneratedResponse] = useState<string | null>(
    null
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const { showSnackbar } = useSnackbar();
  const [selectedChat, setSelectedChat] = useState<{
    id: string;
    user_id: string;
    platform: string;
    name: string;
    profile_photo: string;
  } | null>(null);

  React.useEffect(() => {
    async function fetchMessages() {
      try {
        const bumbleService = BumbleService.getInstance();

        const unreadMessages = await bumbleService.getUnreadConversations();
        console.log(unreadMessages);
        setMessages(unreadMessages);
      } catch (err) {
        setError("Failed to fetch messages");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchMessages();
  }, []);

  const handleGenerateResponse = async (conversationId: string) => {
    setIsGenerating(true);
    setDialogOpen(true);

    try {
      await generateResponse(conversationId);
    } catch (error) {
      console.error("Failed to generate response:", error);
      setGeneratedResponse("Failed to generate response. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const generateResponse = async (conversationId: string) => {
    const bumbleService = BumbleService.getInstance();
    const response = await bumbleService.generateResponse(conversationId);
    setGeneratedResponse(response);
  };

  const handleSendMessage = async (message: any) => {
    try {
      const bumbleService = BumbleService.getInstance();
      const success = await bumbleService.sendMessage(
        message.suggested_response,
        message.from_person_id,
        message.to_person_id
      );

      if (success) {
        showSnackbar("Message sent successfully", "success");
        setDialogOpen(false);
        setGeneratedResponse(null);
      } else {
        showSnackbar("Failed to send message", "error");
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      showSnackbar(
        error instanceof Error ? error.message : "Failed to send message",
        "error"
      );
    }
  };

  const handleChatClick = (message: any) => {
    setSelectedChat({
      id: message.id,
      user_id: message.user_id,
      platform: message.platform.toLowerCase(),
      name: message.name,
      profile_photo:
        message?.profile_photo?.preview_url || message.profile_photo,
    });
  };

  return (
    <>
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Unread Messages</p>
              <p className="text-2xl font-bold text-gray-800">
                {messages.length}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <MessageSquare className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active Conversations</p>
              <p className="text-2xl font-bold text-gray-800">
                {messages.length}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <MessagesSquare className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">AI Responses Today</p>
              <p className="text-2xl font-bold text-gray-800">0</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <MessageSquare className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-800">
            Unread Messages
          </h2>
        </div>
        <div className="divide-y divide-gray-100">
          {loading ? (
            <div className="p-6 text-center text-gray-500">
              Loading messages...
            </div>
          ) : error ? (
            <div className="p-6 text-center text-red-500">{error}</div>
          ) : messages.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              No unread messages
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message?.match_id}
                className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => handleChatClick(message)}
              >
                <div className="flex items-start space-x-4">
                  <img
                    src={formatProfilePhoto(
                      message.platform,
                      message?.profile_photo?.preview_url ||
                        message.profile_photo
                    )}
                    alt={message.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">
                          {message.name}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {message.platform} • {message.timestamp}
                        </p>
                      </div>
                      <button
                        onClick={() => handleGenerateResponse(message.user_id)}
                        className="px-4 py-2 text-sm font-medium text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                      >
                        Generate Response
                      </button>
                    </div>
                    <p className="mt-1 text-sm text-gray-600">
                      {message.display_message}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add ChatHistoryDialog */}
      {selectedChat && (
        <ChatHistoryDialog
          isOpen={!!selectedChat}
          onClose={() => setSelectedChat(null)}
          conversationId={selectedChat.id}
          userId={selectedChat.user_id}
          platform={selectedChat.platform}
          userName={selectedChat.name}
          userPhoto={selectedChat.profile_photo}
        />
      )}

      <ResponseDialog
        isOpen={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setGeneratedResponse(null);
        }}
        response={generatedResponse}
        isLoading={isGenerating}
        onSend={handleSendMessage}
        onRegenerate={() => generateResponse(selectedConversationId)}
      />
    </>
  );
}
