import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, Sparkles } from "lucide-react";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { toast } from "sonner";
import { paymentsAPI, plansAPI } from "../services/api";

interface PurchaseDetails {
  id: number;
  plan_id: number;
  plan_price_id: number;
  type: string;
  amount_cents: number;
  currency: string;
  created_at: string;
  plan?: {
    id: number;
    code: string;
    name: string;
    type: string;
  };
  plan_price?: {
    id: number;
    label?: string;
    billing_period: string;
    ideas_total?: number;
    validity_days?: number;
  };
}

export default function PaymentSuccess() {
  const { user, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [purchase, setPurchase] = useState<PurchaseDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sessionId = searchParams.get("session_id");
  const purchaseId = searchParams.get("purchase_id");
  const setupIntentId = searchParams.get("setup_intent");

  useEffect(() => {
    if (isInitializing) return;

    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
      return;
    }

    if (!sessionId && !purchaseId && !setupIntentId) {
      setError("No session ID, purchase ID, or setup intent ID provided");
      setLoading(false);
      return;
    }

    const fetchPurchaseDetails = async () => {
      try {
        setLoading(true);
        let purchaseData;
        if (purchaseId) {
          // Use purchase ID if available (from embedded checkout)
          purchaseData = await paymentsAPI.getPurchaseById(parseInt(purchaseId));
        } else if (setupIntentId) {
          // Handle setup intent (from 3DS redirect for subscriptions)
          purchaseData = await paymentsAPI.confirmSubscriptionFromSetupIntent(setupIntentId);
        } else if (sessionId) {
          // Fall back to session ID (from redirect checkout)
          purchaseData = await paymentsAPI.getPurchaseBySession(sessionId);
        }
        setPurchase(purchaseData);
        toast.success("Payment successful! Your plan has been activated.");
      } catch (err: any) {
        console.error("Error fetching purchase details:", err);
        setError(err.message || "Failed to load purchase details");
        toast.error("Failed to load purchase details");
      } finally {
        setLoading(false);
      }
    };

    fetchPurchaseDetails();
  }, [user, isInitializing, navigate, sessionId, purchaseId, setupIntentId]);

  if (isInitializing || loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-gradient-to-br from-[#9D3567] to-[#6F1536] text-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
              <p className="mt-4 text-sm text-white">Processing...</p>
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!user) {
    return null;
  }

  const formatCurrency = (cents: number, currency: string = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(cents / 100);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  };

  const getValidityText = () => {
    if (!purchase?.plan_price?.validity_days) {
      return "No expiration";
    }
    const purchaseDate = new Date(purchase.created_at);
    const expiryDate = new Date(purchaseDate);
    expiryDate.setDate(expiryDate.getDate() + purchase.plan_price.validity_days);
    return `Valid until ${formatDate(expiryDate.toISOString())}`;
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
            <div className="text-center mb-8">
              <CheckCircle className="w-20 h-20 mx-auto text-green-400 mb-4" />
              <h1 className="text-3xl sm:text-4xl font-lora font-bold mb-4">
                Payment Successful!
              </h1>
              <p className="text-white/80 text-lg">
                Thank you for your purchase. Your plan has been activated.
              </p>
            </div>

            {error ? (
              <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 mb-8">
                <p className="text-red-200 text-sm">{error}</p>
              </div>
            ) : purchase ? (
              <div className="bg-white/5 rounded-lg p-6 mb-8 space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Purchase Details</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/70">Plan:</span>
                      <span className="font-medium">{purchase.plan?.name || "N/A"}</span>
                    </div>
                    {purchase.plan_price?.label && (
                      <div className="flex justify-between">
                        <span className="text-white/70">Package:</span>
                        <span className="font-medium">{purchase.plan_price.label}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-white/70">Amount:</span>
                      <span className="font-medium">
                        {formatCurrency(purchase.amount_cents, purchase.currency)}
                      </span>
                    </div>
                    {purchase.plan_price?.ideas_total !== undefined && purchase.plan_price.ideas_total !== null && (
                      <div className="flex justify-between">
                        <span className="text-white/70">Gift Ideas Included:</span>
                        <span className="font-medium text-[#FFC886]">
                          {purchase.plan_price.ideas_total} ideas
                        </span>
                      </div>
                    )}
                    {purchase.type === "one_time" && (
                      <div className="flex justify-between">
                        <span className="text-white/70">Validity:</span>
                        <span className="font-medium">{getValidityText()}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-white/70">Purchase Date:</span>
                      <span className="font-medium">{formatDate(purchase.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate("/occasions")}
                className="bg-[#FFC886] text-[#9D3567] px-8 py-3 rounded-lg font-semibold hover:bg-[#FFB566] transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-5 h-5" />
                Generate Gift Ideas
              </button>
              <button
                onClick={() => navigate("/dashboard")}
                className="bg-white/10 border-2 border-white/30 text-white px-8 py-3 rounded-lg font-semibold hover:bg-white/20 transition-all"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
