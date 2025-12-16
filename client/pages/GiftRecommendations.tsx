import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, Loader, Filter, Calendar, Sparkles, Bell } from "lucide-react";
import { toast } from "sonner";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import PaymentPromptModal from "../components/PaymentPromptModal";
import GenerateIdeasModal from "../components/GenerateIdeasModal";
import ManageRemindersModal from "../components/ManageRemindersModal";
import { giftIdeasAPI, quotaAPI, occasionsAPI } from "../services/api";

interface GiftIdea {
  id: number;
  occasion_id: number;
  idea_text: string;
  price_range?: string;
  reasoning?: string;
  generated_at: string;
  is_active: boolean;
  // Product information
  product_title?: string;
  product_link?: string;
  product_price?: string;
  product_description?: string;
  product_image_url?: string;
  product_category?: string;
  purchase_links?: Array<{ store: string; url: string; note?: string }>;
  quick_gift_note?: string;
}

interface QuotaSummary {
  can_generate: boolean;
  quota_source?: string;
  message?: string;
  summary: {
    total_remaining: number;
    free: { remaining: number; total: number };
    subscription: { remaining: number; total: number; monthly_limit_exhausted: boolean; next_reset_date?: string };
    one_time: { remaining: number; total: number; expires_at?: string };
  };
}

interface PerRecipientQuota {
  ideas_per_recipient: number | null;
  has_subscription: boolean;
  recipients: Array<{
    recipient_id: number;
    recipient_name: string;
    ideas_used: number;
    ideas_limit: number | null;
    ideas_remaining: number | null;
  }>;
}

