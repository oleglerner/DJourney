import React, { useState } from "react";
import { BumbleService } from "../services/bumble";

interface TinderLoginProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export function TinderLogin({ onSuccess, onCancel }: TinderLoginProps) {
  const [cookies, setCookies] = useState({
    "Persistent-Device-Id": "",
    "User-Session-Id": "",
    "X-Auth-Token": "",
    "App-Session-Id": "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bumbleService = BumbleService.getInstance();
    const success = await bumbleService.login({
      platform: "tinder",
      headers: {
        type: "custom",
        cookies,
      },
    });

    if (success) {
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-xl font-semibold mb-4">Connect to Tinder</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {Object.keys(cookies).map((key) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {key}
              </label>
              <input
                type="text"
                value={cookies[key as keyof typeof cookies]}
                onChange={(e) =>
                  setCookies((prev) => ({
                    ...prev,
                    [key]: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder={`Enter ${key}`}
                required
              />
            </div>
          ))}
          <div className="flex justify-end space-x-2 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-gradient-to-r from-pink-500 to-red-500 text-white rounded-lg hover:from-pink-600 hover:to-red-600"
            >
              Connect
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
