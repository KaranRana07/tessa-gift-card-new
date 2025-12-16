import { useState } from "react";
import { X, Sparkles } from "lucide-react";

interface GenerateIdeasModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (budget: number | null, numIdeas: number) => void;
  defaultBudget?: number | null;
  maxIdeas?: number;
  minIdeas?: number;
}

export default function GenerateIdeasModal({
  isOpen,
  onClose,
  onGenerate,
  defaultBudget = null,
  maxIdeas = 10,
  minIdeas = 1,
}: GenerateIdeasModalProps) {
  const [budget, setBudget] = useState<number | null>(defaultBudget);
  const [numIdeas, setNumIdeas] = useState(5);
  const [budgetInput, setBudgetInput] = useState<string>(
    defaultBudget ? defaultBudget.toString() : ""
  );

  if (!isOpen) return null;

  const handleBudgetChange = (value: string) => {
    setBudgetInput(value);
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > 0) {
      setBudget(numValue);
    } else {
      setBudget(null);
    }
  };

  const handleGenerate = () => {
    if (numIdeas < minIdeas || numIdeas > maxIdeas) {
      return;
    }
    onClose(); // Close modal first
    onGenerate(budget, numIdeas); // Then trigger generation (parent will handle loading state)
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-[#9D3567]" />
            <h2 className="text-2xl font-lora font-semibold text-[#322D29]">
              Generate Gift Ideas
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#F8F8F8] rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-[#322D29]" />
          </button>
        </div>

        {/* Budget Slider */}
        <div className="mb-6">
          <label className="block text-sm font-hellix font-semibold text-[#322D29] mb-3">
            Budget (Optional)
          </label>
          <div className="space-y-3">
            <input
              type="range"
              min="0"
              max="1000"
              step="10"
              value={budget || 0}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                setBudget(value > 0 ? value : null);
                setBudgetInput(value > 0 ? value.toString() : "");
              }}
              className="w-full h-2 bg-[#F6F2F0] rounded-lg appearance-none cursor-pointer accent-[#9D3567]"
            />
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="0"
                max="10000"
                step="10"
                value={budgetInput}
                onChange={(e) => handleBudgetChange(e.target.value)}
                placeholder="Enter budget"
                className="flex-1 px-4 py-2 border border-[#E9EAEB] rounded-lg font-hellix focus:outline-none focus:ring-2 focus:ring-[#9D3567]"
              />
              <span className="text-sm font-hellix text-[#999]">USD</span>
            </div>
            {budget && (
              <p className="text-sm font-hellix text-[#322D29]">
                Budget: ${budget.toLocaleString()}
              </p>
            )}
            <p className="text-xs font-hellix text-[#999]">
              Leave empty for no budget constraint
            </p>
          </div>
        </div>

        {/* Number of Ideas */}
        <div className="mb-6">
          <label className="block text-sm font-hellix font-semibold text-[#322D29] mb-3">
            Number of Ideas
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setNumIdeas(Math.max(minIdeas, numIdeas - 1))}
              disabled={numIdeas <= minIdeas}
              className="w-10 h-10 flex items-center justify-center border border-[#E9EAEB] rounded-lg font-hellix font-semibold text-[#322D29] hover:bg-[#F8F8F8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              −
            </button>
            <input
              type="number"
              min={minIdeas}
              max={maxIdeas}
              value={numIdeas}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                if (!isNaN(value) && value >= minIdeas && value <= maxIdeas) {
                  setNumIdeas(value);
                }
              }}
              className="flex-1 px-4 py-2 border border-[#E9EAEB] rounded-lg font-hellix text-center font-semibold focus:outline-none focus:ring-2 focus:ring-[#9D3567]"
            />
            <button
              onClick={() => setNumIdeas(Math.min(maxIdeas, numIdeas + 1))}
              disabled={numIdeas >= maxIdeas}
              className="w-10 h-10 flex items-center justify-center border border-[#E9EAEB] rounded-lg font-hellix font-semibold text-[#322D29] hover:bg-[#F8F8F8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              +
            </button>
          </div>
          <p className="text-xs font-hellix text-[#999] mt-2">
            {numIdeas} credit{numIdeas !== 1 ? "s" : ""} will be used
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 border-2 border-[#E9EAEB] text-[#322D29] rounded-lg font-hellix font-semibold hover:bg-[#F8F8F8] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleGenerate}
            className="flex-1 px-6 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
          >
            Generate Ideas
          </button>
        </div>
      </div>
    </div>
  );
}

