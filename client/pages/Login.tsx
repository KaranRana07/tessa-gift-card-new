import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { authAPI, usersAPI } from "../services/api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setUser } = useAppContext();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (!email || !password) {
        setError("Please fill in all fields");
        setLoading(false);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Please enter a valid email");
        setLoading(false);
        return;
      }

      // Login via API
      await authAPI.login(email, password);

      // Get user profile
      const userProfile = await authAPI.getCurrentUser();

      // Set user in context
      setUser({
        id: String(userProfile.id),
        name: `${userProfile.first_name} ${userProfile.last_name}`,
        email: userProfile.email,
        subscriptionTier: "free", // TODO: Get from subscription API
        recipientLimit: 3, // TODO: Get from subscription API
        userType: userProfile.user_type?.name as "benefactor" | "recipient" | undefined,
      });

      // Check user type to determine redirect
      const isRecipient = userProfile.user_type?.name === "recipient";

      // Check for redirect path stored before logout (but only for benefactors)
      const redirectPath = sessionStorage.getItem('redirectAfterLogin');
      if (redirectPath && !isRecipient) {
        // Only use stored redirect for benefactors
        sessionStorage.removeItem('redirectAfterLogin');
        navigate(redirectPath);
        return;
      }

      if (isRecipient) {
        // Recipients should go to wishlist page
        navigate("/wishlist");
      } else {
        // Benefactors: Check if user has any recipients
        try {
          const recipients = await usersAPI.getRecipients();
          if (recipients.length === 0) {
            // User has no recipients - redirect to add first recipient
            navigate("/recipients/add");
          } else {
            // User has recipients - go to dashboard
            navigate("/dashboard");
          }
        } catch (err) {
          // If API call fails, default to dashboard
          console.error("Error checking recipients:", err);
          navigate("/dashboard");
        }
      }
    } catch (err: any) {
      setError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <main className="min-h-screen relative bg-white">
        {/* Gradient Background - using primary color #9f3869 and its variations */}
        <div className="absolute inset-0 liner-gradient"></div>

        <div className="relative z-10 max-w-md mx-auto px-4 py-16 flex items-center min-h-screen">
          <div className="w-full">
            <div className="bg-white rounded-[10px] p-16 border border-[#E9EAEB] shadow-sm">
              <div className="space-y-3 text-center mb-10">
                <h1 className="text-[32px] font-lora font-semibold text-[#9D3567]">
                  Welcome
                </h1>
                <p className="text-base font-nunito font-normal text-[#322D29] leading-[33.75px]">
                  Sign in to continue your gifting journey
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm font-nunito">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-lora font-medium text-[#313131] mb-3">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-3.5 w-5 h-5 text-[#9D3567] pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-12 pr-4 py-3 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-nunito text-base leading-6 transition-all duration-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-lora font-medium text-[#313131] mb-3">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-3.5 w-5 h-5 text-[#9D3567] pointer-events-none" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-12 pr-12 py-3 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-nunito text-base leading-6 transition-all duration-300"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-3.5 text-[#9D3567] hover:text-[#8B2F5C] transition-colors duration-300"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[54px] bg-[#9D3567] text-white rounded-lg font-nunito font-semibold uppercase tracking-[1px] hover:bg-[#8B2F5C] transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2 mt-7"
                >
                  {loading ? "Signing in..." : "Sign In"}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#322D29]"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-3 bg-white text-[#322D29] font-nunito">
                    Or continue with
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button className="py-3 px-4 border-2 border-[#E9EAEB] rounded-lg hover:bg-[#F8F8F8] transition-all duration-300 text-sm font-nunito font-semibold text-[#322D29]">
                  Google
                </button>
                <button className="py-3 px-4 border-2 border-[#E9EAEB] rounded-lg hover:bg-[#F8F8F8] transition-all duration-300 text-sm font-nunito font-semibold text-[#322D29]">
                  Apple
                </button>
              </div>

              <p className="text-center text-[#322D29] text-sm mt-8 font-nunito">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="text-[#9D3567] font-semibold hover:text-[#8B2F5C] transition-colors duration-300"
                >
                  Create one
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
