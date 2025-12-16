import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { plansAPI } from "../services/api";

function PricingSection() {
  const [activeTab, setActiveTab] = useState<"alacarte" | "subscription">(
    "alacarte",
  );
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const { user, setUser } = useAppContext();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPlans = async () => {
      try {
        setLoading(true);
        setError(null);
        const fetchedPlans = await plansAPI.getPlans({ is_active: true });
        console.log("Fetched plans from API:", fetchedPlans);
        setPlans(fetchedPlans || []);
      } catch (err: any) {
        const errorMessage = err.message || "Failed to load plans";
        setError(errorMessage);
        console.error("Error loading plans:", err);
        setPlans([]);
      } finally {
        setLoading(false);
      }
    };
    loadPlans();
  }, []);

  // Transform API plans to UI format
  const subscriptionPlans = plans
    .filter((plan: any) => plan.type === "subscription")
    .map((plan: any, index: number) => {
      const monthlyPrice = plan.prices?.find(
        (p: any) => p.billing_period === "monthly" && p.is_active,
      );
      const yearlyPrice = plan.prices?.find(
        (p: any) => p.billing_period === "yearly" && p.is_active,
      );

      return {
        id: String(plan.id),
        name: plan.name,
        priceMonthly: monthlyPrice ? monthlyPrice.price_cents / 100 : 0,
        priceAnnual: yearlyPrice ? yearlyPrice.price_cents / 100 : null,
        price: monthlyPrice ? monthlyPrice.price_cents / 100 : 0,
        period: "month",
        savings:
          yearlyPrice && monthlyPrice
            ? Math.round(
              (1 - yearlyPrice.price_cents / 12 / monthlyPrice.price_cents) *
              100,
            )
            : null,
        popular: index === 1, // Make middle plan popular
        features:
          plan.features?.map((f: any) => f.label || f.feature_key) || [],
        limit: plan.limits?.recipients_limit || 999,
        tier: plan.code?.toLowerCase() || ("free" as const),
        planData: plan,
      };
    })
    .sort((a: any, b: any) => {
      // Sort by price, free first
      if (a.price === 0) return -1;
      if (b.price === 0) return 1;
      return a.price - b.price;
    });

  // Check if any plan has yearly pricing
  const hasYearlyPricing = subscriptionPlans.some(
    (plan) => plan.priceAnnual !== null,
  );

  const alacartePlans = plans.filter((plan: any) => plan.type === "one_time");
  const alacarteOptions = alacartePlans
    .flatMap(
      (plan: any) =>
        plan.prices
          ?.filter((p: any) => p.is_active)
          .map((price: any) => {
            // For A LA CARTE, use ideas_total (bundle size) or fallback to ideas_included for backward compatibility
            const bundleSize = price.ideas_total || price.ideas_included || 0;
            return {
              ideas: `${bundleSize} Ideas`,
              price: `$${(price.price_cents / 100).toFixed(2)}`,
              priceCents: price.price_cents,
              planId: plan.id,
              planName: plan.name,
              priceId: price.id,
              label: price.label || `${bundleSize} Ideas`,
            };
          }) || [],
    )
    .sort((a: any, b: any) => {
      const aIdeas = parseInt(a.ideas) || 0;
      const bIdeas = parseInt(b.ideas) || 0;
      return aIdeas - bIdeas;
    });

  const handleSelectPlan = (plan: (typeof subscriptionPlans)[0]) => {
    if (user) {
      // User is logged in - go to checkout directly
      const selectedPrice =
        billing === "annual" && plan.priceAnnual !== null
          ? plan.planData.prices?.find(
            (p: any) => p.billing_period === "yearly" && p.is_active,
          )
          : plan.planData.prices?.find(
            (p: any) => p.billing_period === "monthly" && p.is_active,
          );

      if (selectedPrice) {
        navigate(
          `/checkout?type=subscription&planId=${plan.planData.id}&priceId=${selectedPrice.id}&billing=${billing}`,
        );
      } else {
        navigate("/dashboard");
      }
    } else {
      // User not logged in - redirect to register with plan info
      const selectedPrice =
        billing === "annual" && plan.priceAnnual !== null
          ? plan.planData.prices?.find(
            (p: any) => p.billing_period === "yearly" && p.is_active,
          )
          : plan.planData.prices?.find(
            (p: any) => p.billing_period === "monthly" && p.is_active,
          );

      if (selectedPrice) {
        navigate(
          `/register?type=subscription&planId=${plan.planData.id}&priceId=${selectedPrice.id}&billing=${billing}`,
        );
      } else {
        navigate("/register");
      }
    }
  };

  const handleSelectAlaCarte = () => {
    if (user) {
      navigate("/dashboard");
    } else {
      navigate("/register");
    }
  };

  return (
    <section className="min-h-screen relative overflow-hidden py-16 sm:py-24 liner-gradient choose-your-plan-section">
      {/* Background Image */}
      {/* <img
        src="https://api.builder.io/api/v1/image/assets/TEMP/b4276ac0f4bec44f2df6b54ed077db3c060ef33a?width=3844"
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      /> */}

      <div className="relative z-10 max-w-[1450px] mx-auto">
        {/* Header */}
        <div className="text-center mb-12 sm:mb-16 space-y-6">
          <h1 className="text-3xl sm:text-[38px] font-larken font-bold text-white uppercase leading-tight sm:leading-[45px] max-w-[711px] mx-auto">
            Choose Your Plan, Start Stress-Free Gifting
          </h1>
          <p className="text-base sm:text-xl font-nunito text-white leading-7 max-w-[785px] mx-auto">
            Whether you're managing a few special occasions or a whole family
            calendar, there's a plan that fits your style.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex rounded-md overflow-hidden">
            <button
              onClick={() => setActiveTab("alacarte")}
              className={`plan-btn-right text-sm sm:text-base font-bold font uppercase tracking-wide transition-all ${activeTab === "alacarte"
                ? "bg-[#FFC886] text-[#9D3567]"
                : "bg-transparent text-[#FFC886] border border-[#FFC886]"
                } rounded-l-md`}
            >
              A La Carte
            </button>
            <button
              onClick={() => setActiveTab("subscription")}
              className={`plan-btn-left text-sm sm:text-base font-bold uppercase tracking-wide transition-all ${activeTab === "subscription"
                ? "bg-[#FFC886] text-[#9D3567]"
                : "bg-transparent text-[#FFC886] border border-[#FFC886]"
                } rounded-r-md`}
            >
              Subscription Plan
            </button>
          </div>
        </div>

        {/* A La Carte Content */}
        {activeTab === "alacarte" && (
          <div className="flex justify-center">
            <div className="w-full max-w-[468px] bg-transparent border-[1.5px] border-white rounded-[20px] p-8 sm:p-12 individual-plan-card">
              <div className="space-y-20">
                {/* Pricing List */}
                <div className="space-y-8">
                  <h3 className="text-lg font-bold uppercase tracking-wider text-white mb-6">
                    A La Carte
                  </h3>

                  <div className="space-y-5">
                    {loading ? (
                      <div className="text-center text-white py-8">
                        Loading plans...
                      </div>
                    ) : alacarteOptions.length > 0 ? (
                      alacarteOptions.map((option, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between"
                        >
                          <span className="text-base font-larken text-[#FFC886]">
                            {option.ideas}
                          </span>
                          <div className="flex items-baseline gap-1">
                            <span className="text-[32px] font-bold font-larken text-[#FFC886]">
                              {option.price.split(".")[0]}
                            </span>
                            <span className="text-[32px] font-larken text-[#FFC886] font-bold">
                              .{option.price.split(".")[1]}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center text-white/80 py-8">
                        No A La Carte plans available
                      </div>
                    )}
                  </div>
                </div>

                {/* CTA Button */}
                <button
                  onClick={handleSelectAlaCarte}
                  className="La-carte-plan-card w-full bg-white text-[#9D3567] text-base font-bold uppercase tracking-wider py-4 px-9 rounded transition-all hover:bg-opacity-90 hover:shadow-lg"
                >
                  Select A La Carte
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Subscription Plan Content */}
        {activeTab === "subscription" && (
          <div className="space-y-12">
            {/* Billing Toggle - Only show if yearly pricing exists */}
            {hasYearlyPricing && (
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-xl p-1.5 border border-white/20 shadow-lg">
                  <button
                    onClick={() => setBilling("monthly")}
                    className={`px-6 sm:px-8 py-3 rounded-lg font-semibold transition-all duration-300 ${billing === "monthly"
                      ? "bg-[#FFC886] text-[#9D3567] shadow-lg"
                      : "text-white hover:text-white/80"
                      }`}
                  >
                    Monthly
                  </button>
                  <button
                    onClick={() => setBilling("annual")}
                    className={`px-6 sm:px-8 py-3 rounded-lg font-semibold transition-all duration-300 relative ${billing === "annual"
                      ? "bg-[#FFC886] text-[#9D3567] shadow-lg"
                      : "text-white hover:text-white/80"
                      }`}
                  >
                    Annual
                    {billing === "annual" && (
                      <span className="absolute -top-3 -right-3 bg-green-600 text-white text-xs px-3 py-1.5 rounded-full shadow-lg font-semibold">
                        Save 17%
                      </span>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Plans Grid */}
            {loading ? (
              <div className="text-center text-white py-12">
                Loading plans...
              </div>
            ) : error ? (
              <div className="text-center text-white py-12">
                <p className="mb-4">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="py-2 bg-white/20 text-white rounded hover:bg-white/30"
                >
                  Retry
                </button>
              </div>
            ) : subscriptionPlans.length === 0 ? (
              <div className="text-center text-white py-12">
                No plans available
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto subcription-plans-grid">
                {subscriptionPlans.map((plan) => {
                  // Only use annual price if it exists and billing is set to annual
                  const price =
                    billing === "annual" && plan.priceAnnual !== null
                      ? plan.priceAnnual
                      : plan.priceMonthly || plan.price;

                  return (
                    <div
                      key={plan.id}
                      className={`rounded-2xl transition-all duration-500 group ${plan.popular
                        ? " text-[#9D3567] shadow-2xl scale-100 border-2 border-[#FFFFFF]"
                        : "bg-white/10 backdrop-blur-sm border-2 border-white hover:shadow-xl hover:border-white/50 text-white"
                        }`}
                    >
                      {/* {plan.popular && (
                        <div className="text-center py-3 px-6 bg-[#9D3567] text-white rounded-t-2xl font-semibold text-sm uppercase tracking-wider flex items-center justify-center gap-2">
                          Most Curated
                        </div>
                      )} */}

                      <div className="p-8 sm:p-10 individual-plan-card">
                        <h3
                          className={`text-[18px] font-cormorant font-semibold mb-4 ${plan.popular ? "text-[#FFFFFF]" : "text-white"
                            }`}
                        >
                          {plan.name}
                        </h3>

                        <div className="mb-8">
                          <span
                            className={`text-5xl sm:text-6xl font-bold ${plan.popular ? "text-[#FFC886]" : "text-[#FFC886]"
                              }`}
                          >
                            {price === 0 ? "$0" : `$${price}`}
                          </span>
                          <span
                            className={`${plan.popular
                              ? "text-[#FFC886]/80"
                              : "text-[#FFC886]/80"
                              } font-light`}
                          >
                            {price === 0
                              ? "/always"
                              : `/${billing === "monthly" ? "month" : "year"}`}
                          </span>
                        </div>

                        {plan.savings && billing === "annual" && (
                          <div
                            className={`${plan.popular
                              ? "bg-[#FFFFFF]/20 border border-[#FFFFFF]"
                              : "bg-green-600/20 border border-green-400 text-green-100"
                              } px-4 py-3 rounded-lg text-sm font-semibold mb-8 text-center`}
                          >
                            Save {plan.savings}% vs monthly
                          </div>
                        )}

                        <ul className="space-y-4 mb-10">
                          {plan.features.map((feature, idx) => (
                            <li
                              key={idx}
                              className={`flex items-center gap-3 text-sm font-light ${plan.popular
                                ? "text-white/90"
                                : "text-white/90"
                                }`}
                            >
                              <Check
                                className={`w-5 h-5 flex-shrink-0 ${plan.popular
                                  ? "text-[#9D3567]"
                                  : "text-[#FFFFFF]"
                                  }`}
                              />
                              {feature}
                            </li>
                          ))}
                        </ul>

                        <button
                          onClick={() => handleSelectPlan(plan)}
                          className={`w-full py-3.5 rounded-lg font-semibold transition-all text-center block btn-plans ${plan.popular
                            ? "bg-[#FFFFFF] text-[#9D3567] hover:shadow-lg hover:scale-105"
                            : "border-2 border-[#FFFFFF] text-[#9D3567] hover:bg-[#FFC886]/10 hover:border-white"
                            }`}
                        >
                          Select kind regards
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default function Index() {
  return (
    <>
      <Header />
      <main className="overflow-hidden">
        {/* Hero Section */}
        <section className="relative bg-white h-[874px] flex items-center">
          <img
            src="../../public/banner-background.jpg"
            alt="Hero background"
            className="absolute inset-0 w-full h-full object-cover"
          />

          <div className="relative z-10 w-full max-w-[1920px] mx-auto">
            <div className="max-w-[538px] ml-0 lg:ml-[240px] flex flex-col gap-10 banner-text-section">
              <h1 className="text-[56px] font-larken font-bold leading-[67px]">
                <span className="text-burgundy-500">Gifting </span> <br />
                <span className="text-navy-500">
                  where thoughtful meets effortless
                </span>
              </h1>

              <p className="text-[20px] font-nunito leading-[30px] text-navy-500">
                Every relationship is unique — your gifts should capture that.
                With Regards transforms thoughtful intention into beautifully
                curated recommendations that feel personal, inspired, and a
                little bit brilliant. Because the best gifts don’t just check a
                box, they hit home.
              </p>

              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center banner-btn-right bg-burgundy-500 text-white rounded font-nunito font-bold uppercase text-base tracking-wide shadow-[0_10px_20px_0_rgba(183,50,105,0.20)] hover:shadow-xl hover:bg-burgundy-600 transition-all duration-300"
                >
                  Begin Your Journey
                </Link>
                <Link
                  to="/plans"
                  className="inline-flex items-center justify-center banner-btn-left border border-burgundy-500 text-burgundy-500 rounded font-nunito font-bold uppercase text-base tracking-wide hover:bg-burgundy-50 transition-all duration-300"
                >
                  Explore Plans
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Why Choose With Regards */}
        <section className="py-24 bg-white Why_Choose_With_Regards_section">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col items-center gap-4 mb-16">
              <div className="flex items-center justify-center gap-8 mb-2 relative w-full max-w-[815px]">
                <div className="relative w-[116px] h-[54px] flex-shrink-0 hidden md:block">
                  <img
                    src="../../public/with-regards-before-image.png"
                    alt=""
                    className="absolute inset-0 w-[116px] h-[54px] object-contain why_choose_with_regards-before-image"
                  />
                  {/* <div className="absolute w-[113px] h-10 bg-burgundy-500 left-[-17px] top-[2px]"></div> */}
                </div>

                <h2 className="text-[38px] font-lora font-bold text-burgundy-500 uppercase leading-[45px] text-center flex-shrink-0">
                  why choose with regards
                </h2>

                <div className="relative w-[116px] h-[54px] flex-shrink-0 hidden md:block">
                  <img
                    src="../../public/with-regards-after-image.png"
                    alt=""
                    className="absolute inset-0 w-[116px] h-[54px] object-contain why_choose_with_regards-before-image"
                  />
                  {/* <div className="absolute w-[113px] h-10 bg-burgundy-500 left-[20px] top-[2px]"></div> */}
                </div>
              </div>

              <p className="text-[18px] font-nunito text-brown-400 text-center leading-[23px] max-w-[627px]">
                We blend insight, personalization, and intention so every gift
                feels genuine, not obligatory.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-9 max-w-[1388px] mx-auto">
              <div className="w-full max-w-[320px] mx-auto">
                <div
                  className="relative h-60 rounded-t-md overflow-hidden bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url('../../public/TAILORED-SUGGESTIONS.png')",
                  }}
                >
                  {/* <img
                    src="../../public/TAILORED-SUGGESTIONS.png"
                    alt=""
                    className="absolute left-[-2px] top-[-26px] w-[324px] h-[266px]"
                  /> */}
                </div>
                <div className="bg-[#F7F7F7] rounded-b-lg relative">
                  <div className="absolute left-1/2 -translate-x-1/2 top-[-44px] flex flex-col items-center gap-5 w-[271px]">
                    <div
                      className="w-[88px] h-[88px] rounded-full bg-burgundy-500 flex items-center justify-center"
                      style={{
                        boxShadow:
                          "0 4px 4px 0 rgba(255, 213, 231, 0.54) inset",
                      }}
                    >
                      <svg
                        width="88"
                        height="88"
                        viewBox="0 0 88 88"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g filter="url(#filter0_i_320_2955)">
                          <rect width="88" height="88" rx="44" fill="#9D3567" />
                          <path
                            d="M27.0606 47.8112C26.7388 47.8112 26.4706 47.6483 26.3097 47.3223L20.6775 33.7412C20.0338 32.2201 20.7848 30.4274 22.2867 29.7755C23.7886 29.1236 25.5587 29.8842 26.2024 31.4053L31.4591 44.0085C31.6201 44.4431 31.4591 44.8777 31.03 45.095C30.6009 45.258 30.1718 45.095 29.9572 44.6604L24.7005 32.0028C24.3786 31.2966 23.574 30.9707 22.8767 31.2423C22.1794 31.5139 21.8576 32.3831 22.1258 33.0893L27.758 46.6704C27.9189 47.105 27.758 47.5396 27.3288 47.7569C27.2752 47.7569 27.1679 47.8112 27.0606 47.8112Z"
                            fill="white"
                          />
                          <path
                            d="M30.7084 45.095C30.3866 45.095 30.1184 44.9321 29.9575 44.6061L23.5207 29.0693C23.1988 28.3088 23.1988 27.4939 23.5207 26.7334C23.8425 25.9728 24.3789 25.3753 25.1299 25.1036C26.6318 24.4518 28.4019 25.2123 29.0456 26.7334L35.1606 41.5096C35.3215 41.9442 35.1606 42.3788 34.7315 42.5961C34.3023 42.7591 33.8732 42.5961 33.6587 42.1615L27.5437 27.3309C27.2755 26.6247 26.4172 26.2988 25.7199 26.5704C25.3981 26.7334 25.1299 27.005 24.969 27.3309C24.808 27.6569 24.808 28.0372 24.969 28.4174L31.4058 43.9542C31.5667 44.3888 31.4058 44.8234 30.9766 45.0407C30.923 45.095 30.8157 45.095 30.7084 45.095Z"
                            fill="white"
                          />
                          <path
                            d="M34.356 42.5959C34.0342 42.5959 33.766 42.4329 33.605 42.107L28.7238 30.2643C28.402 29.5037 28.402 28.6889 28.7238 27.9283C29.0456 27.1678 29.582 26.5702 30.333 26.2986C31.8349 25.6467 33.605 26.4072 34.2487 27.9283L39.3982 40.2056C39.5591 40.6402 39.3982 41.0748 38.9691 41.2921C38.5399 41.4551 38.1108 41.2921 37.8963 40.8575L32.7468 28.5802C32.425 27.874 31.6204 27.5481 30.923 27.8197C30.6012 27.9827 30.333 28.2543 30.1721 28.5802C30.0112 28.9062 30.0112 29.2864 30.1721 29.6667L35.0533 41.5094C35.2143 41.944 35.0533 42.3786 34.6242 42.5959C34.5706 42.5959 34.4633 42.5959 34.356 42.5959Z"
                            fill="white"
                          />
                          <path
                            d="M37.4134 63.185C31.6202 63.185 27.0072 58.6218 24.9689 53.6782C23.0915 49.8755 21.5359 47.4853 19.873 45.8555C18.7466 44.769 18.8539 43.7369 19.3903 43.1393C20.4631 41.8899 23.2524 42.1615 25.1298 43.6282C26.0417 44.3888 26.9535 45.3666 27.7045 46.5618C27.9727 46.942 27.8654 47.4309 27.4899 47.7026C27.1145 47.9742 26.6317 47.8655 26.3635 47.4853C25.5053 46.1815 24.7007 45.4209 24.1106 44.9863C23.0378 44.1172 21.8041 43.9542 21.1068 44.0628C20.7313 44.1172 20.624 44.2258 20.5704 44.2801C20.5704 44.2801 20.624 44.4431 20.9458 44.769C22.7696 46.5618 24.4325 49.0607 26.4171 53.135C28.5627 58.3501 33.7658 63.0764 40.149 61.2837C41.49 60.9034 43.1528 59.3823 43.2065 58.5131C43.2065 58.0785 43.582 57.6983 44.0647 57.7526C44.4938 57.7526 44.8693 58.1328 44.8157 58.6218C44.762 60.3601 42.5092 62.3702 40.6318 62.9134C39.5053 63.022 38.4325 63.185 37.4134 63.185Z"
                            fill="white"
                          />
                          <path
                            d="M44.0109 47.3767C43.6891 47.3767 43.3672 47.1594 43.26 46.8878C41.5971 42.6505 41.1144 38.6848 40.7389 35.8056C40.578 34.3932 40.3634 32.8178 40.0952 32.4375C39.6661 32.2745 39.5588 32.3832 39.4515 32.4375C38.3787 33.4697 38.8078 38.7935 39.3442 40.0429C39.5052 40.4775 39.3442 40.9121 38.9151 41.1294C38.486 41.2924 38.0569 41.1294 37.8423 40.6948C37.5205 39.9343 37.2523 37.9786 37.1986 36.2402C37.145 33.7413 37.5205 32.0572 38.3251 31.2424C38.7006 30.8621 39.5052 30.3732 40.7925 30.9707C41.758 31.4053 41.9726 32.9264 42.2944 35.5883C42.6699 38.4132 43.1527 42.2702 44.7082 46.2902C44.8692 46.7248 44.6546 47.1594 44.2791 47.3224C44.2255 47.3767 44.1182 47.3767 44.0109 47.3767Z"
                            fill="white"
                          />
                          <path
                            d="M60.9613 47.8112C60.8541 47.8112 60.7468 47.8112 60.6395 47.7568C60.2104 47.5939 60.0495 47.105 60.2104 46.6704L65.8426 33.0893C66.1108 32.383 65.7889 31.5682 65.0916 31.2422C64.7698 31.0793 64.3943 31.0793 64.0188 31.2422C63.697 31.4052 63.4288 31.6768 63.2679 32.0028L58.0111 44.606C57.8502 45.0406 57.3674 45.2036 56.9383 45.0406C56.5092 44.8777 56.3483 44.3887 56.5092 43.9541L61.7659 31.3509C62.0878 30.5903 62.6242 30.0471 63.3751 29.7211C64.1261 29.3952 64.9307 29.3952 65.6817 29.7211C67.1836 30.373 67.9345 32.1657 67.2909 33.6868L61.7123 47.3222C61.605 47.5939 61.2832 47.8112 60.9613 47.8112Z"
                            fill="white"
                          />
                          <path
                            d="M57.3139 45.095C57.2066 45.095 57.0993 45.095 56.992 45.0407C56.5629 44.8777 56.402 44.3888 56.5629 43.9542L62.9997 28.4174C63.1606 28.0915 63.1606 27.7112 62.9997 27.331C62.8388 26.9507 62.5706 26.7334 62.2488 26.5704C61.5514 26.2988 60.7468 26.6247 60.425 27.331L54.3637 42.1072C54.2028 42.5418 53.72 42.7048 53.2909 42.5418C52.8617 42.3788 52.7008 41.8899 52.8617 41.4553L59.0304 26.6791C59.674 25.158 61.4442 24.3974 62.9461 25.0493C63.697 25.3753 64.2334 25.9728 64.5553 26.6791C64.8771 27.3853 64.8771 28.2545 64.5553 29.015L58.1185 44.5518C57.9576 44.9321 57.6357 45.095 57.3139 45.095Z"
                            fill="white"
                          />
                          <path
                            d="M53.6663 42.5961C53.559 42.5961 53.4517 42.5961 53.3445 42.5418C52.9153 42.3788 52.7544 41.8899 52.9153 41.4553L57.7966 29.6126C58.0648 28.9064 57.7429 28.0915 57.0456 27.7655C56.7238 27.6026 56.3483 27.6026 55.9728 27.7655C55.651 27.9285 55.3828 28.2001 55.2219 28.5261L50.0724 40.8034C49.9115 41.238 49.4287 41.401 48.9996 41.238C48.5705 41.075 48.4096 40.5861 48.5705 40.1515L53.7199 27.8742C54.0418 27.1137 54.5782 26.5704 55.3291 26.2445C56.0801 25.9185 56.8847 25.9185 57.6357 26.2445C59.1376 26.8964 59.8885 28.6891 59.2449 30.2101L54.3636 42.0529C54.2563 42.4331 53.9345 42.5961 53.6663 42.5961Z"
                            fill="white"
                          />
                          <path
                            d="M50.6086 63.185C49.5895 63.185 48.5167 63.0221 47.3902 62.7504C45.5128 62.2072 43.2599 60.2515 43.2063 58.4588C43.2063 58.0242 43.5281 57.644 43.9573 57.5896C44.3864 57.5896 44.7619 57.9156 44.8155 58.3502C44.8691 59.2194 46.4783 60.7404 47.873 61.1207C54.2562 62.9134 59.4592 58.1872 61.6048 53.0264C63.5895 48.952 65.2524 46.4531 67.0761 44.6604C67.4516 44.3345 67.4516 44.1172 67.4516 44.1172C67.4516 44.1172 67.2907 44.0085 66.9152 43.9542C66.2179 43.8456 64.9842 44.0085 63.9114 44.8777C63.375 45.3123 62.5167 46.1272 61.6585 47.3766C61.3903 47.7569 60.9075 47.8656 60.532 47.5939C60.1566 47.3223 60.0493 46.8334 60.3175 46.4531C61.0684 45.3123 61.9803 44.2801 62.8922 43.5196C64.7696 41.9985 67.6125 41.7812 68.6317 42.9764C69.1145 43.5739 69.2754 44.6061 68.1489 45.6926C66.4325 47.3766 64.9305 49.7126 62.9995 53.5696C61.0148 58.6218 56.4554 63.185 50.6086 63.185Z"
                            fill="white"
                          />
                          <path
                            d="M44.0109 47.3767C43.9036 47.3767 43.7963 47.3767 43.6891 47.3224C43.2599 47.1594 43.099 46.6705 43.2599 46.2902C44.8155 42.2702 45.2983 38.4132 45.6737 35.5883C45.9956 32.9264 46.2101 31.4597 47.1757 30.9708C48.463 30.3732 49.2676 30.9164 49.6431 31.2424C50.4477 32.0572 50.8768 33.7413 50.7696 36.2402C50.7159 37.9786 50.4477 39.9343 50.1259 40.6948C49.965 41.1294 49.4822 41.2924 49.0531 41.1294C48.624 40.9665 48.463 40.4775 48.6239 40.0429C49.1603 38.7935 49.5895 33.4697 48.5167 32.4375C48.463 32.3832 48.3021 32.2202 47.873 32.4375C47.6048 32.8178 47.4439 34.3932 47.2293 35.8056C46.8538 38.6848 46.3711 42.6505 44.7082 46.8878C44.6546 47.2138 44.3327 47.3767 44.0109 47.3767Z"
                            fill="white"
                          />
                          <path
                            d="M44.0109 59.2194C43.7427 59.2194 43.5282 59.1108 43.3136 58.9478C43.3136 58.9478 41.8117 57.7527 39.9879 56.7205C37.1986 55.0908 33.9802 52.7005 33.9802 48.5175C33.9802 46.9421 34.5166 45.584 35.4821 44.5518C36.5013 43.5197 37.9496 42.9764 39.4515 42.9764C40.4707 42.9764 41.4898 43.2481 42.3481 43.737C43.6354 44.4432 44.3328 45.4754 44.7619 46.1816C44.9764 46.5619 44.8155 47.0508 44.44 47.2681C44.0646 47.4854 43.5818 47.3224 43.3672 46.9421C43.099 46.3989 42.509 45.6383 41.5971 45.1494C40.9534 44.8235 40.2561 44.6062 39.4515 44.6062C38.3251 44.6062 37.3059 44.9864 36.6086 45.747C35.9113 46.4532 35.5894 47.3767 35.5894 48.5175C35.5894 51.8856 38.3787 53.95 40.7925 55.3081C42.4554 56.2859 43.85 57.3181 44.2255 57.5897C44.601 57.644 44.8692 57.97 44.8692 58.4046C44.8155 58.8392 44.44 59.2194 44.0109 59.2194Z"
                            fill="white"
                          />
                          <path
                            d="M44.0109 59.2194C43.5818 59.2194 43.2063 58.8392 43.2063 58.4046C43.2063 58.0243 43.4745 57.6984 43.85 57.5897C44.2255 57.2638 45.6201 56.2859 47.2829 55.3081C49.6967 53.8956 52.486 51.8856 52.486 48.5175C52.486 47.3767 52.1106 46.3989 51.4669 45.747C50.7696 45.0408 49.7504 44.6062 48.6239 44.6062C47.873 44.6062 47.122 44.7691 46.4783 45.1494C45.5665 45.6383 45.0301 46.3989 44.7082 46.9421C44.4937 47.3224 44.0109 47.4854 43.6354 47.2681C43.2599 47.0508 43.099 46.5619 43.3136 46.1816C43.6891 45.421 44.44 44.4432 45.7274 43.737C46.5856 43.2481 47.6048 42.9764 48.6239 42.9764C50.1795 42.9764 51.6278 43.574 52.5933 44.5518C53.5588 45.5297 54.0952 46.9421 54.0952 48.5175C54.0952 52.7548 50.8768 55.1451 48.0875 56.7205C46.2638 57.7527 44.8155 58.8935 44.7619 58.9478C44.4937 59.1108 44.2791 59.2194 44.0109 59.2194Z"
                            fill="white"
                          />
                        </g>
                        <defs>
                          <filter
                            id="filter0_i_320_2955"
                            x="0"
                            y="0"
                            width="88"
                            height="92"
                            filterUnits="userSpaceOnUse"
                            colorInterpolationFilters="sRGB"
                          >
                            <feFlood
                              floodOpacity="0"
                              result="BackgroundImageFix"
                            />
                            <feBlend
                              mode="normal"
                              in="SourceGraphic"
                              in2="BackgroundImageFix"
                              result="shape"
                            />
                            <feColorMatrix
                              in="SourceAlpha"
                              type="matrix"
                              values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                              result="hardAlpha"
                            />
                            <feOffset dy="4" />
                            <feGaussianBlur stdDeviation="2" />
                            <feComposite
                              in2="hardAlpha"
                              operator="arithmetic"
                              k2="-1"
                              k3="1"
                            />
                            <feColorMatrix
                              type="matrix"
                              values="0 0 0 0 1 0 0 0 0 0.836635 0 0 0 0 0.904192 0 0 0 0.54 0"
                            />
                            <feBlend
                              mode="normal"
                              in2="shape"
                              result="effect1_innerShadow_320_2955"
                            />
                          </filter>
                        </defs>
                      </svg>
                    </div>
                    <div className="flex flex-col items-center gap-5 text-center">
                      <h3 className="font-nunito font-bold text-[18px] text-navy-500 uppercase leading-6">
                        TAILORED SUGGESTIONS
                      </h3>
                      <p className="text-[14px] text-black leading-[21px] font-nunito max-w-[253px]">
                        Every recommendation is carefully curated to match your
                        recipient's personality, preferences, and occasion.
                      </p>
                    </div>
                  </div>
                  <div className="h-[189px]"></div>
                </div>
              </div>

              <div className="w-full max-w-[320px] mx-auto ">
                <div
                  className="relative h-60 rounded-t-md overflow-hidden bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url('../../public/Effortless-Experience.png')",
                  }}
                >
                  {/* <img
                    src="../../public/Effortless-Experience.png"
                    alt="Effortless-Experience"
                    className="absolute left-[-2px] top-[-26px] w-[324px] h-[266px]"
                  /> */}
                </div>
                <div className="bg-[#F7F7F7] rounded-b-lg relative">
                  <div className="absolute left-1/2 -translate-x-1/2 top-[-44px] flex flex-col items-center gap-5 w-[271px]">
                    <div
                      className="w-[88px] h-[88px] rounded-full bg-burgundy-500 flex items-center justify-center"
                      style={{
                        boxShadow:
                          "0 4px 4px 0 rgba(255, 213, 231, 0.54) inset",
                      }}
                    >
                      <svg
                        width="46"
                        height="46"
                        viewBox="0 0 46 46"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g clipPath="url(#clip0_320_2981)">
                          <path
                            d="M45.1016 12.3977H42.8413C43.5072 11.2623 43.7341 9.79201 43.5163 8.00151C43.1732 5.17988 42.0599 3.38525 40.2076 2.66767C36.1385 1.09136 29.9667 5.52542 26.9121 8.05344C26.0416 7.23739 24.7057 6.79024 23 6.79024C21.2943 6.79024 19.9584 7.23739 19.0879 8.05344C16.0368 5.52811 9.86242 1.09046 5.79205 2.66785C3.94001 3.38552 2.82693 5.18006 2.48382 8.00151C2.26604 9.79192 2.49289 11.2623 3.15882 12.3977H0.898438C0.40232 12.3977 0 12.8001 0 13.2962V20.4836C0 20.9797 0.40232 21.382 0.898438 21.382H2.33594V42.7647C2.33594 43.2608 2.73826 43.6631 3.23438 43.6631H42.7656C43.2617 43.6631 43.6641 43.2608 43.6641 42.7647V21.382H45.1016C45.5977 21.382 46 20.9797 46 20.4836V13.2962C46 12.8001 45.5977 12.3977 45.1016 12.3977ZM39.5586 4.34334C40.7442 4.80262 41.4757 6.10644 41.7326 8.21848C42.052 10.8457 41.195 11.871 40.4532 12.3978H29.8814C31.4869 11.5984 33.5809 10.698 35.5405 10.1937C36.0211 10.07 36.3103 9.58024 36.1866 9.09967C36.063 8.61919 35.5737 8.32989 35.0926 8.45351C32.595 9.09626 29.8766 10.3349 28.0452 11.3216C28.0578 11.1881 28.0641 11.0555 28.0641 10.9242C28.0641 10.4432 27.9986 9.99811 27.8719 9.59237C31.8116 6.29259 36.819 3.28157 39.5586 4.34334ZM18.957 19.5852V14.1946H27.043V19.5852H18.957ZM25.2461 21.382V41.8662H20.7539V21.382H25.2461ZM23 8.58711C25.1681 8.58711 26.2673 9.37342 26.2673 10.9241C26.2673 11.3941 26.1274 11.9062 25.8683 12.3977H20.1317C19.8726 11.9061 19.7327 11.3939 19.7327 10.9241C19.7327 9.37342 20.8319 8.58711 23 8.58711ZM4.26749 8.21848C4.52426 6.10653 5.25568 4.8028 6.44126 4.34334C9.1805 3.28193 14.1893 6.2934 18.128 9.59228C18.0011 9.99811 17.9357 10.4431 17.9357 10.9241C17.9357 11.0554 17.9421 11.188 17.9546 11.3215C16.1231 10.3348 13.4047 9.09617 10.9072 8.45342C10.4268 8.32989 9.93681 8.6191 9.81318 9.09958C9.68956 9.58006 9.97886 10.0699 10.4593 10.1936C12.4189 10.6979 14.5128 11.5983 16.1184 12.3977H5.54686C4.80511 11.8709 3.948 10.8456 4.26749 8.21848ZM1.79688 14.1946H17.1602V19.5852H1.79688V14.1946ZM4.13281 21.382H18.957V41.8662H4.13281V21.382ZM41.8672 41.8662H27.043V21.382H41.8672V41.8662ZM44.2031 19.5852H28.8398V14.1946H44.2031V19.5852Z"
                            fill="white"
                          />
                        </g>
                        <defs>
                          <clipPath id="clip0_320_2981">
                            <rect width="46" height="46" fill="white" />
                          </clipPath>
                        </defs>
                      </svg>
                    </div>
                    <div className="flex flex-col items-center gap-5 text-center">
                      <h3 className="font-nunito font-bold text-[18px] text-navy-500 uppercase leading-6">
                        Effortless Experience
                      </h3>
                      <p className="text-[14px] text-black leading-[21px] font-nunito max-w-[253px]">
                        Finding the right gift no longer needs hours of
                        searching — we simplify the process with precision and
                        heart.
                      </p>
                    </div>
                  </div>
                  <div className="h-[189px]"></div>
                </div>
              </div>

              <div className="w-full max-w-[320px] mx-auto">
                <div
                  className="relative h-60 rounded-t-md overflow-hidden bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url('../../public/Emotionally-Meaningful.png')",
                  }}
                >
                  {/* <img
                    src="../../public/Emotionally-Meaningful.png"
                    alt="Emotionally-Meaningful"
                    className="absolute left-[-20px] top-0 w-[360px] h-60"
                  /> */}
                </div>
                <div className="bg-[#F7F7F7] rounded-b-lg relative">
                  <div className="absolute left-1/2 -translate-x-1/2 top-[-44px] flex flex-col items-center gap-5 w-[271px]">
                    <div
                      className="w-[88px] h-[88px] rounded-full bg-burgundy-500 flex items-center justify-center"
                      style={{
                        boxShadow:
                          "0 4px 4px 0 rgba(255, 213, 231, 0.54) inset",
                      }}
                    >
                      <svg
                        width="50"
                        height="50"
                        viewBox="0 0 50 50"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g clipPath="url(#clip0_320_2993)">
                          <path
                            d="M25 50C11.2156 50 0 38.7844 0 25C0 11.2156 11.2156 0 25 0C38.7844 0 50 11.2156 50 25C50 38.7844 38.7844 50 25 50ZM25 3.125C12.9375 3.125 3.125 12.9375 3.125 25C3.125 37.0625 12.9375 46.875 25 46.875C37.0625 46.875 46.875 37.0625 46.875 25C46.875 12.9375 37.0625 3.125 25 3.125ZM25 37.5C14.6172 37.5 12.6594 31.9797 12.5797 31.7437C12.3062 30.925 12.7484 30.0391 13.5672 29.7672C14.3797 29.4953 15.25 29.9281 15.5328 30.7234C15.6156 30.9297 17.1141 34.375 25 34.375C32.9547 34.375 34.4078 30.8703 34.4688 30.7203C34.775 29.9312 35.6625 29.5125 36.4609 29.7984C37.2594 30.0875 37.6875 30.9391 37.4188 31.7437C37.3406 31.9797 35.3828 37.5 25 37.5ZM37.5 25C36.6453 25 35.9516 24.3141 35.9375 23.4625C35.9156 22.9812 35.6422 21.875 33.5938 21.875C31.3625 21.875 31.25 23.1766 31.25 23.4375C31.25 24.3 30.5516 25 29.6875 25C28.8234 25 28.125 24.3 28.125 23.4375C28.125 21.5531 29.5812 18.75 33.5938 18.75C37.6063 18.75 39.0625 21.5531 39.0625 23.4375C39.0625 24.3 38.3641 25 37.5 25ZM20.3125 25C19.4578 25 18.7641 24.3141 18.75 23.4625C18.7281 22.9812 18.4547 21.875 16.4062 21.875C14.175 21.875 14.0625 23.1766 14.0625 23.4375C14.0625 24.3 13.3625 25 12.5 25C11.6375 25 10.9375 24.3 10.9375 23.4375C10.9375 21.5531 12.3938 18.75 16.4062 18.75C20.4188 18.75 21.875 21.5531 21.875 23.4375C21.875 24.3 21.175 25 20.3125 25Z"
                            fill="white"
                          />
                        </g>
                        <defs>
                          <clipPath id="clip0_320_2993">
                            <rect width="50" height="50" fill="white" />
                          </clipPath>
                        </defs>
                      </svg>
                    </div>
                    <div className="flex flex-col items-center gap-5 text-center">
                      <h3 className="font-nunito font-bold text-[18px] text-navy-500 uppercase leading-6">
                        Emotionally Meaningful
                      </h3>
                      <p className="text-[14px] text-black leading-[21px] font-nunito max-w-[253px]">
                        Each idea reflects genuine understanding, turning gifts
                        into lasting memories.
                      </p>
                    </div>
                  </div>
                  <div className="h-[189px]"></div>
                </div>
              </div>

              <div className="w-full max-w-[320px] mx-auto">
                <div
                  className="relative h-60 rounded-t-md overflow-hidden bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url('../../public/For-Every-Occasion.png')",
                  }}
                >
                  {/* <img
                    src="../../public/For-Every-Occasion.png"
                    alt=""
                    className="absolute left-[-73px] top-0 w-[428px] h-60"
                  /> */}
                </div>
                <div className="bg-[#F7F7F7] rounded-b-lg relative">
                  <div className="absolute left-1/2 -translate-x-1/2 top-[-44px] flex flex-col items-center gap-5 w-[271px]">
                    <div
                      className="w-[88px] h-[88px] rounded-full bg-burgundy-500 flex items-center justify-center"
                      style={{
                        boxShadow:
                          "0 4px 4px 0 rgba(255, 213, 231, 0.54) inset",
                      }}
                    >
                      <svg
                        width="49"
                        height="48"
                        viewBox="0 0 49 48"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g clipPath="url(#clip0_320_3005)">
                          <path
                            d="M28.4564 20.5561C25.8774 18.0298 23.2291 15.8601 20.9995 14.4468C18.2552 12.7073 16.5356 12.3298 15.5878 13.258C15.4066 13.4355 15.2745 13.641 15.1912 13.8757L0.419384 46.6831C0.260096 47.0369 0.338639 47.45 0.617177 47.724C0.800698 47.9044 1.04629 48 1.2959 48C1.42521 48 1.55557 47.9744 1.67903 47.9216L35.2855 33.5459C35.5208 33.4641 35.7279 33.3371 35.9067 33.162C36.8544 32.2335 36.4687 30.549 34.693 27.8608C33.2504 25.6767 31.0355 23.0825 28.4564 20.5561ZM26.0341 35.4557L23.5124 32.9855C23.1383 32.6191 22.5318 32.6191 22.1577 32.9855C21.7837 33.3519 21.7837 33.946 22.1577 34.3125L24.1482 36.2624L14.7356 40.2887L8.25188 33.9374L12.3909 24.7449L16.7393 29.0046C16.9264 29.1879 17.1715 29.2794 17.4166 29.2794C17.6617 29.2794 17.9069 29.1879 18.0939 29.0046C18.4679 28.6382 18.4679 28.0441 18.0939 27.6776L13.22 22.9031L15.8737 17.0095C16.1233 17.4843 16.4318 17.9996 16.8013 18.5591C18.2441 20.7432 20.4589 23.3374 23.038 25.8638C25.6169 28.3902 28.2651 30.5598 30.4949 31.9732C31.0612 32.3322 31.5834 32.6325 32.0647 32.8759L26.0341 35.4557ZM27.1018 21.8831C29.3788 24.1137 31.3885 26.429 32.7606 28.4025C34.0845 30.3067 34.4389 31.3562 34.4858 31.7702C34.0631 31.7242 32.9917 31.3771 31.0479 30.0803C29.0332 28.7362 26.6697 26.7676 24.3926 24.5369C22.1156 22.3063 20.1058 19.991 18.7337 18.0175C17.4099 16.1133 17.0555 15.0638 17.0086 14.6498C17.4313 14.6958 18.5027 15.043 20.4464 16.3397C22.4613 17.6838 24.8247 19.6524 27.1018 21.8831ZM7.42268 35.779L12.8499 41.0954L3.16329 45.239L7.42268 35.779Z"
                            fill="white"
                          />
                          <path
                            d="M40.146 9.96486C40.026 9.28414 40.0202 9.05773 40.2133 8.86847C40.4065 8.67913 40.6376 8.68476 41.3327 8.80233C42.0794 8.92862 43.2081 9.11947 44.1324 8.21374C44.5064 7.84734 44.5063 7.25321 44.1323 6.88681C43.7583 6.52051 43.1517 6.52041 42.7777 6.88691C42.5844 7.07607 42.3532 7.07053 41.6584 6.95306C40.9116 6.82676 39.7829 6.6361 38.8586 7.54164C37.9343 8.44728 38.1292 9.55277 38.2582 10.2843C38.3782 10.965 38.3839 11.1914 38.1907 11.3807C37.9977 11.5699 37.7668 11.5645 37.0716 11.4468C36.325 11.3206 35.1964 11.1297 34.272 12.0352C33.3476 12.9407 33.5427 14.0462 33.6717 14.7777C33.7918 15.4583 33.7974 15.6847 33.6044 15.8739C33.4112 16.0631 33.1801 16.0575 32.4854 15.9399C31.7388 15.8136 30.6103 15.6226 29.6858 16.5283C29.3117 16.8947 29.3118 17.4888 29.6858 17.8552C29.8728 18.0383 30.1179 18.1299 30.363 18.1299C30.6081 18.1299 30.8533 18.0383 31.0403 17.855C31.2334 17.6659 31.4644 17.6716 32.1594 17.789C32.9061 17.9154 34.0346 18.1064 34.959 17.2007C35.8833 16.2952 35.6883 15.1896 35.5594 14.4581C35.4393 13.7776 35.4336 13.5511 35.6265 13.362C35.8196 13.1729 36.0508 13.1784 36.7456 13.296C37.4925 13.4224 38.6209 13.6132 39.5452 12.7076C40.4699 11.8019 40.275 10.6964 40.146 9.96486Z"
                            fill="white"
                          />
                          <path
                            d="M21.1653 10.9846C21.3524 11.1679 21.5975 11.2595 21.8426 11.2595C22.0877 11.2595 22.3329 11.1678 22.5199 10.9846C24.902 8.65085 24.902 4.85351 22.5199 2.51971C22.146 2.15331 21.5395 2.15321 21.1653 2.51971C20.7913 2.88611 20.7912 3.48014 21.1653 3.84663C22.8006 5.44876 22.8006 8.05569 21.1653 9.65782C20.7913 10.0242 20.7913 10.6183 21.1653 10.9846Z"
                            fill="white"
                          />
                          <path
                            d="M43.3473 27.8721C41.7154 27.8721 40.181 28.4947 39.0271 29.6253C38.6531 29.9918 38.6531 30.5858 39.0272 30.9523C39.4011 31.3186 40.0077 31.3186 40.3818 30.9522C41.174 30.1761 42.2271 29.7486 43.3474 29.7486C44.4677 29.7486 45.5208 30.176 46.313 30.9522C46.5 31.1354 46.7452 31.227 46.9903 31.227C47.2354 31.227 47.4806 31.1354 47.6675 30.9523C48.0417 30.5859 48.0417 29.9918 47.6676 29.6253C46.5135 28.4947 44.9793 27.8721 43.3473 27.8721Z"
                            fill="white"
                          />
                          <path
                            d="M46.2299 4.69143C46.7589 4.69143 47.1877 4.27127 47.1877 3.75314L47.1876 0.938286C47.1876 0.420165 46.7587 0 46.2298 0C45.7008 0 45.272 0.420165 45.272 0.938286L45.2721 3.75314C45.2721 4.27136 45.7009 4.69143 46.2299 4.69143Z"
                            fill="white"
                          />
                          <path
                            d="M29.13 6.57574H30.08V7.50643C30.08 8.02465 30.5089 8.44472 31.038 8.44472C31.5669 8.44472 31.9957 8.02455 31.9957 7.50643V6.57574H32.9457C33.4747 6.57574 33.9035 6.15558 33.9035 5.63746C33.9035 5.11934 33.4746 4.69917 32.9457 4.69917H31.9956V3.76849C31.9956 3.25027 31.5667 2.8302 31.0377 2.8302C30.5088 2.8302 30.0799 3.25036 30.0799 3.76849V4.69917H29.13C28.6009 4.69917 28.1721 5.11934 28.1721 5.63746C28.1721 6.15558 28.601 6.57574 29.13 6.57574Z"
                            fill="white"
                          />
                          <path
                            d="M47.704 13.2299L44.8305 13.23C44.3016 13.23 43.8728 13.6501 43.8728 14.1682C43.8728 14.6864 44.3017 15.1065 44.8307 15.1065L47.7042 15.1064C48.2332 15.1064 48.662 14.6863 48.662 14.1681C48.662 13.65 48.2331 13.2298 47.704 13.2299Z"
                            fill="white"
                          />
                          <path
                            d="M41.4782 24.677C43.0627 24.677 44.3517 23.4142 44.3517 21.8621C44.3517 20.31 43.0627 19.0472 41.4782 19.0472C39.8938 19.0472 38.6047 20.31 38.6047 21.8621C38.6047 23.4142 39.8938 24.677 41.4782 24.677ZM41.4782 20.9238C42.0064 20.9238 42.4361 21.3447 42.4361 21.8621C42.4361 22.3795 42.0064 22.8004 41.4782 22.8004C40.9501 22.8004 40.5204 22.3795 40.5204 21.8621C40.5204 21.3447 40.9501 20.9238 41.4782 20.9238Z"
                            fill="white"
                          />
                          <path
                            d="M20.126 30.0568C19.5971 30.0568 19.1682 30.4768 19.1682 30.995C19.1682 31.5133 19.5971 31.9333 20.126 31.9333H20.127C20.6559 31.9333 21.0844 31.5133 21.0844 30.995C21.0844 30.4768 20.6551 30.0568 20.126 30.0568Z"
                            fill="white"
                          />
                          <path
                            d="M41.5738 33.8009C41.0449 33.8009 40.616 34.221 40.616 34.7392C40.616 35.2574 41.0449 35.6775 41.5738 35.6775H41.5748C42.1037 35.6775 42.5321 35.2574 42.5321 34.7392C42.5321 34.221 42.1027 33.8009 41.5738 33.8009Z"
                            fill="white"
                          />
                          <path
                            d="M47.3209 18.7657C46.792 18.7657 46.363 19.1858 46.363 19.704C46.363 20.2222 46.792 20.6423 47.3209 20.6423H47.3218C47.8507 20.6423 48.2792 20.2222 48.2792 19.704C48.2792 19.1858 47.8498 18.7657 47.3209 18.7657Z"
                            fill="white"
                          />
                          <path
                            d="M34.837 21.6464C34.3081 21.6464 33.8792 22.0664 33.8792 22.5846C33.8792 23.1029 34.3081 23.5229 34.837 23.5229H34.8379C35.3669 23.5229 35.7953 23.1029 35.7953 22.5846C35.7953 22.0664 35.366 21.6464 34.837 21.6464Z"
                            fill="white"
                          />
                          <path
                            d="M27.1195 12.2915C26.5905 12.2915 26.1616 12.7116 26.1616 13.2298C26.1616 13.748 26.5905 14.1681 27.1195 14.1681H27.1204C27.6493 14.1681 28.0778 13.748 28.0778 13.2298C28.0778 12.7116 27.6484 12.2915 27.1195 12.2915Z"
                            fill="white"
                          />
                          <path
                            d="M38.7093 1.03149C38.1804 1.03149 37.7515 1.45156 37.7515 1.96978C37.7515 2.488 38.1804 2.90807 38.7093 2.90807H38.7103C39.2392 2.90807 39.6676 2.488 39.6676 1.96978C39.6676 1.45156 39.2382 1.03149 38.7093 1.03149Z"
                            fill="white"
                          />
                          <path
                            d="M16.6702 5.62976C16.1413 5.62976 15.7124 6.04983 15.7124 6.56805C15.7124 7.08626 16.1413 7.50633 16.6702 7.50633H16.6712C17.2001 7.50633 17.6285 7.08626 17.6285 6.56805C17.6285 6.04983 17.1992 5.62976 16.6702 5.62976Z"
                            fill="white"
                          />
                        </g>
                        <defs>
                          <clipPath id="clip0_320_3005">
                            <rect width="49" height="48" fill="white" />
                          </clipPath>
                        </defs>
                      </svg>
                    </div>
                    <div className="flex flex-col items-center gap-5 text-center">
                      <h3 className="font-nunito font-bold text-[18px] text-navy-500 uppercase leading-6">
                        For Every Occasion
                      </h3>
                      <p className="text-[14px] text-black leading-[21px] font-nunito max-w-[253px]">
                        Whether it's a birthday, anniversary, or a spontaneous
                        gesture, we help you find the right way to say you care.
                      </p>
                    </div>
                  </div>
                  <div className="h-[189px]"></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* The With Regards Journey */}
        <section className="relative With-Regards-Journey">
          {/* Top decoration with bow and line */}
          {/* <div className="relative w-full">
            <div className="absolute w-full h-0.5 bg-burgundy-500 top-6"></div>
            <div className="relative h-16 flex items-center justify-start pl-16">
              <img
                src="../../public/The-With-Regards-Journey-before-bg-small.png" 
                alt=""
                className="w-24 h-16 object-contain"
              />
            </div>
          </div> */}

          {/* Decorative background element */}
          <div className="absolute left-0 top-8 w-96 h-96 opacity-40 pointer-events-none overflow-hidden">
            <img
              src="https://api.builder.io/api/v1/image/assets/TEMP/25805b85ee9b7ab1a9bb9121e0ef8891b372b99b?width=3186"
              alt=""
              className="w-full h-full object-cover"
            />
          </div>

          <div className="mx-auto relative z-10">
            <div className="grid lg:grid-cols-2 gap-12 items-start">
              <div className="relative The-With-Regards-Journey-right-main">
                <div className="absolute left-0 top-20 w-0.5 h-80 bg-gray-300">
                  <div className="absolute left-0 top-0 w-0.5 h-40 bg-burgundy-500"></div>
                </div>

                <div className="relative">
                  <h2 className="text-[38px] font-lora font-bold text-burgundy-500 uppercase leading-[45px] mb-16">
                    The With Regards
                    <br />
                    Journey
                  </h2>

                  <div className="pl-8 space-y-6">
                    <div className="flex flex-col gap-4">
                      <h3 className="text-[22px] font-lora font-bold text-burgundy-500 capitalize leading-[28.8px]">
                        Discover
                      </h3>
                      <p className="text-[18px] font-nunito text-brown-400 leading-[28.8px]">
                        Start by sharing what makes them them. We'll do the rest
                        — turning insight into intuition, and intuition into
                        "wow, that's perfect!"
                      </p>
                    </div>

                    <h3 className="text-[22px] font-lora text-navy-500 capitalize leading-[28.8px]">
                      Personalize
                    </h3>

                    <h3 className="text-[22px] font-lora text-navy-500 capitalize leading-[28.8px]">
                      Present
                    </h3>

                    <h3 className="text-[22px] font-lora text-navy-500 capitalize leading-[28.8px]">
                      Celebrate
                    </h3>
                  </div>
                </div>
              </div>

              <div className="relative">
                <img
                  src="../../public/The-With-Regards-Journey-right-img.png"
                  alt="Journey illustration"
                  className="w-full h-auto object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <PricingSection />

        {/* App Download Section */}
        <section
          className="relative overflow-hidden"
          style={{ height: "742px" }}
        >
          <img
            src="../../public/app-section-bg.png"
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />

          <div className="max-w-7xl mx-auto relative z-10 h-full flex items-center justify-end">
            <div className="flex flex-col gap-8 max-w-md">
              <h2 className="text-[50px] font-lora font-bold text-burgundy-500 leading-[55px]">
                Download
                <br />
                our app today!
              </h2>
              <p className="text-xl font-nunito text-brown-400 leading-[33.75px]">
                An easier way to send a smile, manage your orders and account,
                all in one place.
              </p>
              {/* <div className="flex items-center gap-4">
                <img
                  src="https://api.builder.io/api/v1/image/assets/TEMP/28d01a31d8f46d7f4a813a78437ec9464843f827?width=376"
                  alt="Download on App Store"
                  className="h-[72px] w-auto"
                />
                <img
                  src="https://api.builder.io/api/v1/image/assets/TEMP/c106df1d35b3f54f70571732096adb2f1d0bbe0b?width=342"
                  alt="Get it on Google Play"
                  className="h-[51px] w-auto"
                />  */}
              <div className="flex gap-3 App_btns">
                <Link
                  to="/"
                  aria-label="Sign In"
                  className="
      w-[171px] h-[51px]
      bg-[url('../public/app-store.png')]
      bg-no-repeat bg-center bg-contain
      hover:scale-105
      transition-transform duration-300
    "
                />

                <Link
                  to="/"
                  aria-label="Begin"
                  className="
     w-[171px] h-[51px]
      bg-[url('../public/google-play.png')]
      bg-no-repeat bg-center bg-contain
      hover:scale-105
      transition-transform duration-300
    "
                />
              </div>

            </div>
          </div>
          {/* </div> */}
          {/* </div> */}
        </section>
      </main >
      <Footer />
    </>
  );
}
