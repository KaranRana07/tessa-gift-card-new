import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { authAPI, usersAPI } from "../services/api";

export default function Register() {
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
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
  const navigate = useNavigate();

  // Get preselected plan info from URL params (if user came from home page plan selection)
  const preselectedPlanType = searchParams.get("type");
  const preselectedPlanId = searchParams.get("planId");
  const preselectedPriceId = searchParams.get("priceId");
  const preselectedBilling = searchParams.get("billing");

  // Store preselected plan in sessionStorage as backup (in case URL params are lost)
  useEffect(() => {
    if (preselectedPlanId && preselectedPriceId && preselectedPlanType) {
      sessionStorage.setItem("preselectedPlan", JSON.stringify({
        type: preselectedPlanType,
        planId: preselectedPlanId,
        priceId: preselectedPriceId,
        billing: preselectedBilling,
      }));
    }
  }, [preselectedPlanId, preselectedPriceId, preselectedPlanType, preselectedBilling]);

  const validatePassword = (pwd: string) => {
    return pwd.length >= 8;
  };

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      setError("Please fill in all fields");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email");
      return;
    }

    if (!validatePassword(password)) {
      setError("Password must be at least 8 characters");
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
      // Register user
      await authAPI.register({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email,
        password: password,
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
      });

      // Check if user came from plan selection on home page
      // First try URL params, then fall back to sessionStorage
      let planType = preselectedPlanType;
      let planId = preselectedPlanId;
      let priceId = preselectedPriceId;
      let billing = preselectedBilling;

      // If URL params are missing, try to get from sessionStorage
      if (!planId || !priceId || !planType) {
        const storedPlan = sessionStorage.getItem("preselectedPlan");
        if (storedPlan) {
          try {
            const parsed = JSON.parse(storedPlan);
            planType = planType || parsed.type;
            planId = planId || parsed.planId;
            priceId = priceId || parsed.priceId;
            billing = billing || parsed.billing;
          } catch (err) {
            console.error("Error parsing stored plan:", err);
          }
        }
      }

      if (planId && priceId && planType) {
        // User selected a plan before registration - go directly to checkout/payment
        // Skip recipient addition - they can add recipients after payment
        const checkoutParams = new URLSearchParams({
          type: planType,
          planId: planId,
          priceId: priceId,
        });
        if (billing) {
          checkoutParams.set("billing", billing);
        }
        // Clear the stored plan info since we're using it now
        sessionStorage.removeItem("preselectedPlan");
        navigate(`/checkout?${checkoutParams.toString()}`);
        return;
      }

      // Normal flow - no preselected plan
      // Check if user has any recipients
      try {
        const recipients = await usersAPI.getRecipients();
        if (recipients.length === 0) {
          // New user with no recipients - redirect to add first recipient
          navigate("/recipients/add");
        } else {
          // User has recipients - go to dashboard
          navigate("/dashboard");
        }
      } catch (err) {
        // If API call fails, default to add recipient page for new users
        console.error("Error checking recipients:", err);
        navigate("/recipients/add");
      }
    } catch (err: any) {
      setError(err.message || "OTP verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleStep3 = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      setUser({
        id: "user-123",
        name,
        email,
        subscriptionTier: "free",
        recipientLimit: 3,
      });
      setLoading(false);
      navigate("/plans");
    }, 600);
  };

  return (
    <>
      <Header />
      <main className="min-h-screen relative bg-white">
        {/* Gradient Background - using primary color #9f3869 and its variations */}
        <div className="absolute inset-0 liner-gradient"></div>

        <div className="relative z-10 max-w-[954px] mx-auto px-4 py-30 flex items-center min-h-screen">
          <div className="w-full">
            <div className="bg-white rounded-[10px] p-16 border border-[#E9EAEB] shadow-sm">
              {/* Progress Indicator */}
              <div className="flex items-center justify-center gap-4 mb-12">
                <div className="flex flex-col items-center gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all ${step >= 1 ? "bg-[#9D3567] text-white" : "bg-[#E9EAEB] text-[#999]"
                    }`}>
                    1
                  </div>
                  <span className={`text-xs font-medium transition-all ${step >= 1 ? "text-[#313131]" : "text-[#999]"
                    }`}>
                    Create Account
                  </span>
                </div>

                <div className="flex-1 max-w-[200px] h-0.5 mx-4 relative">
                  <div className="absolute inset-0 bg-[#E9EAEB]"></div>
                  <div className={`absolute inset-0 transition-all ${step >= 1 ? "bg-[#9D3567]" : "bg-[#E9EAEB]"
                    }`} style={{ width: step >= 2 ? '100%' : step >= 1 ? '50%' : '0%' }}></div>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all ${step >= 2 ? "bg-[#9D3567] text-white" : "bg-[#E9EAEB] text-[#313131]"
                    }`}>
                    2
                  </div>
                  <span className={`text-xs font-medium transition-all ${step >= 2 ? "text-[#313131]" : "text-[#313131]"
                    }`}>
                    Select Plan
                  </span>
                </div>
              </div>

              {step === 1 ? (
                <>
                  <div className="text-center mb-10">
                    <h1 className="text-[32px] font-lora font-semibold text-[#9D3567] leading-[42px]">
                      Begin Your Journey
                    </h1>
                    <p className="text-base text-[#322D29] font-nunito leading-[33.75px]">
                      Join our community of thoughtful gives
                    </p>
                  </div>

                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6 text-sm">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleStep1} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="relative">
                        <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                          First Name *
                        </label>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="John"
                          className="w-full h-[52px] px-4 pt-3 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-nunito text-base leading-6"
                          required
                        />
                      </div>

                      {/* <div className="relative">
                        <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Doe"
                          className="w-full h-[52px] px-4 pt-3 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-nunito text-base leading-6"
                          required
                        />
                      </div> */}

                      <div className="relative">
                        <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                          E-mail Address *
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your_email@example.com"
                          className="w-full h-[52px] px-4 pt-3 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-nunito text-base leading-6"
                          required
                        />
                      </div>
                    </div>


                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="relative">
                        <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                          Password *
                        </label>
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••"
                          className="w-full h-[52px] px-4 pt-3 pr-12 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-nunito text-base leading-6"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9D3567] hover:text-[#8B2F5C] transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>

                      <div className="relative">
                        <label className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10 text-sm font-lora font-medium text-[#313131]">
                          Confirm Password *
                        </label>
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••••"
                          className="w-full h-[52px] px-4 pt-3 pr-12 border border-[rgba(157,53,103,0.5)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] bg-white text-[#322D29] placeholder:text-[#999] font-nunito text-base leading-6"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9D3567] hover:text-[#8B2F5C] transition-colors"
                        >
                          {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>

                    <label className="flex items-start gap-3 cursor-pointer">
                      <div className="flex-shrink-0 mt-0.5">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all border-2 ${agreeTerms ? "bg-[#9D3567] border-[#9D3567]" : "border-[#E9EAEB] bg-white"
                          }`}>
                          {agreeTerms && (
                            <svg width="9" height="9" viewBox="0 0 9 9" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M1.5 4.5L3.35616 6.35616L7.3338 2.37868" stroke="white" strokeWidth="1.43862" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </div>
                        <input
                          type="checkbox"
                          checked={agreeTerms}
                          onChange={(e) => setAgreeTerms(e.target.checked)}
                          className="sr-only"
                        />
                      </div>
                      <span className="text-sm text-[#322D29] font-nunito leading-relaxed">
                        I agree to the{" "}
                        <a href="#" className="text-[#9D3567] font-medium hover:underline">
                          Terms and Conditions
                        </a>{" "}
                        and{" "}
                        <a href="#" className="text-[#9D3567] font-medium hover:underline">
                          Privacy Policy
                        </a>
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-[54px] bg-[#9D3567] text-white rounded-lg font-nunito font-semibold uppercase tracking-[1px] hover:bg-[#8B2F5C] transition-all flex items-center justify-center gap-2 text-base disabled:opacity-50"
                    >
                      {loading ? "Registering..." : "CONTINUE"}
                      {!loading && <ArrowRight className="w-5 h-5" />}
                    </button>
                  </form>

                  <div className="relative my-8">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[#E9EAEB]"></div>
                    </div>
                    <div className="relative flex justify-center">
                      <span className="px-3 bg-white text-sm text-[#322D29] font-nunito">
                        Or continue with
                      </span>
                    </div>
                  </div>
                  {/* 
                  <div className="grid grid-cols-2 gap-4">
                    <button className="h-[50px] px-6 border-2 border-[#E9EAEB] bg-white rounded-lg flex items-center justify-center gap-2.5 hover:bg-[#F8F8F8] transition-colors">
                      <svg width="27" height="27" viewBox="0 0 27 27" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M24.0405 11.2812H13.5V16.0312H19.3905C18.9155 18.5062 16.6905 20.2812 13.5 20.2812C9.79052 20.2812 6.75002 17.2407 6.75002 13.5312C6.75002 9.82173 9.79052 6.78123 13.5 6.78123C15.165 6.78123 16.665 7.40623 17.8155 8.43123L21.285 4.96173C19.1655 3.03123 16.4655 1.78123 13.5 1.78123C7.16552 1.78123 2.00002 6.94673 2.00002 13.2812C2.00002 19.6157 7.16552 24.7812 13.5 24.7812C19.485 24.7812 24.375 20.3062 24.375 13.5312C24.375 12.7557 24.255 12.0057 24.0405 11.2812Z" fill="#4285F4"/>
                      </svg>
                      <span className="text-sm text-[#322D29] font-nunito font-semibold">Google</span>
                    </button>
                    <button className="h-[50px] px-6 border-2 border-[#E9EAEB] bg-white rounded-lg flex items-center justify-center gap-1.5 hover:bg-[#F8F8F8] transition-colors">
                      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.9416 20.5171C22.6187 21.3095 22.2197 22.0652 21.7509 22.7723C21.1247 23.7139 20.6104 24.3645 20.2163 24.7267C19.604 25.3184 18.9463 25.6228 18.2431 25.64C17.7394 25.64 17.1306 25.489 16.4216 25.1821C15.7102 24.8764 15.0572 24.7267 14.459 24.7267C13.8327 24.7267 13.161 24.8764 12.4415 25.1821C11.7232 25.489 11.1424 25.6499 10.6981 25.6646C10.0252 25.6953 9.35236 25.3835 8.68182 24.7267C8.25384 24.3338 7.71858 23.6586 7.07603 22.7035C6.38799 21.6858 5.82241 20.5011 5.37927 19.1544C4.90464 17.6972 4.66675 16.2879 4.66675 14.9227C4.66675 13.36 4.98744 12.0108 5.62999 10.8814C6.11599 9.99435 6.81078 9.25405 7.64744 8.73177C8.47246 8.21084 9.41427 7.93035 10.3763 7.91907C10.9127 7.91907 11.6159 8.09339 12.487 8.43713C13.3581 8.78087 13.9179 8.9552 14.1616 8.9552C14.3458 8.9552 14.9651 8.75018 16.0193 8.34383C17.014 7.96695 17.8536 7.81104 18.5417 7.87242C20.4075 8.03078 21.8081 8.8042 22.7398 10.1988C21.0722 11.2632 20.2478 12.7523 20.2641 14.6637C20.2781 16.1528 20.7924 17.3915 21.7999 18.3749C22.2454 18.8236 22.7651 19.1827 23.3334 19.4343C23.2098 19.8112 23.0792 20.1709 22.9416 20.5171ZM18.6653 2.80104C18.6653 3.9673 18.2595 5.05744 17.4537 6.06533C16.4787 7.26351 15.3009 7.95713 14.024 7.84787C14.0073 7.70121 13.9991 7.55362 13.9995 7.40592C13.9995 6.28508 14.4613 5.08691 15.2858 4.10602C15.6963 3.61006 16.2187 3.19634 16.8519 2.86734C17.484 2.54324 18.081 2.364 18.6431 2.33331C18.6583 2.49045 18.6653 2.64636 18.6653 2.80104Z" fill="#383A3A"/>
                      </svg>
                      <span className="text-sm text-[#322D29] font-nunito font-semibold">Apple</span>
                    </button>
                  </div> */}

                  <div className="flex justify-center items-center gap-[21px]">
                    {/* Google Button */}
                    <button className="h-[50px] w-[223px] px-6 border-2 border-[#E9EAEB] bg-[#F8F8F8] rounded-[4px] flex items-center justify-center gap-2.5 hover:bg-[#EFEFEF] transition-colors">
                      <img
                        src="../public/google-logo.png"
                        alt="Google"
                        className="w-[27px] h-[27px] object-contain"
                      />
                      <span className="text-sm text-[#322D29] font-nunito font-semibold">
                        Google
                      </span>
                    </button>

                    {/* Apple Button */}
                    <button className="h-[50px] w-[223px] px-6 border-2 border-[#E9EAEB] bg-[#F8F8F8] rounded-[4px] flex items-center justify-center gap-2.5 hover:bg-[#EFEFEF] transition-colors">
                      <img
                        src="../public/apple-logo.png"
                        alt="Apple"
                        className="w-[28px] h-[28px] object-contain"
                      />
                      <span className="text-sm text-[#322D29] font-nunito font-semibold">
                        Apple
                      </span>
                    </button>
                  </div>




                  <p className="text-center text-sm text-[#322D29] mt-8 font-nunito">
                    Already have an account?{" "}
                    <Link
                      to="/login"
                      className="text-[#9D3567] font-semibold hover:underline"
                    >
                      Sign in
                    </Link>
                  </p>
                </>
              ) : step === 2 ? (
                <>
                  <div className="text-center mb-10 py-2.5 px-36 bg-gradient-to-r from-transparent via-[#F6F2F0] to-transparent">
                    <h1 className="text-[32px] font-lora font-semibold text-[#9D3567] leading-[55px]">
                      Verify Your Email
                    </h1>
                    <p className="text-base text-[#322D29] font-nunito leading-[33.75px]">
                      We sent a verification code to
                    </p>
                    <p className="text-base font-lora font-medium text-[#9D3567] leading-[55px]">
                      {email}
                    </p>
                  </div>

                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6 text-sm">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleStep2} className="space-y-5">
                    <div className="flex flex-col items-center gap-5">
                      <p className="text-sm text-[#322D29] font-nunito leading-[33.75px]">
                        Please check your inbox and enter the 6 - digit code
                      </p>

                      <div className="flex items-center gap-2.5">
                        {[0, 1, 2, 3, 4, 5].map((index) => (
                          <input
                            key={index}
                            ref={(el) => {
                              otpRefs.current[index] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={otp[index] || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (/^\d*$/.test(value)) {
                                const newOtp = otp.split("");
                                newOtp[index] = value;
                                setOtp(newOtp.join(""));

                                // Auto-focus next input
                                if (value && index < 5) {
                                  otpRefs.current[index + 1]?.focus();
                                }
                              }
                            }}
                            onPaste={(e) => {
                              e.preventDefault();
                              const pastedData = e.clipboardData.getData('text/plain').trim();

                              // Only process if pasted data contains 6 digits
                              if (/^\d{6}$/.test(pastedData)) {
                                setOtp(pastedData);
                                // Focus the last input after pasting
                                otpRefs.current[5]?.focus();
                              } else if (/^\d+$/.test(pastedData)) {
                                // If it's all digits but not exactly 6, take first 6
                                const digits = pastedData.slice(0, 6).padEnd(6, '');
                                setOtp(digits);
                                otpRefs.current[Math.min(5, digits.length - 1)]?.focus();
                              }
                            }}
                            onKeyDown={(e) => {
                              // Handle backspace to go to previous input
                              if (e.key === "Backspace") {
                                if (!otp[index] && index > 0) {
                                  otpRefs.current[index - 1]?.focus();
                                }
                              }
                            }}
                            className="w-[62px] h-[61px] border border-[#E9EAEB] bg-[#F8F8F8] rounded text-center text-xl font-nunito text-[#9D3567] focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567]"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5 mt-5">
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-[54px] bg-[#9D3567] text-white rounded font-semibold uppercase text-base tracking-wide hover:bg-[#8B2F5B] transition-all flex items-center justify-center gap-2 font-nunito disabled:opacity-50"
                      >
                        {loading ? "Verifying..." : "Verify Email"}
                        {!loading && <ArrowRight className="w-5 h-5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="w-full h-[54px] border border-[#9D3567] text-[#9D3567] rounded font-semibold uppercase text-base tracking-wide hover:bg-[#9D3567]/5 transition-all flex items-center justify-center gap-2 font-nunito"
                      >
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <g clipPath="url(#clip0_452_1609)">
                            <path d="M0.229142 10.553C0.229376 10.5532 0.229571 10.5535 0.229844 10.5538L4.31203 14.6163C4.61785 14.9206 5.1125 14.9195 5.41691 14.6136C5.72129 14.3078 5.72012 13.8131 5.4143 13.5088L2.67352 10.7813L19.2188 10.7813C19.6502 10.7813 20 10.4315 20 10C20 9.56852 19.6502 9.21875 19.2188 9.21875L2.67355 9.21875L5.41426 6.49125C5.72008 6.18688 5.72125 5.69223 5.41688 5.38641C5.11246 5.08051 4.61777 5.07946 4.31199 5.38375L0.229805 9.44625C0.229571 9.44649 0.229374 9.44676 0.229102 9.44699C-0.0768752 9.75239 -0.0758987 10.2486 0.229142 10.553Z" fill="#9D3567" />
                          </g>
                          <defs>
                            <clipPath id="clip0_452_1609">
                              <rect width="20" height="20" fill="white" transform="translate(20 20) rotate(-180)" />
                            </clipPath>
                          </defs>
                        </svg>
                        Back
                      </button>
                    </div>
                  </form>

                  <p className="text-center text-sm text-[#313131] mt-5 font-nunito">
                    Don't receive the code?{" "}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const otpResponse = await authAPI.requestOTP(email);
                          setError("");

                          // If in dev mode, show OTP in console and alert
                          if (otpResponse.dev_mode && otpResponse.otp_code) {
                            console.log(`[DEV MODE] OTP for ${email}: ${otpResponse.otp_code}`);
                            alert(`[DEV MODE] Your OTP is: ${otpResponse.otp_code}\n\n(Email is not configured, so OTP is shown here for development)`);
                          }
                        } catch (err: any) {
                          setError(err.message || "Failed to resend OTP");
                        }
                      }}
                      className="text-[#9D3567] font-semibold hover:underline"
                    >
                      Resend
                    </button>
                  </p>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
