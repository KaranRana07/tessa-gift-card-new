import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Check } from "lucide-react";
import { paymentsAPI, plansAPI } from "../services/api";

export default function ActivePlansDisplay() {
  const navigate = useNavigate();
  const [activePlan, setActivePlan] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadActivePlan = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Get user's purchases
        const purchases = await paymentsAPI.getPurchases();
        
        // Filter for active subscriptions (matching Profile.tsx logic)
        const activeSubscriptions = purchases.filter(
          (p: any) =>
            p.type === 'subscription' &&
            (p.status === 'active' || p.status === 'pending') &&
            (p.subscription_status === 'active' || p.subscription_status === 'trialing' || !p.subscription_status)
        );
        
        if (activeSubscriptions.length === 0) {
          setActivePlan(null);
          return;
        }
        
        // Get the first active subscription
        const subscription = activeSubscriptions[0];
        
        // Fetch the full plan details to get features
        const planDetails = await plansAPI.getPlan(subscription.plan_id);
        
        // Combine subscription and plan data
        setActivePlan({
          ...subscription,
          plan: planDetails,
        });
      } catch (err: any) {
        console.error("Error loading active plan:", err);
        setError("Failed to load active plan");
        setActivePlan(null);
      } finally {
        setLoading(false);
      }
    };
    loadActivePlan();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-[#9D3567]" />
          <h3 className="text-lg font-lora font-semibold text-[#322D29]">
            Active Plans
          </h3>
        </div>
        <div className="text-center py-4">
          <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-[#9D3567]"></div>
        </div>
      </div>
    );
  }

  if (error || !activePlan) {
    return (
      <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-[#9D3567]" />
          <h3 className="text-lg font-lora font-semibold text-[#322D29]">
            Active Plans
          </h3>
        </div>
        <p className="text-sm text-[#999] text-center py-2">
          {error || "No active subscription"}
        </p>
        <button
          onClick={() => navigate("/plans")}
          className="mt-4 w-full px-4 py-2 bg-[#9D3567] text-white rounded-lg text-sm font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
        >
          Browse Plans
        </button>
      </div>
    );
  }

  const plan = activePlan.plan;
  const planPrice = activePlan.plan_price;
  const price = planPrice ? planPrice.price_cents / 100 : 0;
  const features = plan.features?.slice(0, 3) || [];
  const recipientsLimit = plan.limits?.recipients_limit;

  return (
    <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#9D3567]" />
          <h3 className="text-lg font-lora font-semibold text-[#322D29]">
            Active Plans
          </h3>
        </div>
        <button
          onClick={() => navigate("/purchases")}
          className="px-4 py-2 bg-[#9D3567] text-white rounded-lg text-sm font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
        >
          View All
        </button>
      </div>

      <div className="p-4 bg-[#FBF9F8] rounded-lg border border-[#E4E5EB]">
        <div className="mb-3">
          <h4 className="text-base font-lora font-semibold text-[#9D3567] mb-1">
            {plan.name}
          </h4>
          <p className="text-sm font-hellix text-[#322D29]">
            {price > 0 
              ? `$${price.toFixed(2)}/${planPrice?.billing_period === 'yearly' ? 'year' : 'month'}` 
              : 'Free'}
          </p>
        </div>
        
        {features.length > 0 && (
          <div className="mt-3 space-y-1">
            {features.map((feature: any, idx: number) => (
              <div key={idx} className="flex items-center gap-2 text-xs text-[#322D29]">
                <Check className="w-3 h-3 text-[#9D3567] flex-shrink-0" />
                <span className="font-hellix">
                  {feature.label || feature.feature_key || 'Feature'}
                </span>
              </div>
            ))}
            {recipientsLimit && (
              <div className="flex items-center gap-2 text-xs text-[#322D29]">
                <Check className="w-3 h-3 text-[#9D3567] flex-shrink-0" />
                <span className="font-hellix">
                  Up to {recipientsLimit} recipients
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

