import React, { useState } from "react";
import { BumbleService } from "../services/bumble";
import { Phone, Apple, Facebook, Terminal } from "lucide-react";
import { Snackbar } from "./Snackbar";

interface BumbleLoginProps {
  onSuccess: () => void;
  onCancel: () => void;
}

type LoginStep = "provider" | "phone" | "verification" | "custom";

type MessageType = {
  type: "error" | "success";
  message: string;
};

export function BumbleLogin({ onSuccess, onCancel }: BumbleLoginProps) {
  const [loginStep, setLoginStep] = useState<LoginStep>("provider");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [cookies, setCookies] = useState(() => {
    const currentCreds = BumbleService.getInstance().getCurrentCredentials();
    return currentCreds?.type === "custom"
      ? currentCreds.cookies
      : {
          "HDR-X-User-id": "",
          session: "",
        };
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<MessageType | null>(null);
  const [showSnackbar, setShowSnackbar] = useState(false);

  const handleError = (message: string | MessageType) => {
    if (typeof message === "string") {
      setError({ type: "error", message });
    } else {
      setError(message);
    }
    setShowSnackbar(true);
  };

  const handleTestAuth = async () => {
    setIsTesting(true);
    setError(null);
    const bumbleService = BumbleService.getInstance();

    try {
      // Set temporary credentials for testing
      const response = await bumbleService.testAuth(cookies);

      if (!response.success) {
        throw new Error("Failed to set test credentials");
      }

      if (response.success) {
        handleError(response.message);
      } else {
        handleError(response.message);
      }
    } catch (err) {
      handleError("Authentication test failed. Please check your credentials.");
    } finally {
      setIsTesting(false);
    }
  };

  const handleSSOLogin = async (provider: "facebook" | "apple") => {
    setIsLoading(true);
    setError(null);

    try {
      const bumbleService = BumbleService.getInstance();
      // In a real implementation, this would trigger the SSO flow
      const success = await bumbleService.login({
        type: provider,
        token: "simulated_sso_token",
      });

      if (success) {
        onSuccess();
      } else {
        handleError(`Failed to connect with ${provider}. Please try again.`);
      }
    } catch (err) {
      handleError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const bumbleService = BumbleService.getInstance();
      const success = await bumbleService.login({
        type: "phone",
        phoneNumber,
        ...(loginStep === "verification" ? { verificationCode } : {}),
      });

      if (success) {
        if (loginStep === "phone") {
          setLoginStep("verification");
          setIsLoading(false);
        } else {
          onSuccess();
        }
      } else {
        handleError(
          "Failed to verify. Please check your information and try again."
        );
      }
    } catch (err) {
      handleError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const bumbleService = BumbleService.getInstance();
      const success = await bumbleService.login({
        type: "custom",
        cookies,
      });

      if (success) {
        onSuccess();
      } else {
        handleError("Failed to authenticate with custom credentials.");
      }
    } catch (err) {
      handleError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const renderProviderSelection = () => (
    <div className="space-y-4">
      <button
        onClick={() => handleSSOLogin("facebook")}
        className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-white bg-[#1877F2] rounded-lg hover:bg-[#1664d9] transition-colors"
      >
        <Facebook className="w-5 h-5" />
        <span>Continue with Facebook</span>
      </button>

      <button
        onClick={() => handleSSOLogin("apple")}
        className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-white bg-black rounded-lg hover:bg-gray-800 transition-colors"
      >
        <Apple className="w-5 h-5" />
        <span>Continue with Apple</span>
      </button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-gray-500">or</span>
        </div>
      </div>

      <button
        onClick={() => setLoginStep("phone")}
        className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
      >
        <Phone className="w-5 h-5" />
        <span>Continue with Phone</span>
      </button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-gray-500">developer options</span>
        </div>
      </div>

      <button
        onClick={() => setLoginStep("custom")}
        className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
      >
        <Terminal className="w-5 h-5" />
        <span>Custom Headers</span>
      </button>
    </div>
  );

  const renderPhoneInput = () => (
    <form onSubmit={handlePhoneSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="phone"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Phone Number
        </label>
        <input
          type="tel"
          id="phone"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
          placeholder="+1 (555) 555-5555"
          required
        />
      </div>
      <button
        type="submit"
        disabled={isLoading}
        className="w-full px-4 py-2 text-sm font-medium text-gray-900 bg-[#F5C015] rounded-lg hover:bg-[#e0af13] transition-colors disabled:opacity-50"
      >
        {isLoading ? "Sending Code..." : "Send Verification Code"}
      </button>
    </form>
  );

  const renderVerificationInput = () => (
    <form onSubmit={handlePhoneSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="code"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Verification Code
        </label>
        <input
          type="text"
          id="code"
          value={verificationCode}
          onChange={(e) => setVerificationCode(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
          placeholder="Enter 6-digit code"
          required
        />
      </div>
      <button
        type="submit"
        disabled={isLoading}
        className="w-full px-4 py-2 text-sm font-medium text-gray-900 bg-[#F5C015] rounded-lg hover:bg-[#e0af13] transition-colors disabled:opacity-50"
      >
        {isLoading ? "Verifying..." : "Verify Code"}
      </button>
    </form>
  );

  const renderCustomCredentials = () => (
    <form onSubmit={handleCustomAuth} className="space-y-4">
      <div className="space-y-4 mt-6">
        <h3 className="text-sm font-medium text-gray-700">Cookies</h3>

        {Object.entries(cookies).map(([key, value]) => (
          <div key={key}>
            <label
              htmlFor={key}
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              {key}{" "}
              {key === "session_cookie_name" || key === "has_secure_session"
                ? "(Optional)"
                : ""}
            </label>
            <input
              type="text"
              id={key}
              value={value}
              onChange={(e) =>
                setCookies((prev) => ({ ...prev, [key]: e.target.value }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
              placeholder={`Enter ${key}`}
              required={
                !["session_cookie_name", "has_secure_session"].includes(key)
              }
            />
          </div>
        ))}
      </div>
      <div className="flex gap-4">
        <button
          type="button"
          onClick={handleTestAuth}
          disabled={isLoading || isTesting}
          className="flex-1 px-4 py-2 text-sm font-medium text-gray-900 bg-purple-100 rounded-lg hover:bg-purple-200 transition-colors disabled:opacity-50"
        >
          {isTesting ? "Testing..." : "Test Auth"}
        </button>
        <button
          type="submit"
          disabled={isLoading || isTesting}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
        >
          {isLoading ? "Saving..." : "Save Auth"}
        </button>
      </div>
    </form>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 overflow-hidden">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-800">
            Connect to Bumble
          </h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-500"
          >
            ×
          </button>
        </div>

        {loginStep === "provider" && renderProviderSelection()}
        {loginStep === "phone" && renderPhoneInput()}
        {loginStep === "verification" && renderVerificationInput()}
        {loginStep === "custom" && renderCustomCredentials()}

        {loginStep !== "provider" && (
          <button
            onClick={() => setLoginStep("provider")}
            className="mt-4 w-full px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
          >
            Back to Login Options
          </button>
        )}
      </div>
      {showSnackbar && error && (
        <Snackbar
          message={error.message}
          type={error.type}
          onClose={() => setShowSnackbar(false)}
        />
      )}
    </div>
  );
}
