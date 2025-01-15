import React from "react";
import { NavLink } from "react-router-dom";
import {
  MessageSquare,
  Heart,
  Settings,
  Bell,
  User,
  MessagesSquare,
  History,
  LogOut,
  TestTube,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export function Sidebar() {
  const { signOut } = useAuth();

  const handleLogout = async () => {
    const { error } = await signOut();
    if (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <div className="fixed left-0 top-0 h-full w-20 bg-white shadow-lg flex flex-col items-center py-8 space-y-8">
      <NavLink
        to="/"
        className={({ isActive }) =>
          `p-3 rounded-xl transition-colors ${
            isActive ? "bg-purple-100" : "hover:bg-gray-100"
          }`
        }
      >
        <MessagesSquare className="w-6 h-6 text-purple-600" />
      </NavLink>
      <nav className="flex flex-col space-y-6">
        <NavLink
          to="/likes"
          className={({ isActive }) =>
            `p-3 rounded-xl transition-colors ${
              isActive
                ? "bg-purple-100 text-purple-600"
                : "text-gray-400 hover:bg-gray-100 hover:text-purple-600"
            }`
          }
        >
          <Heart className="w-6 h-6" />
        </NavLink>
        <NavLink
          to="/notifications"
          className={({ isActive }) =>
            `p-3 rounded-xl transition-colors ${
              isActive
                ? "bg-purple-100 text-purple-600"
                : "text-gray-400 hover:bg-gray-100 hover:text-purple-600"
            }`
          }
        >
          <Bell className="w-6 h-6" />
        </NavLink>
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `p-3 rounded-xl transition-colors ${
              isActive
                ? "bg-purple-100 text-purple-600"
                : "text-gray-400 hover:bg-gray-100 hover:text-purple-600"
            }`
          }
        >
          <User className="w-6 h-6" />
        </NavLink>
        <NavLink
          to="/activity"
          className={({ isActive }) =>
            `p-3 rounded-xl transition-colors ${
              isActive
                ? "bg-purple-100 text-purple-600"
                : "text-gray-400 hover:bg-gray-100 hover:text-purple-600"
            }`
          }
        >
          <History className="w-6 h-6" />
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `p-3 rounded-xl transition-colors ${
              isActive
                ? "bg-purple-100 text-purple-600"
                : "text-gray-400 hover:bg-gray-100 hover:text-purple-600"
            }`
          }
        >
          <Settings className="w-6 h-6" />
        </NavLink>
        <NavLink
          to="/bumbletest"
          className={({ isActive }) =>
            `p-3 rounded-xl transition-colors ${
              isActive
                ? "bg-purple-100 text-purple-600"
                : "text-gray-400 hover:bg-gray-100 hover:text-purple-600"
            }`
          }
        >
          <TestTube className="w-6 h-6" />
        </NavLink>
      </nav>

      {/* Logout Button */}
      <div className="mt-auto">
        <button
          onClick={handleLogout}
          className="p-3 rounded-xl transition-colors text-gray-400 hover:bg-red-50 hover:text-red-600"
          title="Logout"
        >
          <LogOut className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
