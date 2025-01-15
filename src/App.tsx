import React from "react";
import { Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { Sidebar } from "./components/Sidebar";
import { Auth } from "./components/Auth";
import { Messages } from "./pages/Messages";
import { Likes } from "./pages/Likes";
import { Notifications } from "./pages/Notifications";
import { Profile } from "./pages/Profile";
import { Settings } from "./pages/Settings";
import { ActivityLog } from "./components/ActivityLog";
import BumbleTestPage from "./pages/BumbleTestPage";
import { SnackbarProvider } from "./contexts/SnackbarContext";

function AppContent() {
  const { session } = useAuth();

  if (session.loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!session.user) {
    return <Auth onSuccess={() => {}} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <Sidebar />

      {/* Main Content */}
      <div className="ml-20 p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800">
              Dating Assistant
            </h1>
            <p className="text-gray-600">
              Manage your conversations across multiple platforms
            </p>
          </header>

          <Routes>
            <Route path="/" element={<Messages />} />
            <Route path="/likes" element={<Likes />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/activity" element={<ActivityLog />} />
            <Route path="/bumbletest" element={<BumbleTestPage />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <SnackbarProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </SnackbarProvider>
  );
}

export default App;
