import React from 'react';
import { MessageSquare, MessagesSquare } from 'lucide-react';
import { BumbleService } from '../services/bumble';

interface Message {
  id: string;
  platform: 'Tinder' | 'Bumble' | 'Hinge';
  from: string;
  content: string;
  timestamp: string;
  profilePic: string;
  unread: boolean;
}

export function Messages() {
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    async function fetchMessages() {
      try {
        const bumbleService = BumbleService.getInstance();
        if (bumbleService.isAuthenticated()) {
          const unreadMessages = await bumbleService.getUnreadMessages();
          setMessages(unreadMessages);
        }
      } catch (err) {
        setError('Failed to fetch messages');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchMessages();
  }, []);

  return (
    <>
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Unread Messages</p>
              <p className="text-2xl font-bold text-gray-800">{messages.length}</p>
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
              <p className="text-2xl font-bold text-gray-800">{messages.length}</p>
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
          <h2 className="text-xl font-semibold text-gray-800">Unread Messages</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {loading ? (
            <div className="p-6 text-center text-gray-500">Loading messages...</div>
          ) : error ? (
            <div className="p-6 text-center text-red-500">{error}</div>
          ) : messages.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No unread messages</div>
          ) : (
            messages.map((message) => (
              <div key={message.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start space-x-4">
                  <img
                    src={`${message.profilePic}?w=100&h=100&fit=crop&crop=faces`}
                    alt={message.from}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">{message.from}</h3>
                        <p className="text-xs text-gray-500">
                          {message.platform} • {message.timestamp}
                        </p>
                      </div>
                      <button className="px-4 py-2 text-sm font-medium text-purple-600 hover:bg-purple-50 rounded-lg transition-colors">
                        Generate Response
                      </button>
                    </div>
                    <p className="mt-1 text-sm text-gray-600">{message.content}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}