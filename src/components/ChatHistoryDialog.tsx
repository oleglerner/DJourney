import React, { useState, useEffect, useRef } from "react";
import { BumbleService } from "../services/bumble";
import { X, User } from "lucide-react";
import { ResponseDialog } from "./ResponseDialog";
import { useSnackbar } from "../contexts/SnackbarContext";
import { LanguageSelector } from "./LanguageSelector";

interface ChatHistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  conversationId: string;
  platform: string;
  userName: string;
  userPhoto?: string;
}

interface ChatMessage {
  id: string;
  text: string;
  sender_id: string;
  timestamp: Date;
  is_sender: boolean;
  profile_photo?: string;
}

export function ChatHistoryDialog({
  isOpen,
  onClose,
  conversationId,
  userId,
  platform,
  userName,
  userPhoto,
}: ChatHistoryDialogProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { showSnackbar } = useSnackbar();
  const [responseDialogOpen, setResponseDialogOpen] = useState(false);
  const [generatedResponse, setGeneratedResponse] = useState<string | null>(
    null
  );
  const [selectedLanguage, setSelectedLanguage] = useState("en");

  useEffect(() => {
    if (isOpen && conversationId) {
      loadChatHistory();
    }
  }, [isOpen, conversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadChatHistory = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const bumbleService = BumbleService.getInstance();
      const history = await bumbleService.getChatHistory(
        platform,
        conversationId,
        userId
      );
      const sortedMessages = [...history].sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
      console.log(sortedMessages);
      setMessages(sortedMessages);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load chat history"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateResponse = async () => {
    setIsGenerating(true);
    try {
      const bumbleService = BumbleService.getInstance();
      const response = await bumbleService.generateResponse(
        platform,
        conversationId,
        selectedLanguage
      );
      setGeneratedResponse(response);
      setResponseDialogOpen(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate response"
      );
      showSnackbar("Failed to generate response", "error");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async (message: any) => {
    try {
      const bumbleService = BumbleService.getInstance();
      const success = await bumbleService.sendMessage(platform, {
        message: message.suggested_response,
        conversation_id: conversationId,
        from_person_id: userId,
        to_person_id: conversationId,
      });

      if (success) {
        showSnackbar("Message sent successfully", "success");
        setResponseDialogOpen(false);
        setGeneratedResponse(null);
        // Reload chat history to show the new message
        loadChatHistory();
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

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl h-[80vh] flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-800">
              Chat with {userName}
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4">
            {isLoading ? (
              <div className="text-center text-gray-500">
                Loading messages...
              </div>
            ) : error ? (
              <div className="text-center text-red-500">{error}</div>
            ) : messages.length === 0 ? (
              <div className="text-center text-gray-500">No messages yet</div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex items-start space-x-2 ${
                      message.is_sender
                        ? "flex-row-reverse space-x-reverse"
                        : "flex-row"
                    }`}
                  >
                    {/* Sender Icon/Avatar */}
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-100">
                        {message.is_sender ? (
                          <div className="w-full h-full bg-purple-100 flex items-center justify-center">
                            <User className="w-5 h-5 text-purple-600" />
                          </div>
                        ) : userPhoto ? (
                          <img
                            src={userPhoto}
                            alt={userName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className="w-5 h-5 text-gray-400" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Message Content */}
                    <div
                      className={`max-w-[70%] rounded-lg p-3 ${
                        message.is_sender
                          ? "bg-purple-600 text-white"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      <p>{message.text}</p>
                      <p
                        className={`text-xs mt-1 ${
                          message.is_sender
                            ? "text-purple-200"
                            : "text-gray-500"
                        }`}
                      >
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="p-4 border-t border-gray-200 space-y-3">
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={setSelectedLanguage}
            />
            <button
              onClick={handleGenerateResponse}
              disabled={isGenerating}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? "Generating..." : "Generate Response"}
            </button>
          </div>
        </div>
      </div>

      <ResponseDialog
        isOpen={responseDialogOpen}
        onClose={() => {
          setResponseDialogOpen(false);
          setGeneratedResponse(null);
        }}
        response={generatedResponse}
        isLoading={isGenerating}
        onSend={handleSendMessage}
        onRegenerate={() => handleGenerateResponse()}
      />
    </>
  );
}
