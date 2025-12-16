import { X, ClipboardList, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface PostRecipientModalProps {
  isOpen: boolean;
  recipientName: string;
  recipientId: string;
  onClose: (shouldNavigate?: boolean) => void;
}

export default function PostRecipientModal({
  isOpen,
  recipientName,
  recipientId,
  onClose,
}: PostRecipientModalProps) {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleTakeSurvey = () => {
    onClose(false); // Close modal without navigating
    window.scrollTo(0, 0); // Scroll to top before navigation
    navigate(`/recipients/survey?recipientId=${recipientId}`);
  };

  const handleGoToRecipients = () => {
    onClose(true); // Close modal and navigate to recipients
    window.scrollTo(0, 0); // Scroll to top
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#9D3567]/10 rounded-full flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-[#9D3567]" />
            </div>
            <h2 className="text-2xl font-lora font-semibold text-[#322D29]">
              Recipient Added!
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#F8F8F8] rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-[#322D29]" />
          </button>
        </div>

        {/* Content */}
        <div className="mb-6">
          <p className="text-base font-hellix text-[#322D29] leading-relaxed">
            Great! You've added <strong>{recipientName}</strong> to your recipients list.
          </p>
          <p className="text-base font-hellix text-[#322D29] leading-relaxed mt-3">
            Would you like to fill out a survey to help us understand their preferences better?
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleGoToRecipients}
            className="flex-1 px-6 py-3 border-2 border-[#E9EAEB] text-[#322D29] rounded-lg font-hellix font-semibold hover:bg-[#F8F8F8] transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Recipients
          </button>
          <button
            onClick={handleTakeSurvey}
            className="flex-1 px-6 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors flex items-center justify-center gap-2"
          >
            <ClipboardList className="w-4 h-4" />
            Take Survey
          </button>
        </div>
      </div>
    </div>
  );
}

