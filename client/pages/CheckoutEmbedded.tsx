import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Loader2 } from "lucide-react";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { paymentsAPI, plansAPI } from "../services/api";
import { toast } from "sonner";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from "@stripe/react-stripe-js";
import { Skeleton } from "../components/ui/skeleton";

// Stripe Elements wrapper component
function CheckoutForm({ 
  clientSecret, 
  paymentIntentId, 
  setupIntentId, 
  customerId,
  plan, 
  price, 
  type,
  onSuccess 
}: {
  clientSecret: string;
  paymentIntentId?: string;
  setupIntentId?: string;
  customerId?: string;
  plan: any;
  price: any;
  type: string;
  onSuccess: (purchase: any) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    // Check if PaymentElement is mounted
    const paymentElement = elements.getElement('payment');
    if (!paymentElement) {
      setError("Payment form is not ready. Please wait a moment and try again.");
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      if (type === "subscription" && setupIntentId) {
        // Handle subscription
        const { error: submitError } = await elements.submit();
        if (submitError) {
          setError(submitError.message || "Payment form validation failed");
          setProcessing(false);
          return;
        }

        const { error: confirmError, paymentMethod } = await stripe.confirmSetup({
          elements,
          confirmParams: {
            return_url: `${window.location.origin}/payment/success`,
          },
        });

        if (confirmError) {
          setError(confirmError.message || "Payment confirmation failed");
          setProcessing(false);
          return;
        }

        if (paymentMethod) {
          // Confirm subscription on backend
          const purchase = await paymentsAPI.confirmSubscription(
            setupIntentId,
            paymentMethod.id
          );
          onSuccess(purchase);
        }
      } else if (type === "one_time" && paymentIntentId) {
        // Handle one-time payment
        const { error: submitError } = await elements.submit();
        if (submitError) {
          setError(submitError.message || "Payment form validation failed");
          setProcessing(false);
          return;
        }

        const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
          elements,
          confirmParams: {
            return_url: `${window.location.origin}/payment/success`,
          },
          redirect: "if_required",
        });

        if (confirmError) {
          setError(confirmError.message || "Payment confirmation failed");
          setProcessing(false);
          return;
        }

        // If payment succeeded, confirm on backend
        if (paymentIntent && paymentIntent.status === "succeeded") {
          try {
            const purchase = await paymentsAPI.confirmPayment(paymentIntent.id);
            onSuccess(purchase);
          } catch (err: any) {
            setError(err.message || "Failed to confirm payment");
            setProcessing(false);
          }
        } else if (paymentIntent && paymentIntent.status === "requires_action") {
          // 3D Secure or other action required - Stripe will handle redirect
          // The return_url will handle the success case
          // Don't set processing to false here as Stripe will redirect
        } else if (paymentIntent) {
          // Payment is in an unexpected state
          setError(`Payment is in ${paymentIntent.status} state. Please try again.`);
          setProcessing(false);
        }
      }
    } catch (err: any) {
      console.error("Payment error:", err);
      setError(err.message || "Payment processing failed");
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white/5 rounded-lg p-6">
        <PaymentElement />
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500 rounded-lg p-4">
          <p className="text-red-100 text-sm">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || processing}
        className="w-full bg-[#FFC886] text-[#9D3567] px-6 py-3 rounded-lg font-semibold hover:bg-[#FFB566] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {processing ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Lock className="w-5 h-5" />
            Complete Payment
          </>
        )}
      </button>
    </form>
  );
}

