import { useEffect, useState } from "react";
import { Sparkles, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { quotaAPI } from "../services/api";
import { toast } from "sonner";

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

export default function QuotaDisplay() {
  const navigate = useNavigate();
  const [quota, setQuota] = useState<QuotaSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadQuota = async () => {
      try {
        const quotaData = await quotaAPI.getQuota();
        setQuota(quotaData);
      } catch (err: any) {
        console.error("Error loading quota:", err);
        // Don't show error toast for quota - it's not critical
      } finally {
        setLoading(false);
      }
    };

    loadQuota();
  }, []);

  if (loading || !quota) {
    return (
      <div className="bg-white rounded-lg border border-[#E9EAEB] p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  const { total_remaining, free, subscription, one_time } = quota.summary;

  return (
    <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#9D3567]" />
          <h3 className="text-lg font-lora font-semibold text-[#322D29]">
            Gift Idea Quota
          </h3>
        </div>
        {total_remaining === 0 && (
          <button
            onClick={() => navigate("/plans")}
            className="px-4 py-2 bg-[#9D3567] text-white rounded-lg text-sm font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
          >
            Upgrade
          </button>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-hellix text-[#322D29]">Total Remaining</span>
            <span className={`text-lg font-lora font-semibold ${total_remaining > 0 ? 'text-[#9D3567]' : 'text-red-500'}`}>
              {total_remaining}
            </span>
          </div>
          {quota.message && (
            <p className="text-xs font-hellix text-[#999] mt-1">
              {quota.message}
            </p>
          )}
        </div>

        {free.remaining > 0 && (
          <div className="pt-3 border-t border-[#E9EAEB]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-hellix text-[#999]">Free Credits</span>
              <span className="text-sm font-hellix font-medium text-[#322D29]">
                {free.remaining} / {free.total}
              </span>
            </div>
          </div>
        )}

        {subscription.remaining > 0 && (
          <div className="pt-3 border-t border-[#E9EAEB]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-hellix text-[#999]">Subscription</span>
              <span className="text-sm font-hellix font-medium text-[#322D29]">
                {subscription.remaining} / {subscription.total}
              </span>
            </div>
            {subscription.next_reset_date && (
              <p className="text-xs font-hellix text-[#999]">
                Resets {new Date(subscription.next_reset_date).toLocaleDateString()}
              </p>
            )}
          </div>
        )}

        {one_time.remaining > 0 && (
          <div className="pt-3 border-t border-[#E9EAEB]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-hellix text-[#999]">One-Time Package</span>
              <span className="text-sm font-hellix font-medium text-[#322D29]">
                {one_time.remaining} / {one_time.total}
              </span>
            </div>
            {one_time.expires_at && (
              <p className="text-xs font-hellix text-[#999]">
                Expires {new Date(one_time.expires_at).toLocaleDateString()}
              </p>
            )}
          </div>
        )}

        {total_remaining === 0 && (
          <div className="pt-3 border-t border-[#E9EAEB]">
            <button
              onClick={() => navigate("/plans")}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#9D3567] text-white rounded-lg text-sm font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
            >
              <CreditCard className="w-4 h-4" />
              View Plans
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

