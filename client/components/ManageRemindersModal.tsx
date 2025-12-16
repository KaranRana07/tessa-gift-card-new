import { useState, useEffect } from "react";
import { X, Bell, Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { occasionRemindersAPI } from "../services/api";

interface Reminder {
  id?: number;
  reminder_days_before: number;
  is_enabled: boolean;
}

interface ManageRemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  occasionId: number;
}

export default function ManageRemindersModal({
  isOpen,
  onClose,
  occasionId,
}: ManageRemindersModalProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [occasionInfo, setOccasionInfo] = useState<{
    occasion_date: string;
    recipient_name: string;
    occasion_type: string;
  } | null>(null);
  const [newReminderDays, setNewReminderDays] = useState<number>(1);

  useEffect(() => {
    if (isOpen && occasionId) {
      loadReminders();
    }
  }, [isOpen, occasionId]);

  const loadReminders = async () => {
    try {
      setLoading(true);
      const data = await occasionRemindersAPI.getReminders(occasionId);
      setOccasionInfo({
        occasion_date: data.occasion_date,
        recipient_name: data.recipient_name,
        occasion_type: data.occasion_type,
      });
      
      if (data.reminders.length === 0) {
        // Initialize default reminders if none exist
        await occasionRemindersAPI.initializeReminders(occasionId);
        const initialized = await occasionRemindersAPI.getReminders(occasionId);
        setReminders(
          initialized.reminders.map((r) => ({
            reminder_days_before: r.reminder_days_before,
            is_enabled: r.is_enabled,
          }))
        );
        setOccasionInfo({
          occasion_date: initialized.occasion_date,
          recipient_name: initialized.recipient_name,
          occasion_type: initialized.occasion_type,
        });
      } else {
        setReminders(
          data.reminders.map((r) => ({
            reminder_days_before: r.reminder_days_before,
            is_enabled: r.is_enabled,
          }))
        );
      }
    } catch (err: any) {
      console.error("Error loading reminders:", err);
      toast.error("Failed to load reminders. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await occasionRemindersAPI.updateReminders(occasionId, {
        occasion_id: occasionId,
        reminders: reminders,
      });
      toast.success("Reminders updated successfully!");
      onClose();
    } catch (err: any) {
      console.error("Error saving reminders:", err);
      toast.error(err.message || "Failed to save reminders. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddReminder = () => {
    if (newReminderDays < 0 || newReminderDays > 365) {
      toast.error("Days must be between 0 and 365");
      return;
    }
    
    // Check if reminder with same days already exists
    if (reminders.some((r) => r.reminder_days_before === newReminderDays)) {
      toast.error("A reminder with this number of days already exists");
      return;
    }

    setReminders([
      ...reminders,
      { reminder_days_before: newReminderDays, is_enabled: true },
    ]);
    setNewReminderDays(1);
  };

  const handleRemoveReminder = (index: number) => {
    setReminders(reminders.filter((_, i) => i !== index));
  };

  const handleToggleEnabled = (index: number) => {
    const updated = [...reminders];
    updated[index].is_enabled = !updated[index].is_enabled;
    setReminders(updated);
  };

  const formatDays = (days: number): string => {
    if (days === 0) return "On the day";
    if (days === 1) return "1 day before";
    if (days === 7) return "1 week before";
    if (days === 30) return "1 month before";
    if (days === 60) return "2 months before";
    if (days === 90) return "3 months before";
    return `${days} days before`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#E9EAEB]">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-[#9D3567]" />
            <h2 className="text-xl font-lora font-semibold text-[#322D29]">
              Manage Occasion Reminders
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-[#999]" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#9D3567]"></div>
              <p className="mt-4 text-[#999] font-hellix">Loading reminders...</p>
            </div>
          ) : (
            <>
              {occasionInfo && (
                <div className="mb-6 p-4 bg-[#F8F8F8] rounded-lg">
                  <p className="text-sm font-hellix text-[#999] mb-1">Occasion</p>
                  <p className="text-base font-lora font-semibold text-[#322D29]">
                    {occasionInfo.occasion_type} for {occasionInfo.recipient_name}
                  </p>
                  <p className="text-sm font-hellix text-[#999] mt-1">
                    Date: {new Date(occasionInfo.occasion_date).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-lg font-lora font-semibold text-[#322D29] mb-4">
                  Reminder Settings
                </h3>
                
                {reminders.length === 0 ? (
                  <p className="text-sm font-hellix text-[#999] py-4">
                    No reminders configured. Add reminders below.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {reminders.map((reminder, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-4 border border-[#E9EAEB] rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={reminder.is_enabled}
                            onChange={() => handleToggleEnabled(index)}
                            className="w-4 h-4 text-[#9D3567] border-gray-300 rounded focus:ring-[#9D3567]"
                          />
                          <span className="font-hellix text-[#322D29]">
                            {formatDays(reminder.reminder_days_before)}
                          </span>
                        </div>
                        <button
                          onClick={() => handleRemoveReminder(index)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add New Reminder */}
              <div className="mb-6 p-4 border border-[#E9EAEB] rounded-lg bg-[#F8F8F8]">
                <h4 className="text-sm font-hellix font-semibold text-[#322D29] mb-3">
                  Add New Reminder
                </h4>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    max="365"
                    value={newReminderDays}
                    onChange={(e) => setNewReminderDays(parseInt(e.target.value) || 0)}
                    placeholder="Days before"
                    className="flex-1 px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                  />
                  <button
                    onClick={handleAddReminder}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors font-hellix font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
                <p className="text-xs font-hellix text-[#999] mt-2">
                  Enter the number of days before the occasion to receive a reminder (0-365)
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-[#E9EAEB]">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-hellix font-semibold text-[#999] hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex items-center gap-2 px-6 py-2 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors font-hellix font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

