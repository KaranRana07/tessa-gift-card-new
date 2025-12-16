/**
 * Recipient Registration Page
 * Simplified registration flow for recipients (no plan selection)
 */
import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAppContext } from "../App";
import { authAPI, usersAPI } from "../services/api";

export default function RecipientRegister() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Get prepopulated values from URL parameters
  const prepopulatedFirstName = searchParams.get("firstName") || "";
  const prepopulatedLastName = searchParams.get("lastName") || "";
  const prepopulatedEmail = searchParams.get("email") || "";
  const prepopulatedName = prepopulatedFirstName && prepopulatedLastName 
    ? `${prepopulatedFirstName} ${prepopulatedLastName}`.trim()
    : prepopulatedFirstName || prepopulatedLastName || "";
  
  // Debug logging
  useEffect(() => {
    console.log("[RecipientRegister] URL params:", {
      firstName: prepopulatedFirstName,
      lastName: prepopulatedLastName,
      email: prepopulatedEmail,
      name: prepopulatedName,
      allParams: Object.fromEntries(searchParams.entries())
    });
  }, [searchParams, prepopulatedFirstName, prepopulatedLastName, prepopulatedEmail, prepopulatedName]);
  
  const [step, setStep] = useState(1);
  // Initialize with prepopulated values if available
  const [name, setName] = useState(prepopulatedName);
  const [email, setEmail] = useState(prepopulatedEmail);
  
  // Update form fields when URL parameters change (e.g., if user navigates with different params)
  useEffect(() => {
    if (prepopulatedName) {
      setName(prepopulatedName);
    }
    if (prepopulatedEmail) {
      setEmail(prepopulatedEmail);
    }
  }, [prepopulatedFirstName, prepopulatedLastName, prepopulatedEmail, prepopulatedName]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState("");
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const { setUser } = useAppContext();

  const validatePassword = (pwd: string) => {
    return pwd.length >= 8 && 
           /[A-Z]/.test(pwd) && 
           /[a-z]/.test(pwd) && 
           /\d/.test(pwd);
  };

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name || !email || !password || !confirmPassword) {
      setError("Please fill in all fields");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email");
      return;
    }

    if (!validatePassword(password)) {
      setError("Password must be at least 8 characters and contain uppercase, lowercase, and a number");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!agreeTerms) {
      setError("Please agree to the Terms & Conditions");
      return;
    }

    setLoading(true);
    try {
      // Split name into first and last name
      const nameParts = name.trim().split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || nameParts[0] || '';

      // Register user as benefactor (recipients are now registered as benefactors)
      await authAPI.register({
        first_name: firstName,
        last_name: lastName,
        email: email,
        password: password,
        // No user_type needed - defaults to benefactor
      });

      // Request OTP
      const otpResponse = await authAPI.requestOTP(email);
      
      // If in dev mode, show OTP in console and alert
      if (otpResponse.dev_mode && otpResponse.otp_code) {
        console.log(`[DEV MODE] OTP for ${email}: ${otpResponse.otp_code}`);
        alert(`[DEV MODE] Your OTP is: ${otpResponse.otp_code}\n\n(Email is not configured, so OTP is shown here for development)`);
      }
      
      setStep(2);
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!otp || otp.length !== 6) {
      setError("Please enter a valid 6-digit OTP");
      return;
    }

    setLoading(true);
    try {
      // Verify OTP and login
      await authAPI.verifyOTP(email, otp);
      
      // Get user profile
      const userProfile = await authAPI.getCurrentUser();
      
      setUser({
        id: String(userProfile.id),
        name: `${userProfile.first_name} ${userProfile.last_name}`,
        email: userProfile.email,
        subscriptionTier: "free",
        recipientLimit: 3,
        userType: userProfile.user_type?.name as "benefactor" | "recipient" | undefined,
      });
      
      // Check if user has linked recipient (registered through survey)
      // The backend will link recipient if email matches, so check for linked recipient
      try {
        const recipients = await usersAPI.getRecipients();
        // If user has a linked recipient (registered through survey), prompt for wishlist
        const hasLinkedRecipient = recipients.some((r: any) => r.registered_user_id === userProfile.id);
        
        if (hasLinkedRecipient) {
          // Store flag to show wishlist prompt on dashboard
          sessionStorage.setItem('showWishlistPrompt', 'true');
        }
        
        // Always redirect to dashboard after registration
        navigate("/dashboard");
      } catch (err) {
        console.error("Error checking recipients:", err);
        navigate("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "OTP verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    // Only handle single character input (paste is handled by onPaste)
    if (value.length > 1) {
      return;
    }

    const newOtp = otp.split('');
    newOtp[index] = value;
    const updatedOtp = newOtp.join('');
    setOtp(updatedOtp);

    // Auto-focus next input
    if (value && index < 5 && otpRefs.current[index + 1]) {
      otpRefs.current[index + 1]!.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0 && otpRefs.current[index - 1]) {
      otpRefs.current[index - 1]!.focus();
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F2F0] flex flex-col items-center justify-center py-16 px-4">
      {/* Logo */}
      <div className="mb-8">
        <img
          src="https://cdn.builder.io/api/v1/image/assets%2F644ffd0a6cd842f99b86b99055264e43%2Fc4443580f0ad474d84bd2c2096538dc9?format=webp&width=800"
          alt="With Regards - It's giving...more than a gift"
          className="h-auto w-auto max-w-[250px] mx-auto"
        />
      </div>

      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-sm p-8">
          {/* Progress Indicator */}
          <div className="flex items-center justify-center gap-4 mb-8">
            <div className="flex flex-col items-center gap-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all ${
                step >= 1 ? "bg-[#9D3567] text-white" : "bg-[#E9EAEB] text-[#999]"
              }`}>
                1
              </div>
              <span className={`text-xs font-medium transition-all ${
                step >= 1 ? "text-[#9D3567]" : "text-[#999]"
              }`}>
                Create Account
              </span>
            </div>

            <div className="flex-1 max-w-[100px] h-0.5 mx-4 relative">
              <div className="absolute inset-0 bg-[#E9EAEB]"></div>
              <div className={`absolute inset-0 transition-all ${
                step >= 2 ? "bg-[#9D3567]" : "bg-[#E9EAEB]"
              }`} style={{ width: step >= 2 ? '100%' : '0%' }}></div>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all ${
                step >= 2 ? "bg-[#9D3567] text-white" : "bg-[#E9EAEB] text-[#999]"
              }`}>
                2
              </div>
              <span className={`text-xs font-medium transition-all ${
                step >= 2 ? "text-[#9D3567]" : "text-[#999]"
              }`}>
                Verify Email
              </span>
            </div>
          </div>

          {step === 1 ? (
            <>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-lora font-semibold text-[#9D3567] mb-2">
                  Create Your Account
                </h1>
                <p className="text-base text-[#322D29] font-hellix">
                  Join to create wishlists and help benefactors find the perfect gifts for you!
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleStep1} className="space-y-6">
                <div className="relative">
                  <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full h-[52px] px-4 pt-3 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-hellix text-base leading-6"
                  />
                </div>

                <div className="relative">
                  <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                    E-mail Address *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your_email@example.com"
                    readOnly={!!prepopulatedEmail}
                    className={`w-full h-[52px] px-4 pt-3 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-hellix text-base leading-6 ${prepopulatedEmail ? 'bg-[#F8F8F8] cursor-not-allowed' : ''}`}
                  />
                  {prepopulatedEmail && (
                    <p className="text-xs text-[#666] mt-1 font-hellix">
                      Email is pre-filled from your invitation
                    </p>
                  )}
                </div>

                <div className="relative">
                  <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                    Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full h-[52px] px-4 pt-3 pr-12 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-hellix text-base leading-6"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#9D3567] transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-[#666] mt-1 font-hellix">
                    Must be at least 8 characters with uppercase, lowercase, and a number
                  </p>
                </div>

                <div className="relative">
                  <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your password"
                      className="w-full h-[52px] px-4 pt-3 pr-12 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-hellix text-base leading-6"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#9D3567] transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="agreeTerms"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-1 w-4 h-4 text-[#9D3567] border-[rgba(157,53,103,0.5)] rounded focus:ring-[#9D3567]"
                  />
                  <label htmlFor="agreeTerms" className="text-sm text-[#322D29] font-hellix">
                    I agree to the{" "}
                    <Link to="/terms" className="text-[#9D3567] hover:underline">
                      Terms & Conditions
                    </Link>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[52px] bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Creating Account..." : "Create Account"}
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-[#322D29] font-hellix">
                  Already have an account?{" "}
                  <Link to="/login" className="text-[#9D3567] hover:underline font-semibold">
                    Sign In
                  </Link>
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-lora font-semibold text-[#9D3567] mb-2">
                  Verify Your Email
                </h1>
                <p className="text-base text-[#322D29] font-hellix">
                  We've sent a verification code to <strong>{email}</strong>
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleStep2} className="space-y-6">
                <div>
                  <label className="block text-sm font-lora font-medium text-[#313131] mb-3">
                    Enter Verification Code
                  </label>
                  <div className="flex gap-3 justify-center">
                    {[0, 1, 2, 3, 4, 5].map((index) => (
                      <input
                        key={index}
                        ref={(el) => (otpRefs.current[index] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={otp[index] || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          // Only allow digits
                          if (/^\d*$/.test(value)) {
                            handleOtpChange(index, value);
                          }
                        }}
                        onPaste={(e) => {
                          e.preventDefault();
                          const pastedData = e.clipboardData.getData('text/plain').trim();
                          
                          // Only process if pasted data contains 6 digits
                          if (/^\d{6}$/.test(pastedData)) {
                            setOtp(pastedData);
                            // Focus the last input after pasting
                            if (otpRefs.current[5]) {
                              otpRefs.current[5].focus();
                            }
                          } else if (/^\d+$/.test(pastedData)) {
                            // If it's all digits but not exactly 6, take first 6
                            const digits = pastedData.slice(0, 6).padEnd(6, '');
                            setOtp(digits);
                            if (otpRefs.current[Math.min(5, digits.length - 1)]) {
                              otpRefs.current[Math.min(5, digits.length - 1)].focus();
                            }
                          }
                        }}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        className="w-12 h-14 text-center text-xl font-semibold border-2 border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] font-hellix"
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full h-[52px] bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Verifying..." : "Verify & Continue"}
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-[#322D29] font-hellix">
                  Didn't receive the code?{" "}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const otpResponse = await authAPI.requestOTP(email);
                        if (otpResponse.dev_mode && otpResponse.otp_code) {
                          alert(`[DEV MODE] Your OTP is: ${otpResponse.otp_code}`);
                        }
                      } catch (err) {
                        setError("Failed to resend code. Please try again.");
                      }
                    }}
                    className="text-[#9D3567] hover:underline font-semibold"
                  >
                    Resend Code
                  </button>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

