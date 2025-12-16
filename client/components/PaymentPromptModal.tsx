import { useNavigate } from "react-router-dom";
import { X, CreditCard, Sparkles } from "lucide-react";

interface PaymentPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

export default function PaymentPromptModal({
  isOpen,
  onClose,
  message = "You've used all your free gift idea generations. Upgrade to continue generating personalized gift ideas!",
}: PaymentPromptModalProps) {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleUpgrade = () => {
    onClose();
    navigate("/plans");
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-8 border border-[#E9EAEB] relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-[#F6F2F0] rounded-full flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-[#9D3567]" />
          </div>
          <h2 className="text-2xl font-lora font-semibold text-[#322D29] mb-2">
            Upgrade to Continue
          </h2>
          <p className="text-base font-hellix text-[#322D29] leading-relaxed">
            {message}
          </p>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-center gap-3 p-3 bg-[#F6F2F0] rounded-lg">
            <CreditCard className="w-5 h-5 text-[#9D3567]" />
            <span className="text-sm font-hellix text-[#322D29]">
              Unlimited gift idea generations
            </span>
          </div>
          <div className="flex items-center gap-3 p-3 bg-[#F6F2F0] rounded-lg">
            <Sparkles className="w-5 h-5 text-[#9D3567]" />
            <span className="text-sm font-hellix text-[#322D29]">
              AI-powered personalized recommendations
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border border-[#9D3567] rounded-lg text-[#9D3567] hover:bg-[#9D3567]/5 transition-colors font-hellix font-semibold"
          >
            Maybe Later
          </button>
          <button
            onClick={handleUpgrade}
            className="flex-1 px-4 py-3 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors font-hellix font-semibold"
          >
            View Plans
          </button>
        </div>
      </div>
    </div>
  );
}

