import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { paymentsAPI } from "../services/api";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { 
  Calendar, CreditCard, Gift, ArrowLeft, CheckCircle2, Clock, XCircle, 
  Sparkles, Users
} from "lucide-react";
import { format } from "date-fns";

interface Purchase {
  id: number;
  type: string;
  status: string;
  subscription_status?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end: boolean;
  amount_cents: number;
  currency: string;
  created_at: string;
  plan?: {
    id: number;
    name: string;
    description?: string | null;
  };
  plan_price?: {
    id: number;
    label: string;
    billing_period?: string | null;
    ideas_total?: number | null;
    ideas_per_recipient?: number | null;
    recipients_limit?: number | null;
    validity_days?: number | null;
    price_cents: number;
    currency: string;
  };
}

export default function PastPurchases() {
  const navigate = useNavigate();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPurchases();
  }, []);

  const loadPurchases = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await paymentsAPI.getPurchases();
      setPurchases(data);
    } catch (err: any) {
      console.error("Error loading purchases:", err);
      setError(err.message || "Failed to load purchases");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (cents: number, currency: string = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(cents / 100);
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  const getStatusBadge = (status: string, subscriptionStatus?: string | null) => {
    const isActive = status === "active" && (!subscriptionStatus || subscriptionStatus === "active");
    
    if (isActive) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
          <CheckCircle2 className="w-3 h-3" />
          Active
        </span>
      );
    } else if (status === "cancelled" || subscriptionStatus === "canceled") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
          <XCircle className="w-3 h-3" />
          Cancelled
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
          <Clock className="w-3 h-3" />
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      );
    }
  };

  const subscriptions = purchases.filter(p => p.type === "subscription");
  const oneTimePurchases = purchases.filter(p => p.type === "one_time");

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-[#F8F8F8] p-6">
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-8">
              <div className="animate-pulse space-y-4">
                <div className="h-8 bg-gray-200 rounded w-1/3"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                <div className="h-32 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-[#F8F8F8] p-6">
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-lg border border-red-200 p-8">
              <p className="text-red-600">{error}</p>
              <button
                onClick={loadPurchases}
                className="mt-4 px-4 py-2 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#F8F8F8] p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => navigate("/profile")}
                  className="p-2 hover:bg-[#F8F8F8] rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-5 h-5 text-[#322D29]" />
                </button>
                <div>
                  <h1 className="text-2xl font-lora font-bold text-[#322D29]">All Purchases</h1>
                  <p className="text-sm font-hellix text-[#999] mt-1">View your purchase history</p>
                </div>
              </div>
            </div>
          </div>

          {/* Subscriptions */}
          {subscriptions.length > 0 && (
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="w-5 h-5 text-[#9D3567]" />
                <h2 className="text-xl font-lora font-semibold text-[#322D29]">Subscriptions</h2>
                <span className="text-sm font-hellix text-[#999]">({subscriptions.length})</span>
              </div>
              
              <div className="space-y-4">
                {subscriptions.map((purchase) => (
                  <div
                    key={purchase.id}
                    className="border border-[#E9EAEB] rounded-lg p-5 hover:border-[#9D3567] transition-colors"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-lora font-semibold text-[#322D29]">
                            {purchase.plan?.name || "Subscription"}
                          </h3>
                          {getStatusBadge(purchase.status, purchase.subscription_status)}
                        </div>
                        <p className="text-sm font-hellix text-[#999] mb-3">
                          {purchase.plan_price?.label || "Plan"}
                        </p>
                        
                        <div className="grid grid-cols-2 gap-4 mt-4">
                          {purchase.plan_price?.ideas_per_recipient && (
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-[#9D3567]" />
                              <div>
                                <p className="text-xs font-hellix text-[#999]">Per Recipient</p>
                                <p className="text-sm font-lora font-semibold text-[#322D29]">
                                  {purchase.plan_price.ideas_per_recipient} ideas
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {purchase.plan_price?.ideas_total && (
                            <div className="flex items-center gap-2">
                              <Gift className="w-4 h-4 text-[#9D3567]" />
                              <div>
                                <p className="text-xs font-hellix text-[#999]">Total Cap</p>
                                <p className="text-sm font-lora font-semibold text-[#322D29]">
                                  {purchase.plan_price.ideas_total} ideas
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {purchase.current_period_start && purchase.current_period_end && (
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-[#9D3567]" />
                              <div>
                                <p className="text-xs font-hellix text-[#999]">Period</p>
                                <p className="text-sm font-lora font-semibold text-[#322D29]">
                                  {formatDate(purchase.current_period_start)} - {formatDate(purchase.current_period_end)}
                                </p>
                              </div>
                            </div>
                          )}
                          
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-[#9D3567]" />
                            <div>
                              <p className="text-xs font-hellix text-[#999]">Purchased</p>
                              <p className="text-sm font-lora font-semibold text-[#322D29]">
                                {formatDate(purchase.created_at)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-lg font-lora font-bold text-[#322D29]">
                          {formatCurrency(purchase.amount_cents, purchase.currency)}
                        </p>
                        <p className="text-xs font-hellix text-[#999]">
                          {purchase.plan_price?.billing_period === "yearly" ? "per year" : "per month"}
                        </p>
                      </div>
                    </div>
                    
                    {purchase.cancel_at_period_end && (
                      <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-sm font-hellix text-yellow-800">
                          This subscription will cancel at the end of the current billing period.
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* One-Time Purchases */}
          {oneTimePurchases.length > 0 && (
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
              <div className="flex items-center gap-2 mb-4">
                <Gift className="w-5 h-5 text-[#9D3567]" />
                <h2 className="text-xl font-lora font-semibold text-[#322D29]">One-Time Purchases (A LA CARTE)</h2>
                <span className="text-sm font-hellix text-[#999]">({oneTimePurchases.length})</span>
              </div>
              
              <div className="space-y-4">
                {oneTimePurchases.map((purchase) => {
                  const validityDays = purchase.plan_price?.validity_days;
                  const purchaseDate = new Date(purchase.created_at);
                  const expiryDate = validityDays 
                    ? new Date(purchaseDate.getTime() + validityDays * 24 * 60 * 60 * 1000)
                    : null;
                  
                  return (
                    <div
                      key={purchase.id}
                      className="border border-[#E9EAEB] rounded-lg p-5 hover:border-[#9D3567] transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-lora font-semibold text-[#322D29]">
                              {purchase.plan?.name || "A LA CARTE"}
                            </h3>
                            {getStatusBadge(purchase.status)}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 mt-4">
                            {purchase.plan_price?.ideas_total && (
                              <div className="flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-[#9D3567]" />
                                <div>
                                  <p className="text-xs font-hellix text-[#999]">Ideas Included</p>
                                  <p className="text-sm font-lora font-semibold text-[#322D29]">
                                    {purchase.plan_price.ideas_total} ideas
                                  </p>
                                </div>
                              </div>
                            )}
                            
                            {expiryDate && (
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-[#9D3567]" />
                                <div>
                                  <p className="text-xs font-hellix text-[#999]">Valid Until</p>
                                  <p className="text-sm font-lora font-semibold text-[#322D29]">
                                    {formatDate(expiryDate.toISOString())}
                                  </p>
                                </div>
                              </div>
                            )}
                            
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-[#9D3567]" />
                              <div>
                                <p className="text-xs font-hellix text-[#999]">Purchased</p>
                                <p className="text-sm font-lora font-semibold text-[#322D29]">
                                  {formatDate(purchase.created_at)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-lg font-lora font-bold text-[#322D29]">
                            {formatCurrency(purchase.amount_cents, purchase.currency)}
                          </p>
                          <p className="text-xs font-hellix text-[#999]">one-time</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty State */}
          {purchases.length === 0 && (
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-12 text-center">
              <CreditCard className="w-12 h-12 text-[#9D3567] mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-lora font-semibold text-[#322D29] mb-2">No Purchases Found</h3>
              <p className="text-sm font-hellix text-[#999] mb-6">
                You haven't made any purchases yet.
              </p>
              <button
                onClick={() => navigate("/plans")}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors font-hellix font-semibold"
              >
                Browse Plans
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </button>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

