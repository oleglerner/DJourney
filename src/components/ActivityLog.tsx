import React from 'react';
import { History, MessageSquare } from 'lucide-react';

interface ActivityLog {
  id: string;
  conversationId: string;
  platform: 'Tinder' | 'Bumble' | 'Hinge';
  userMessage: string;
  aiResponse: string;
  timestamp: string;
  matchName: string;
  profilePic: string;
}

const mockActivityLogs: ActivityLog[] = [
  {
    id: '1',
    conversationId: 'conv1',
    platform: 'Tinder',
    userMessage: "Hey! I noticed you're into hiking too. What's your favorite trail?",
    aiResponse: "Thanks for asking about hiking! I love exploring trails in the area. The Sunset Ridge Trail is my absolute favorite - it has breathtaking views and a good mix of challenging sections and scenic spots. Have you had the chance to check it out?",
    timestamp: '2024-03-15 14:30:00',
    matchName: 'Sarah',
    profilePic: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330'
  },
  {
    id: '2',
    conversationId: 'conv2',
    platform: 'Bumble',
    userMessage: "I love that coffee shop in your photos! Have you tried their new seasonal blend?",
    aiResponse: "Yes, I've tried their new spring blend and it's fantastic! The hints of citrus and floral notes make it perfect for the season. What's your go-to coffee order there?",
    timestamp: '2024-03-15 14:15:00',
    matchName: 'Michael',
    profilePic: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e'
  }
];

export function ActivityLog() {
  return (
    <>
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Responses Generated</p>
              <p className="text-2xl font-bold text-gray-800">24</p>
            </div>
            <div className="p-3 bg-indigo-100 rounded-lg">
              <MessageSquare className="w-6 h-6 text-indigo-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Average Response Time</p>
              <p className="text-2xl font-bold text-gray-800">1.2s</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <History className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Activity Log */}
      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-800">Response History</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {mockActivityLogs.map((log) => (
            <div key={log.id} className="p-6">
              <div className="flex items-start space-x-4">
                <img
                  src={`${log.profilePic}?w=100&h=100&fit=crop&crop=faces`}
                  alt={log.matchName}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">{log.matchName}</h3>
                      <p className="text-xs text-gray-500">
                        {log.platform} • {new Date(log.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-sm text-gray-600 font-medium mb-1">Original Message:</p>
                      <p className="text-sm text-gray-600">{log.userMessage}</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-3">
                      <p className="text-sm text-purple-600 font-medium mb-1">AI Response:</p>
                      <p className="text-sm text-gray-600">{log.aiResponse}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}