export default function GiftRecommendations() {
  const { recipientId, occasionId } = useParams();
  const { user, recipients, occasions, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadingIdeas, setLoadingIdeas] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [priceFilter, setPriceFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [giftIdeas, setGiftIdeas] = useState<GiftIdea[]>([]);
  const [quota, setQuota] = useState<QuotaSummary | null>(null);
  const [perRecipientQuota, setPerRecipientQuota] = useState<PerRecipientQuota | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showRemindersModal, setShowRemindersModal] = useState(false);
  const [savedIdeas, setSavedIdeas] = useState<Set<number>>(new Set());
  const [occasionDetails, setOccasionDetails] = useState<{ recipientName: string; occasionType: string; occasionDate?: string } | null>(null);

  useEffect(() => {
    if (isInitializing) return;
    
    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
    }
  }, [user, isInitializing, navigate]);

  // Load quota and existing ideas on mount
  useEffect(() => {
    if (!user || !occasionId || isInitializing) return;

    const loadData = async () => {
      try {
        setLoadingIdeas(true);
        
        // Load both quota types and occasion details
        const [quotaData, perRecipientData, occasionsData] = await Promise.all([
          quotaAPI.getQuota().catch(() => null),
          quotaAPI.getPerRecipientQuota().catch(() => null),
          occasionsAPI.getOccasions().catch(() => null)
        ]);
        setQuota(quotaData);
        setPerRecipientQuota(perRecipientData);

        // Find occasion details to get recipient name
        if (occasionsData) {
          const occasion = occasionsData.find((o: any) => o.id === parseInt(occasionId!));
          if (occasion) {
            const recipientName = occasion.recipient 
              ? `${occasion.recipient.first_name} ${occasion.recipient.last_name}`
              : undefined;
            const occasionType = occasion.occasion_type_ref?.name || occasion.occasion_type;
            const occasionDate = occasion.next_occurrence_date || occasion.occasion_date;
            
            if (recipientName) {
              setOccasionDetails({
                recipientName,
                occasionType,
                occasionDate
              });
            }
          }
        }

        // Load existing ideas
        const ideas = await giftIdeasAPI.getIdeasForOccasion(parseInt(occasionId!));
        setGiftIdeas(ideas);
      } catch (err: any) {
        console.error("Error loading data:", err);
        if (err.status !== 404) {
          toast.error("Failed to load gift ideas. Please try again.");
        }
      } finally {
        setLoadingIdeas(false);
      }
    };

    loadData();
  }, [user, occasionId, isInitializing]);

  const handleGenerateClick = () => {
    // Check quota first - check per-recipient quota if available
    if (recipientId && perRecipientQuota) {
      const recipientQuota = perRecipientQuota.recipients.find(
        (r) => r.recipient_id === parseInt(recipientId)
      );
      if (recipientQuota && recipientQuota.ideas_remaining !== null && recipientQuota.ideas_remaining === 0) {
        setShowPaymentModal(true);
        return;
      }
    }
    
    // Fall back to account-level quota check
    if (quota && !quota.can_generate && (!perRecipientQuota || !recipientId)) {
      setShowPaymentModal(true);
      return;
    }
    setShowGenerateModal(true);
  };

  const generateIdeas = async (budget: number | null, numIdeas: number) => {
    if (!occasionId) return;

    // Check quota first - refresh both quota types
    try {
      const [quotaData, perRecipientData] = await Promise.all([
        quotaAPI.getQuota().catch(() => null),
        quotaAPI.getPerRecipientQuota().catch(() => null)
      ]);
      setQuota(quotaData);
      setPerRecipientQuota(perRecipientData);

      // Check per-recipient quota first if available
      if (recipientId && perRecipientData) {
        const recipientQuota = perRecipientData.recipients.find(
          (r) => r.recipient_id === parseInt(recipientId)
        );
        if (recipientQuota) {
          if (recipientQuota.ideas_remaining !== null && recipientQuota.ideas_remaining < numIdeas) {
            toast.error(`This recipient only has ${recipientQuota.ideas_remaining} credit${recipientQuota.ideas_remaining !== 1 ? 's' : ''} remaining. Please select fewer ideas or upgrade your plan.`);
            return;
          }
          if (recipientQuota.ideas_remaining !== null && recipientQuota.ideas_remaining === 0) {
            setShowPaymentModal(true);
            return;
          }
        }
      }

      // Fall back to account-level quota check
      if (quotaData) {
        if (!quotaData.can_generate && (!perRecipientData || !recipientId)) {
          setShowPaymentModal(true);
          return;
        }

        if (quotaData.summary.total_remaining < numIdeas && (!perRecipientData || !recipientId)) {
          toast.error(`You only have ${quotaData.summary.total_remaining} credit${quotaData.summary.total_remaining !== 1 ? 's' : ''} remaining. Please select fewer ideas or upgrade your plan.`);
          return;
        }
      }
    } catch (err: any) {
      console.error("Error checking quota:", err);
      toast.error("Failed to check quota. Please try again.");
      return;
    }

    try {
      setGenerating(true);
      setShowGenerateModal(false); // Close modal but keep generating state visible
      
      const response = await giftIdeasAPI.generateIdeas(parseInt(occasionId), numIdeas, budget);
      
      if (response.success) {
        // Fetch all ideas for the occasion to include both old and new
        const allIdeas = await giftIdeasAPI.getIdeasForOccasion(parseInt(occasionId));
        setGiftIdeas(allIdeas);
        
        toast.success(response.message || `Successfully generated ${response.ideas?.length || numIdeas} gift idea${response.ideas?.length !== 1 ? 's' : ''}!`);
        
        // Update quota
        const [updatedQuota, updatedPerRecipient] = await Promise.all([
          quotaAPI.getQuota().catch(() => null),
          quotaAPI.getPerRecipientQuota().catch(() => null)
        ]);
        setQuota(updatedQuota);
        setPerRecipientQuota(updatedPerRecipient);
      } else {
        toast.error("Failed to generate ideas. Please try again.");
      }
    } catch (err: any) {
      console.error("Error generating ideas:", err);
      
      if (err.status === 402) {
        // Payment required
        setShowPaymentModal(true);
        toast.error("You've used all your free gift idea generations. Please upgrade to continue.");
      } else {
        toast.error(err.message || "Failed to generate ideas. Please try again.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const filteredIdeas = giftIdeas.filter((idea) => {
    if (priceFilter === "all") return true;
    
    const priceRange = idea.price_range?.toLowerCase() || "";
    if (priceFilter === "under50") {
      return priceRange.includes("under") || priceRange.includes("$") && 
        (priceRange.match(/\$(\d+)/)?.[1] ? parseInt(priceRange.match(/\$(\d+)/)?.[1] || "0") < 50 : false);
    }
    if (priceFilter === "50to100") {
      return priceRange.includes("50") || priceRange.includes("100");
    }
    if (priceFilter === "over100") {
      return priceRange.includes("over") || priceRange.includes("luxury") ||
        (priceRange.match(/\$(\d+)/)?.[1] ? parseInt(priceRange.match(/\$(\d+)/)?.[1] || "0") > 100 : false);
    }
    return true;
  });

  const toggleSaved = (id: number) => {
    setSavedIdeas(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  // Use occasion details from API if available, otherwise fall back to context
  const recipientName = occasionDetails?.recipientName || recipients.find((r) => r.id === recipientId)?.name || "Recipient";
  const occasionType = occasionDetails?.occasionType || occasions.find((o) => o.id === occasionId)?.type || "Occasion";
  const occasionDate = occasionDetails?.occasionDate || occasions.find((o) => o.id === occasionId)?.date;
  
  const recipient = recipients.find((r) => r.id === recipientId);
  const occasion = occasions.find((o) => o.id === occasionId);
  
  // Get per-recipient quota for this specific recipient
  const recipientQuota = recipientId && perRecipientQuota
    ? perRecipientQuota.recipients.find((r) => r.recipient_id === parseInt(recipientId))
    : null;
  
  // Determine which quota to display
  const displayQuota = recipientQuota && recipientQuota.ideas_remaining !== null
    ? recipientQuota.ideas_remaining
    : quota?.summary.total_remaining ?? 0;
  
  const hasQuota = recipientQuota && recipientQuota.ideas_remaining !== null
    ? recipientQuota.ideas_remaining > 0
    : (quota?.summary.total_remaining ?? 0) > 0;

  if (isInitializing || loadingIdeas) {
    return (
      <>
        <Header />
        <main className="min-h-screen relative bg-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#9D3567]"></div>
              <p className="mt-4 text-sm text-gray-500">Loading...</p>
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      <Header />
      <main className="min-h-screen relative bg-white">
        <div className="absolute inset-0 bg-[#F6F2F0]"></div>
        <img
          src="https://api.builder.io/api/v1/image/assets/TEMP/25805b85ee9b7ab1a9bb9121e0ef8891b372b99b?width=4144"
          alt=""
          className="absolute top-14 left-0 w-full max-w-[2072px] h-auto opacity-55 pointer-events-none"
        />

        <div className="relative z-10 max-w-[954px] mx-auto px-4 py-16">
          {/* Header */}
          <div className="flex flex-col items-center gap-2 mb-6">
            <Calendar className="w-6 h-6 text-[#9D3567] mb-2" />
            <h1 className="text-[32px] font-lora font-semibold leading-[55px] text-[#9D3567] text-center">
              Gift Ideas for {recipientName}
            </h1>
            <p className="text-base font-hellix font-normal leading-[33.75px] text-[#322D29] text-center">
              {occasionType}
              {occasionDate && (
                <span className="ml-2 text-[#999]">
                  • {new Date(occasionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              )}
            </p>
          </div>

          {/* Quota Display and Generate Button */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            {(quota || recipientQuota) && (
              <div className="bg-white rounded-lg border border-[#E9EAEB] p-4 flex-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-[#9D3567]" />
                    <div>
                      <p className="text-sm font-hellix font-medium text-[#322D29]">
                        {displayQuota} idea{displayQuota !== 1 ? 's' : ''} remaining
                        {recipientQuota && recipientQuota.ideas_remaining !== null && (
                          <span className="text-xs text-[#999] ml-2">
                            (for {recipientName})
                          </span>
                        )}
                      </p>
                      {quota?.message && !recipientQuota && (
                        <p className="text-xs font-hellix text-[#999] mt-1">
                          {quota.message}
                        </p>
                      )}
                      {recipientQuota && recipientQuota.ideas_remaining === 0 && (
                        <p className="text-xs font-hellix text-[#999] mt-1">
                          All quotas exhausted for this recipient. Please upgrade your plan.
                        </p>
                      )}
                    </div>
                  </div>
                  {displayQuota === 0 && (
                    <button
                      onClick={() => setShowPaymentModal(true)}
                      className="px-4 py-2 bg-[#9D3567] text-white rounded-lg text-sm font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
                    >
                      Upgrade
                    </button>
                  )}
                </div>
              </div>
            )}
            
            {/* Generate Button - Always visible at top */}
            <button
              onClick={handleGenerateClick}
              disabled={generating || !hasQuota}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {generating ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Ideas
                </>
              )}
            </button>
            
            {/* Manage Reminders Button */}
            {occasionId && (
              <button
                onClick={() => setShowRemindersModal(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-[#E9EAEB] text-[#322D29] rounded-lg font-hellix font-semibold hover:bg-[#F8F8F8] transition-all whitespace-nowrap"
              >
                <Bell className="w-4 h-4" />
                Manage Reminders
              </button>
            )}
          </div>

          {generating && (
            <div className="bg-white rounded-3xl border border-[#E9EAEB] p-16 text-center shadow-sm mb-8">
              <div className="w-20 h-20 bg-[#F8F8F8] rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Loader className="w-10 h-10 text-[#9D3567] animate-spin" />
              </div>
              <h2 className="text-3xl font-lora font-semibold text-[#322D29] mb-4">
                Generating Gift Ideas...
              </h2>
              <p className="text-lg text-[#322D29] mb-10 max-w-md mx-auto font-hellix leading-relaxed">
                Our AI is creating personalized gift recommendations based on{" "}
                {recipientName}'s preferences and survey responses. This may take a moment.
              </p>
            </div>
          )}

          {giftIdeas.length === 0 && !generating ? (
            <div className="bg-white rounded-3xl border border-[#E9EAEB] p-16 text-center shadow-sm">
              <div className="w-20 h-20 bg-[#F8F8F8] rounded-2xl flex items-center justify-center mx-auto mb-6">
                <ShoppingBag className="w-10 h-10 text-[#9D3567] opacity-40" />
              </div>
              <h2 className="text-3xl font-lora font-semibold text-[#322D29] mb-4">
                No gift ideas yet
              </h2>
              <p className="text-lg text-[#322D29] mb-10 max-w-md mx-auto font-hellix leading-relaxed">
                Let our AI generate personalized gift recommendations based on{" "}
                {recipientName}'s preferences and survey responses.
              </p>
              <button
                onClick={handleGenerateClick}
                disabled={generating || !hasQuota}
                className="inline-flex items-center gap-2 px-8 py-4 bg-[#9D3567] text-white rounded-xl font-hellix font-semibold hover:bg-[#8B2F5C] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4" />
                Generate Ideas
              </button>
            </div>
          ) : giftIdeas.length > 0 ? (
            <>
              {/* Filter Bar */}
              <div className="flex items-center gap-4 mb-6">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-[#E9EAEB] rounded-lg hover:bg-[#F8F8F8] transition-colors font-hellix"
                >
                  <Filter className="w-4 h-4" />
                  Filters
                </button>

                {showFilters && (
                  <div className="flex gap-2">
                    {[
                      { value: "all", label: "All Prices" },
                      { value: "under50", label: "Under $50" },
                      { value: "50to100", label: "$50-$100" },
                      { value: "over100", label: "Over $100" },
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setPriceFilter(option.value)}
                        className={`px-3 py-1 rounded-lg text-sm font-hellix font-medium transition-colors ${
                          priceFilter === option.value
                            ? "bg-[#9D3567] text-white"
                            : "bg-white border border-[#E9EAEB] text-[#322D29] hover:bg-[#F8F8F8]"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Grid of Gift Ideas */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
                {filteredIdeas.map((idea) => (
                  <div
                    key={idea.id}
                    className="bg-white rounded-2xl border border-[#E9EAEB] overflow-hidden hover:shadow-lg transition-all duration-300"
                  >
                    {/* Product Image */}
                    {idea.product_image_url && (
                      <div className="w-full h-48 bg-[#F8F8F8] overflow-hidden">
                        <img
                          src={idea.product_image_url}
                          alt={idea.product_title || idea.idea_text}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Hide image on error
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    
                    {/* Content */}
                    <div className="p-7">
                      <div className="flex items-start justify-between mb-4">
                        <h3 className="font-lora font-semibold text-[#322D29] mb-2 text-lg flex-1">
                          {idea.product_title || idea.idea_text.split('.')[0] || idea.idea_text.substring(0, 50)}
                        </h3>
                        <button
                          onClick={() => toggleSaved(idea.id)}
                          className="p-2 hover:bg-[#F8F8F8] rounded-full transition-colors"
                        >
                          <Heart
                            className={`w-5 h-5 transition-all duration-300 ${
                              savedIdeas.has(idea.id)
                                ? "fill-[#9D3567] text-[#9D3567]"
                                : "text-[#999] hover:text-[#9D3567]"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Product Description or Idea Text */}
                      {idea.product_description ? (
                        <p className="text-sm text-[#322D29] mb-4 font-hellix leading-relaxed">
                          {idea.product_description}
                        </p>
                      ) : (
                        <p className="text-sm text-[#322D29] mb-4 font-hellix leading-relaxed">
                          {idea.idea_text}
                        </p>
                      )}

                      {/* Price */}
                      {(idea.product_price || idea.price_range) && (
                        <div className="mb-4">
                          <span className="px-3 py-1.5 bg-[#F6F2F0] text-[#9D3567] text-xs rounded-full font-hellix font-semibold">
                            {idea.product_price || idea.price_range}
                          </span>
                        </div>
                      )}

                      {/* Reasoning */}
                      {idea.reasoning && (
                        <p className="text-sm text-[#322D29] mb-4 font-hellix leading-relaxed">
                          <strong className="font-semibold">Why perfect:</strong> {idea.reasoning}
                        </p>
                      )}

                      {/* Category Badge */}
                      {idea.product_category && (
                        <div className="mb-3">
                          <span className="px-2 py-1 bg-[#E9EAEB] text-[#322D29] text-xs rounded-full font-hellix font-medium">
                            {idea.product_category}
                          </span>
                        </div>
                      )}

                      {/* Purchase Links */}
                      {idea.purchase_links && idea.purchase_links.length > 0 ? (
                        <div className="mb-4 space-y-2">
                          {idea.purchase_links.map((link, idx) => (
                            <a
                              key={idx}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2 bg-[#9D3567] text-white rounded-lg text-sm font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors w-full justify-center"
                            >
                              <ShoppingBag className="w-4 h-4" />
                              View on {link.store}
                            </a>
                          ))}
                        </div>
                      ) : idea.product_link ? (
                        <a
                          href={idea.product_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#9D3567] text-white rounded-lg text-sm font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors mb-4"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          View on Amazon
                        </a>
                      ) : null}

                      {/* Quick Gift Note */}
                      {idea.quick_gift_note && (
                        <div className="mb-4 p-3 bg-[#F6F2F0] rounded-lg">
                          <p className="text-sm font-hellix text-[#322D29]">
                            <strong className="font-semibold">💡 Tip:</strong> {idea.quick_gift_note}
                          </p>
                        </div>
                      )}

                      <div className="text-xs text-[#999] font-hellix">
                        Generated {new Date(idea.generated_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </>
          ) : null}
        </div>
      </main>
      <Footer />

      <PaymentPromptModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        message={quota?.message || "You've used all your free gift idea generations. Upgrade to continue generating personalized gift ideas!"}
      />

      <GenerateIdeasModal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        onGenerate={generateIdeas}
        defaultBudget={occasion?.budget ? parseFloat(occasion.budget) : null}
        maxIdeas={Math.min(10, displayQuota || 10)}
        minIdeas={1}
      />
      
      {occasionId && (
        <ManageRemindersModal
          isOpen={showRemindersModal}
          onClose={() => setShowRemindersModal(false)}
          occasionId={parseInt(occasionId)}
        />
      )}
    </>
  );
}
