import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { paymentsAPI, plansAPI } from "../services/api";
import { toast } from "sonner";

export default function Checkout() {
  const { user, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [plan, setPlan] = useState<any>(null);
  const [price, setPrice] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const type = searchParams.get("type"); // "subscription" or "one_time"
  const planId = searchParams.get("planId");
  const priceId = searchParams.get("priceId");

  useEffect(() => {
    if (isInitializing) return;

    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
      return;
    }

    if (!type || !planId || !priceId) {
      setError("Missing required parameters");
      setLoading(false);
      return;
    }

    const loadPlanData = async () => {
      try {
        setLoading(true);
        const planData = await plansAPI.getPlan(parseInt(planId));
        setPlan(planData);
        
        const priceData = planData.prices?.find((p: any) => p.id === parseInt(priceId));
        if (!priceData) {
          setError("Price not found");
          setLoading(false);
          return;
        }
        setPrice(priceData);
      } catch (err: any) {
        console.error("Error loading plan:", err);
        setError(err.message || "Failed to load plan");
        toast.error("Failed to load plan details");
      } finally {
        setLoading(false);
      }
    };

    loadPlanData();
  }, [user, isInitializing, navigate, type, planId, priceId]);

  const handleCheckout = async () => {
    if (!plan || !price) return;

    try {
      setProcessing(true);
      setError(null);

      const session = await paymentsAPI.createCheckoutSession({
        plan_id: plan.id,
        plan_price_id: price.id,
        type: type || "one_time",
      });

      // Redirect to Stripe Checkout
      window.location.href = session.url;
    } catch (err: any) {
      console.error("Error creating checkout session:", err);
      setError(err.message || "Failed to create checkout session");
      toast.error("Failed to start checkout process");
      setProcessing(false);
    }
  };

  if (isInitializing || loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-gradient-to-br from-[#9D3567] to-[#6F1536] text-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
              <p className="text-sm text-white">Loading...</p>
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!user) {
    return null;
  }

  if (error || !plan || !price) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-gradient-to-br from-[#9D3567] to-[#6F1536] text-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center max-w-md mx-auto px-4">
              <h1 className="text-2xl font-bold mb-4">Error</h1>
              <p className="mb-6">{error || "Plan or price not found"}</p>
              <button
                onClick={() => navigate("/plans")}
                className="bg-white text-[#9D3567] px-6 py-3 rounded font-semibold hover:bg-opacity-90"
              >
                Back to Plans
              </button>
            </div>
          </div>
        </main>
      </>
    );
  }

  const priceDollars = (price.price_cents / 100).toFixed(2);
  const billingPeriod = price.billing_period === "monthly" ? "month" : 
                       price.billing_period === "yearly" ? "year" : "one-time";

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

        <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-8">
          <div className="bg-white/10 backdrop-blur-sm border-2 border-white/30 rounded-2xl p-8 sm:p-12 text-white">
            <h1 className="text-3xl sm:text-4xl font-lora font-bold mb-8 text-center">
              Complete Your Purchase
            </h1>

            {/* Plan Summary */}
            <div className="bg-white/5 rounded-lg p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">{plan.name}</h2>
              {plan.description && (
                <p className="text-white/80 mb-4">{plan.description}</p>
              )}
              
              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-4xl font-bold">${priceDollars}</span>
                {type === "subscription" && (
                  <span className="text-white/80">/{billingPeriod}</span>
                )}
              </div>

              {price.ideas_included && (
                <p className="text-white/90">
                  <strong>{price.ideas_included} ideas included</strong>
                </p>
              )}

              {price.label && (
                <p className="text-white/80 text-sm mt-2">{price.label}</p>
              )}
            </div>

            {/* Payment Info */}
            <div className="bg-white/5 rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold mb-4">Payment Information</h3>
              <p className="text-white/80 text-sm mb-4">
                You will be redirected to Stripe's secure checkout page to complete your payment.
              </p>
              <div className="text-sm text-white/70">
                <p>Email: {user.email}</p>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-6">
                <p className="text-red-100">{error}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => navigate("/plans")}
                className="flex-1 bg-white/10 border-2 border-white/30 text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/20 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleCheckout}
                disabled={processing}
                className="flex-1 bg-[#FFC886] text-[#9D3567] px-6 py-3 rounded-lg font-semibold hover:bg-[#FFB566] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Proceed to Payment"
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

