import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ArrowRight, Sparkles } from "lucide-react";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { plansAPI } from "../services/api";

export default function Plans() {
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
        const fetchedPlans = await plansAPI.getPlans({ is_active: true });
        setPlans(fetchedPlans);
      } catch (err: any) {
        setError(err.message || "Failed to load plans");
        console.error("Error loading plans:", err);
      } finally {
        setLoading(false);
      }
    };
    loadPlans();
  }, []);

  // Transform API plans to UI format
  const subscriptionPlans = plans
    .filter((plan) => plan.type === "subscription")
    .map((plan, index) => {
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
        tier: plan.code.toLowerCase() as any,
        planData: plan,
      };
    });

  // Check if any plan has yearly pricing
  const hasYearlyPricing = subscriptionPlans.some(
    (plan) => plan.priceAnnual !== null,
  );

  const alacartePlans = plans.filter((plan) => plan.type === "one_time");
  const alacarteOptions = alacartePlans
    .flatMap(
      (plan) =>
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
    .sort((a, b) => {
      const aIdeas = parseInt(a.ideas) || 0;
      const bIdeas = parseInt(b.ideas) || 0;
      return aIdeas - bIdeas;
    });

  const [selectedAlaCarte, setSelectedAlaCarte] = useState<any>(null);

  const handleSelectPlan = (plan: any) => {
    if (user) {
      setUser({
        ...user,
        subscriptionTier: plan.tier,
        recipientLimit: plan.limit,
      });
      navigate("/dashboard");
    } else {
      navigate("/register");
    }
  };

  const handleSelectAlaCarte = async (option: any) => {
    if (!user) {
      navigate("/register");
      return;
    }

    // Navigate to payment/checkout
    navigate(
      `/checkout?type=one_time&planId=${option.planId}&priceId=${option.priceId}`,
    );
  };

  return (
    <>
      <Header />
      <main className="min-h-screen relative overflow-hidden py-16 sm:py-24">
        {/* Background Image */}
        <img
          src="https://api.builder.io/api/v1/image/assets/TEMP/b4276ac0f4bec44f2df6b54ed077db3c060ef33a?width=3844"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div className="relative z-10 max-w-[1450px] mx-auto px-4 sm:px-8">
          {/* Header */}
          <div className="text-center mb-12 sm:mb-16 space-y-6">
            <h1 className="text-3xl sm:text-[38px] font-lora font-bold text-white uppercase leading-tight sm:leading-[45px] max-w-[711px] mx-auto">
              Choose Your Plan, Start Stress-Free Gifting
            </h1>
            <p className="text-base sm:text-xl font-nunito text-white leading-7 max-w-[785px] mx-auto px-4">
              Whether you're managing a few special occasions or a whole family
              calendar, there's a plan that fits your style.
            </p>
          </div>

          {/* Tabs */}
          <div className="flex justify-center mb-12">
            <div className="inline-flex rounded-md overflow-hidden">
              <button
                onClick={() => setActiveTab("alacarte")}
                className={`px-6 sm:px-8 py-4 text-sm sm:text-base font-bold uppercase tracking-wide transition-all ${
                  activeTab === "alacarte"
                    ? "bg-[#FFC886] text-[#9D3567]"
                    : "bg-transparent text-[#FFC886] border border-[#FFC886]"
                } rounded-l-md`}
              >
                A La Carte
              </button>
              <button
                onClick={() => setActiveTab("subscription")}
                className={`px-6 sm:px-8 py-4 text-sm sm:text-base font-bold uppercase tracking-wide transition-all ${
                  activeTab === "subscription"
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
                        alacarteOptions.map((option, index) => {
                          const isSelected =
                            selectedAlaCarte?.priceId === option.priceId;
                          return (
                            <div
                              key={index}
                              onClick={() => setSelectedAlaCarte(option)}
                              className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all ${
                                isSelected
                                  ? "bg-white/20 border-2 border-[#FFC886]"
                                  : "bg-white/5 border-2 border-transparent hover:bg-white/10"
                              }`}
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
                          );
                        })
                      ) : (
                        <div className="text-center text-white/80 py-8">
                          No A La Carte plans available
                        </div>
                      )}
                    </div>
                  </div>

                  {/* CTA Button */}
                  <button
                    onClick={() =>
                      selectedAlaCarte && handleSelectAlaCarte(selectedAlaCarte)
                    }
                    disabled={!selectedAlaCarte}
                    className="w-full bg-white text-[#9D3567] text-base font-bold uppercase tracking-wider py-4 px-9 rounded transition-all hover:bg-opacity-90 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {selectedAlaCarte
                      ? "Continue to Payment"
                      : "Select an Option"}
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
                      className={`px-6 sm:px-8 py-3 rounded-lg font-semibold transition-all duration-300 ${
                        billing === "monthly"
                          ? "bg-[#FFC886] text-[#9D3567] shadow-lg"
                          : "text-white hover:text-white/80"
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      onClick={() => setBilling("annual")}
                      className={`px-6 sm:px-8 py-3 rounded-lg font-semibold transition-all duration-300 relative ${
                        billing === "annual"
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
              ) : subscriptionPlans.length > 0 ? (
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
                        className={`rounded-2xl transition-all duration-500 group ${
                          plan.popular
                            ? "bg-gradient-to-br from-[#FFC886] to-[#FFB566] text-[#9D3567] shadow-2xl hover:shadow-[0_0_40px_rgba(255,200,134,0.5)] scale-100 border-2 border-[#FFC886]"
                            : "bg-white/10 backdrop-blur-sm border-2 border-white/30 hover:shadow-xl hover:border-white/50 text-white"
                        }`}
                      >
                        {plan.popular && (
                          <div className="text-center py-3 px-6 bg-[#9D3567] text-white rounded-t-2xl font-semibold text-sm uppercase tracking-wider flex items-center justify-center gap-2">
                            <Sparkles className="w-4 h-4" />
                            Most Curated
                          </div>
                        )}

                        <div className="p-8 sm:p-10 individual-plan-card">
                          <h3
                            className={`text-2xl sm:text-3xl font-cormorant font-semibold mb-4 ${
                              plan.popular ? "text-[#9D3567]" : "text-white"
                            }`}
                          >
                            {plan.name}
                          </h3>

                          <div className="mb-8">
                            <span
                              className={`text-5xl sm:text-6xl font-bold ${
                                plan.popular ? "text-[#9D3567]" : "text-white"
                              }`}
                            >
                              {plan.id === "free" ? "$0" : `$${price}`}
                            </span>
                            <span
                              className={`${
                                plan.popular
                                  ? "text-[#9D3567]/80"
                                  : "text-white/80"
                              } font-light`}
                            >
                              {plan.id === "free"
                                ? "/always"
                                : `/${billing === "monthly" ? "month" : "year"}`}
                            </span>
                          </div>

                          {plan.savings && billing === "annual" && (
                            <div
                              className={`${
                                plan.popular
                                  ? "bg-[#9D3567]/20 border border-[#9D3567]"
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
                                className={`flex items-center gap-3 text-sm font-light ${
                                  plan.popular
                                    ? "text-[#9D3567]/90"
                                    : "text-white/90"
                                }`}
                              >
                                <Check
                                  className={`w-5 h-5 flex-shrink-0 ${
                                    plan.popular
                                      ? "text-[#9D3567]"
                                      : "text-[#FFC886]"
                                  }`}
                                />
                                {feature}
                              </li>
                            ))}
                          </ul>

                          <button
                            onClick={() => {
                              const selectedPrice =
                                billing === "annual" &&
                                plan.priceAnnual !== null
                                  ? plan.planData.prices?.find(
                                      (p: any) =>
                                        p.billing_period === "yearly" &&
                                        p.is_active,
                                    )
                                  : plan.planData.prices?.find(
                                      (p: any) =>
                                        p.billing_period === "monthly" &&
                                        p.is_active,
                                    );

                              if (user && selectedPrice) {
                                navigate(
                                  `/checkout?type=subscription&planId=${plan.planData.id}&priceId=${selectedPrice.id}&billing=${billing}`,
                                );
                              } else if (user) {
                                navigate("/dashboard");
                              } else {
                                navigate("/register");
                              }
                            }}
                            className={`w-full py-3.5 rounded-lg font-semibold transition-all text-center block ${
                              plan.popular
                                ? "bg-[#9D3567] text-white hover:shadow-lg hover:scale-105"
                                : "border-2 border-[#FFC886] text-[#FFC886] hover:bg-[#FFC886]/10 hover:border-white"
                            }`}
                          >
                            Begin
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-white py-12">
                  No subscription plans available
                </div>
              )}

              {/* Guarantee Section */}
              <div className="mt-16 bg-white/10 backdrop-blur-sm border-2 border-white/30 rounded-2xl p-8 text-center shadow-xl max-w-[954px] mx-auto">
                <h3 className="text-2xl font-cormorant font-semibold text-white mb-2">
                  30-Day Satisfaction Guarantee
                </h3>
                <p className="text-white/90 font-light">
                  Not delighted with your plan? We'll refund your subscription
                  within 30 days, no questions asked.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