export default function CheckoutEmbedded() {
  const { user, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<any>(null);
  const [price, setPrice] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [setupIntentId, setSetupIntentId] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(null);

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

    const initializeCheckout = async () => {
      try {
        setLoading(true);
        
        // Get Stripe publishable key from environment variable or API
        const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
        if (!publishableKey) {
          // Fallback to API if env var not set
          const stripeConfig = await paymentsAPI.getStripeConfig();
          const stripe = await loadStripe(stripeConfig.publishable_key);
          setStripePromise(Promise.resolve(stripe));
        } else {
          const stripe = await loadStripe(publishableKey);
          setStripePromise(Promise.resolve(stripe));
        }

        // Load plan data
        const planData = await plansAPI.getPlan(parseInt(planId));
        setPlan(planData);
        
        const priceData = planData.prices?.find((p: any) => p.id === parseInt(priceId));
        if (!priceData) {
          setError("Price not found");
          setLoading(false);
          return;
        }
        setPrice(priceData);

        // Create payment intent or setup intent
        if (type === "subscription") {
          const setup = await paymentsAPI.createSubscriptionSetup({
            plan_id: parseInt(planId),
            plan_price_id: parseInt(priceId),
            type: "subscription",
          });
          setClientSecret(setup.client_secret);
          setSetupIntentId(setup.setup_intent_id);
          setCustomerId(setup.customer_id);
        } else {
          const intent = await paymentsAPI.createPaymentIntent({
            plan_id: parseInt(planId),
            plan_price_id: parseInt(priceId),
            type: "one_time",
          });
          setClientSecret(intent.client_secret);
          setPaymentIntentId(intent.payment_intent_id);
        }
      } catch (err: any) {
        console.error("Error initializing checkout:", err);
        setError(err.message || "Failed to initialize checkout");
        toast.error("Failed to load checkout");
      } finally {
        setLoading(false);
      }
    };

    initializeCheckout();
  }, [user, isInitializing, navigate, type, planId, priceId]);

  const handlePaymentSuccess = (purchase: any) => {
    toast.success("Payment successful!");
    navigate(`/payment/success?purchase_id=${purchase.id}`);
  };

  if (isInitializing || loading) {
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
              {/* Title Skeleton */}
              <Skeleton className="h-10 w-64 mx-auto mb-8 bg-white/20" />

              {/* Plan Summary Skeleton */}
              <div className="bg-white/5 rounded-lg p-6 mb-8 space-y-4">
                <Skeleton className="h-6 w-48 bg-white/20" />
                <Skeleton className="h-4 w-full bg-white/20" />
                <Skeleton className="h-4 w-3/4 bg-white/20" />
                <Skeleton className="h-8 w-32 bg-white/20" />
                <Skeleton className="h-4 w-40 bg-white/20" />
              </div>

              {/* Payment Form Skeleton */}
              <div className="bg-white/5 rounded-lg p-6 mb-8 space-y-4">
                <Skeleton className="h-4 w-32 bg-white/20" />
                <Skeleton className="h-12 w-full bg-white/20" />
                <Skeleton className="h-12 w-full bg-white/20" />
                <Skeleton className="h-4 w-24 bg-white/20" />
              </div>

              {/* Button Skeleton */}
              <Skeleton className="h-12 w-full bg-white/20 rounded-lg" />
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!user) {
    return null;
  }

  if (error || !plan || !price || !clientSecret || !stripePromise) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-gradient-to-br from-[#9D3567] to-[#6F1536] text-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center max-w-md mx-auto px-4">
              <h1 className="text-2xl font-bold mb-4">Error</h1>
              <p className="mb-6">{error || "Checkout initialization failed"}</p>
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

  const options = {
    clientSecret,
    appearance: {
      theme: 'stripe' as const,
      variables: {
        colorPrimary: '#9D3567',
        colorBackground: '#ffffff',
        colorText: '#322D29',
        colorDanger: '#df1b41',
        fontFamily: 'system-ui, sans-serif',
        spacingUnit: '4px',
        borderRadius: '8px',
      },
    },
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

              {price.ideas_total && (
                <p className="text-white/90">
                  <strong>{price.ideas_total} ideas included</strong>
                </p>
              )}

              {price.label && (
                <p className="text-white/80 text-sm mt-2">{price.label}</p>
              )}
            </div>

            {/* Payment Form */}
            {stripePromise && clientSecret && (
              <Elements stripe={stripePromise} options={options}>
                <CheckoutForm
                  clientSecret={clientSecret}
                  paymentIntentId={paymentIntentId || undefined}
                  setupIntentId={setupIntentId || undefined}
                  customerId={customerId || undefined}
                  plan={plan}
                  price={price}
                  type={type || "one_time"}
                  onSuccess={handlePaymentSuccess}
                />
              </Elements>
            )}

            {/* Cancel Button */}
            <div className="mt-6">
              <button
                onClick={() => navigate("/plans")}
                className="w-full bg-white/10 border-2 border-white/30 text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/20 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

