import { useEffect, useState } from "react";
import { Sparkles, ArrowUpRight, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { quotaAPI } from "../services/api";
import { useAppContext } from "../App";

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

export default function HeaderQuotaDisplay() {
  const navigate = useNavigate();
  const { user } = useAppContext();
  const [quota, setQuota] = useState<QuotaSummary | null>(null);
  const [perRecipientQuota, setPerRecipientQuota] = useState<PerRecipientQuota | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPerRecipient, setShowPerRecipient] = useState(false);

  useEffect(() => {
    // Don't fetch quota if user is not logged in
    if (!user) {
      return;
    }

    const loadQuota = async () => {
      try {
        const [quotaData, perRecipientData] = await Promise.all([
          quotaAPI.getQuota(),
          quotaAPI.getPerRecipientQuota().catch(() => null) // Don't fail if this endpoint fails
        ]);
        setQuota(quotaData);
        setPerRecipientQuota(perRecipientData);
      } catch (err: any) {
        console.error("Error loading quota:", err);
        // Don't show error - quota display is non-critical
      } finally {
        setLoading(false);
      }
    };

    loadQuota();
    
    // Refresh quota every 30 seconds
    const interval = setInterval(loadQuota, 30000);
    
    return () => clearInterval(interval);
  }, [user]);

  // Don't show quota if user is not logged in
  if (!user) {
    return null;
  }

  if (loading || !quota) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F8F8F8] rounded-lg border border-[#E9EAEB]">
        <div className="w-4 h-4 bg-gray-200 rounded animate-pulse"></div>
        <div className="w-12 h-4 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }

  const { total_remaining } = quota.summary;
  const isLow = total_remaining <= 5;
  const isEmpty = total_remaining === 0;
  const hasPerRecipientLimit = perRecipientQuota?.ideas_per_recipient !== null && perRecipientQuota?.has_subscription;

  return (
    <div className="relative flex items-center gap-3">
      <button
        onClick={() => navigate("/plans")}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all duration-300 ${
          isEmpty
            ? "bg-[#9D3567] text-white border-[#9D3567] hover:bg-[#8B2F5C] shadow-sm"
            : isLow
            ? "bg-[#FFF4E6] text-[#D97706] border-[#FED7AA] hover:bg-[#FFEDD5]"
            : "bg-white text-[#322D29] border-[#E9EAEB] hover:bg-[#F8F8F8]"
        }`}
      >
        <Sparkles className={`w-4 h-4 ${isEmpty ? "text-white" : isLow ? "text-[#D97706]" : "text-[#9D3567]"}`} />
        <span className="text-sm font-hellix font-semibold">
          {total_remaining} {total_remaining === 1 ? "Idea" : "Ideas"}
        </span>
        {hasPerRecipientLimit && (
          <span className="text-xs opacity-75 ml-1">
            ({perRecipientQuota.ideas_per_recipient}/recipient)
          </span>
        )}
        {isEmpty && (
          <ArrowUpRight className="w-3.5 h-3.5" />
        )}
      </button>
      
      {hasPerRecipientLimit && (
        <div className="relative">
          <button
            onClick={() => setShowPerRecipient(!showPerRecipient)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-hellix font-semibold text-[#9D3567] hover:text-[#8B2F5C] transition-colors border border-[#E9EAEB] rounded-lg hover:bg-[#F8F8F8]"
          >
            <Users className="w-3.5 h-3.5" />
            Per Recipient
          </button>
          
          {showPerRecipient && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-[#E9EAEB] p-4 z-50">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-lora font-semibold text-[#322D29]">
                  Ideas Per Recipient
                </h4>
                <button
                  onClick={() => setShowPerRecipient(false)}
                  className="text-[#999] hover:text-[#322D29] text-xs"
                >
                  ✕
                </button>
              </div>
              <div className="text-xs text-[#999] mb-3 font-hellix">
                {perRecipientQuota.ideas_per_recipient} ideas per recipient
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {perRecipientQuota.recipients.length === 0 ? (
                  <p className="text-xs text-[#999] font-hellix">No recipients yet</p>
                ) : (
                  perRecipientQuota.recipients.map((recipient) => (
                    <div
                      key={recipient.recipient_id}
                      className="flex items-center justify-between p-2 bg-[#F8F8F8] rounded"
                    >
                      <span className="text-xs font-hellix text-[#322D29] truncate flex-1">
                        {recipient.recipient_name}
                      </span>
                      <span className={`text-xs font-hellix font-semibold ml-2 ${
                        recipient.ideas_remaining !== null && recipient.ideas_remaining <= 2
                          ? "text-red-500"
                          : recipient.ideas_remaining !== null && recipient.ideas_remaining <= 5
                          ? "text-[#D97706]"
                          : "text-[#9D3567]"
                      }`}>
                        {recipient.ideas_used}/{recipient.ideas_limit || "∞"}
                      </span>
                    </div>
                  ))
                )}
              </div>
              <button
                onClick={() => {
                  setShowPerRecipient(false);
                  navigate("/plans");
                }}
                className="w-full mt-3 px-3 py-2 bg-[#9D3567] text-white rounded-lg text-xs font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
              >
                Upgrade Plan
              </button>
            </div>
          )}
        </div>
      )}
      
      {!isEmpty && !hasPerRecipientLimit && (
        <button
          onClick={() => navigate("/plans")}
          className="px-3 py-1.5 text-xs font-hellix font-semibold text-[#9D3567] hover:text-[#8B2F5C] transition-colors"
        >
          Upgrade
        </button>
      )}
    </div>
  );
}

