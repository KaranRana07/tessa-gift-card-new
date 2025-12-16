import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Calendar, ArrowRight, Trash2, Bell } from "lucide-react";
import { toast } from "sonner";
import { useAppContext, Occasion } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { DatePicker } from "../components/DatePicker";
import ManageRemindersModal from "../components/ManageRemindersModal";
import { occasionsAPI, usersAPI } from "../services/api";

export default function Occasions() {
  const { user, occasions, addOccasion, setOccasions, recipients, setRecipients, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [remindersModalOccasionId, setRemindersModalOccasionId] = useState<number | null>(null);

  const [newOccasion, setNewOccasion] = useState({
    recipientId: "",
    occasionTypeId: "",
    customTypeName: "",
    date: "",
    notes: "",
    recurAnnually: false,
  });
  const [occasionTypes, setOccasionTypes] = useState<Array<{
    id: number;
    name: string;
    has_fixed_date: boolean;
    fixed_month?: number | null;
    fixed_day?: number | null;
    is_recurring: boolean;
  }>>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);

  useEffect(() => {
    // Wait for session restoration to complete
    if (isInitializing) return;
    
    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
    }
  }, [user, isInitializing, navigate]);

  // Load recipients when page loads
  useEffect(() => {
    const loadRecipients = async () => {
      if (!user || isInitializing) return;
      
      // Only load if recipients are not already loaded
      if (recipients.length > 0) return;
      
      try {
        const recipientsData = await usersAPI.getRecipients();
        
        // Transform recipients to match App context format
        const transformedRecipients = recipientsData.map((r: any) => {
          const relationshipDisplay = r.relationship_type?.display_name || r.relationship_custom || "";
          
          return {
            id: String(r.id),
            name: `${r.first_name} ${r.last_name}`,
            relationship: relationshipDisplay,
            email: r.email,
            photo: "",
            benefactorSurveyCompleted: false,
            recipientSurveyCompleted: false,
            preferences: {
              occasions: [],
            },
            upcomingOccasions: 0,
          };
        });
        
        setRecipients(transformedRecipients);
      } catch (err: any) {
        console.error("Error loading recipients:", err);
        toast.error("Failed to load recipients. Please refresh the page.");
      }
    };
    
    if (user && !isInitializing) {
      loadRecipients();
    }
  }, [user, isInitializing, recipients.length, setRecipients]);

  // Load occasion types when page loads
  useEffect(() => {
    const loadOccasionTypes = async () => {
      if (!user || isInitializing) return;
      
      try {
        setLoadingTypes(true);
        const types = await occasionsAPI.getOccasionTypes();
        setOccasionTypes(types);
      } catch (err: any) {
        console.error("Error loading occasion types:", err);
        toast.error("Failed to load occasion types.");
      } finally {
        setLoadingTypes(false);
      }
    };
    
    if (user && !isInitializing) {
      loadOccasionTypes();
    }
  }, [user, isInitializing]);

  // Check for query parameters to pre-fill form
  useEffect(() => {
    const recipientIdParam = searchParams.get("recipientId");
    const showFormParam = searchParams.get("showForm");
    
    if (recipientIdParam && showFormParam === "true") {
      setNewOccasion(prev => ({
        ...prev,
        recipientId: recipientIdParam,
      }));
      setShowForm(true);
      // Remove query params from URL
      navigate("/occasions", { replace: true });
    }
  }, [searchParams, navigate]);

  // Load occasions when page loads
  useEffect(() => {
    const loadOccasions = async () => {
      if (!user || isInitializing) return;
      
      try {
        const occasionsData = await occasionsAPI.getOccasions();
        
        // Transform occasions to match App context format
        const transformedOccasions = occasionsData.map((o: any) => ({
          id: String(o.id),
          recipientId: String(o.recipient_id),
          recipientName: o.recipient ? `${o.recipient.first_name} ${o.recipient.last_name}` : undefined,
          type: o.occasion_type_ref?.name || o.occasion_type,
          // Use next_occurrence_date for recurring occasions, otherwise use occasion_date
          date: o.next_occurrence_date || o.occasion_date,
          budget: o.budget ? String(o.budget) : undefined,
          notes: o.notes,
          giftStatus: (o.gift_status || "no-ideas") as any,
        }));
        
        setOccasions(transformedOccasions);
      } catch (err: any) {
        console.error("Error loading occasions:", err);
        toast.error("Failed to load occasions. Please refresh the page.");
      }
    };
    
    if (user && !isInitializing) {
      loadOccasions();
    }
  }, [user, isInitializing, setOccasions]);

  // Get selected occasion type details (calculated here for use in handler)
  const getSelectedOccasionType = () => {
    if (!newOccasion.occasionTypeId || newOccasion.occasionTypeId === "custom") return null;
    return occasionTypes.find(t => String(t.id) === newOccasion.occasionTypeId) || null;
  };

  const handleAddOccasion = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!newOccasion.recipientId) {
      setError("Please select a recipient");
      return;
    }
    
    const selectedTypeId = newOccasion.occasionTypeId;
    const isCustom = selectedTypeId === "custom";
    
    if (!selectedTypeId) {
      setError("Please select an occasion type");
      return;
    }
    
    if (isCustom && !newOccasion.customTypeName.trim()) {
      setError("Please enter a custom occasion name");
      return;
    }
    
    // Check if selected type requires date
    const selectedType = getSelectedOccasionType();
    const requiresDate = !selectedType || !selectedType.has_fixed_date;
    
    if (requiresDate && !newOccasion.date) {
      setError("Please select a date");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Prepare API data
      const apiData: any = {
        recipient_id: parseInt(newOccasion.recipientId),
        notes: newOccasion.notes || undefined,
        recur_annually: newOccasion.recurAnnually,
      };
      
      if (isCustom) {
        apiData.occasion_type = newOccasion.customTypeName.trim();
        apiData.occasion_date = newOccasion.date;
      } else {
        apiData.occasion_type_id = parseInt(selectedTypeId);
        // Date will be set by backend for fixed-date types, but we still send it
        if (requiresDate) {
          apiData.occasion_date = newOccasion.date;
        } else {
          // For fixed date types, backend will set the date, but we need to provide a date
          // The backend will override it, but the field is required
          apiData.occasion_date = newOccasion.date || new Date().toISOString().split('T')[0];
        }
      }
      
      // Call API to create occasion
      const createdOccasion = await occasionsAPI.createOccasion(apiData);

      // Transform API response to match App context format
      const occasion: Occasion = {
        id: String(createdOccasion.id),
        recipientId: String(createdOccasion.recipient_id),
        type: createdOccasion.occasion_type,
        date: createdOccasion.occasion_date,
        notes: createdOccasion.notes,
        giftStatus: "no-ideas",
      };

      // Add to context
      addOccasion(occasion);
      
      // Reset form
      setNewOccasion({
        recipientId: "",
        occasionTypeId: "",
        customTypeName: "",
        date: "",
        notes: "",
        recurAnnually: false,
      });
      
      // Reload occasions to get updated list
      const occasionsData = await occasionsAPI.getOccasions();
      const transformedOccasions = occasionsData.map((o: any) => ({
        id: String(o.id),
        recipientId: String(o.recipient_id),
        recipientName: o.recipient ? `${o.recipient.first_name} ${o.recipient.last_name}` : undefined,
        type: o.occasion_type_ref?.name || o.occasion_type,
        // Use next_occurrence_date for recurring occasions, otherwise use occasion_date
        date: o.next_occurrence_date || o.occasion_date,
        budget: o.budget ? String(o.budget) : undefined,
        notes: o.notes,
        giftStatus: (o.gift_status || "no-ideas") as any,
      }));
      setOccasions(transformedOccasions);
      setShowForm(false);
      toast.success("Occasion created successfully!");
    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || err.message || "Failed to create occasion. Please try again.";
      setError(errorMessage);
      toast.error(errorMessage);
      console.error("Error creating occasion:", err);
    } finally {
      setLoading(false);
    }
  };
  
  // Get selected occasion type details for display
  const selectedOccasionType = getSelectedOccasionType();
  const isFixedDateType = selectedOccasionType?.has_fixed_date || false;
  const isCustomType = newOccasion.occasionTypeId === "custom";
  
  // Calculate fixed date display
  const getFixedDateDisplay = () => {
    if (!selectedOccasionType || !selectedOccasionType.has_fixed_date) return "";
    if (!selectedOccasionType.fixed_month || !selectedOccasionType.fixed_day) return "";
    
    // Calculate next occurrence
    const currentYear = new Date().getFullYear();
    const fixedDate = new Date(currentYear, selectedOccasionType.fixed_month - 1, selectedOccasionType.fixed_day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (fixedDate < today) {
      fixedDate.setFullYear(currentYear + 1);
    }
    
    return fixedDate.toISOString().split('T')[0];
  };
  
  // Auto-set date when fixed date type is selected
  useEffect(() => {
    if (isFixedDateType && !isCustomType && selectedOccasionType) {
      const fixedDate = getFixedDateDisplay();
      if (fixedDate && newOccasion.date !== fixedDate) {
        setNewOccasion(prev => ({ ...prev, date: fixedDate }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newOccasion.occasionTypeId, occasionTypes]);

  const handleDelete = async (id: string) => {
    try {
      // Call API to delete occasion
      await occasionsAPI.deleteOccasion(parseInt(id));
      
      // Update local state
      setOccasions(occasions.filter((o) => o.id !== id));
      setDeleteId(null);
      toast.success("Occasion deleted successfully!");
    } catch (err: any) {
      console.error("Error deleting occasion:", err);
      toast.error("Failed to delete occasion. Please try again.");
    }
  };

  const sortedOccasions = [...occasions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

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

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-16">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-[32px] font-lora font-semibold leading-[55px] text-[#9D3567]">
                Occasions
              </h1>
              <p className="text-base font-hellix font-normal leading-[33.75px] text-[#322D29]">
                Mark the moments that matter
              </p>
            </div>
            {sortedOccasions.length > 0 && (
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center justify-center gap-2 h-[54px] px-6 bg-[#9D3567] text-white rounded text-base font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] transition-all"
              >
                Add Occasion
              </button>
            )}
          </div>

          {/* Form - Only shown when showForm is true */}
          {showForm && (
            <div className="bg-white rounded-[10px] p-16 mb-8">
              <div className="max-w-[725px] mx-auto">
                <div className="flex flex-col items-center gap-2 mb-[34px]">
                  <h2 className="text-[28px] font-lora font-semibold leading-[55px] text-[#9D3567] text-center">
                    Record an Occasion
                  </h2>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                    {error}
                  </div>
                )}
                
                <form onSubmit={handleAddOccasion} className="flex flex-col gap-[21px]">
                  {/* Recipient and Occasion Type Row */}
                  <div className="flex items-center gap-[25px]">
                    {/* Recipient */}
                    <div className="relative w-[350px]">
                      <div className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10">
                        <label className="text-sm font-lora font-medium leading-[22px] tracking-[-0.084px] text-[#313131]">
                          Recipient *
                        </label>
                      </div>
                      <select
                        value={newOccasion.recipientId}
                        onChange={(e) =>
                          setNewOccasion({
                            ...newOccasion,
                            recipientId: e.target.value,
                          })
                        }
                        className="w-full h-[52px] px-4 border border-[rgba(157,53,103,0.5)] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] font-hellix text-base leading-6 tracking-[-0.176px] appearance-none bg-white"
                      >
                        <option value="">Select recipient</option>
                        {recipients.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Occasion Type */}
                    <div className="relative w-[350px]">
                      <div className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10">
                        <label className="text-sm font-lora font-medium leading-[22px] tracking-[-0.084px] text-[#313131]">
                          Occasion Type *
                        </label>
                      </div>
                      <select
                        value={newOccasion.occasionTypeId}
                        onChange={(e) => {
                          const selectedId = e.target.value;
                          const selectedType = selectedId && selectedId !== "custom" 
                            ? occasionTypes.find(t => String(t.id) === selectedId)
                            : null;
                          // Auto-set recur_annually based on occasion type
                          const shouldRecur = selectedType 
                            ? (selectedType.is_recurring || selectedType.has_fixed_date)
                            : false;
                          setNewOccasion({
                            ...newOccasion,
                            occasionTypeId: selectedId,
                            customTypeName: selectedId === "custom" ? newOccasion.customTypeName : "",
                            date: selectedId === "custom" ? newOccasion.date : "",
                            recurAnnually: shouldRecur,
                          });
                        }}
                        disabled={loadingTypes}
                        className="w-full h-[52px] px-4 border border-[rgba(157,53,103,0.5)] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] font-hellix text-base leading-6 tracking-[-0.176px] appearance-none bg-white disabled:opacity-50"
                      >
                        <option value="">Select occasion type</option>
                        {occasionTypes.map((type) => {
                          const displayName = type.has_fixed_date && type.fixed_month && type.fixed_day
                            ? `${type.name} (${new Date(2000, type.fixed_month - 1, type.fixed_day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`
                            : type.name;
                          return (
                            <option key={type.id} value={String(type.id)}>
                              {displayName}
                            </option>
                          );
                        })}
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                  </div>

                  {/* Custom Type Name (only if Custom is selected) */}
                  {isCustomType && (
                    <div className="relative">
                      <div className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10">
                        <label className="text-sm font-lora font-medium leading-[22px] tracking-[-0.084px] text-[#313131]">
                          Custom Occasion Name *
                        </label>
                      </div>
                      <input
                        type="text"
                        value={newOccasion.customTypeName}
                        onChange={(e) =>
                          setNewOccasion({
                            ...newOccasion,
                            customTypeName: e.target.value,
                          })
                        }
                        placeholder="e.g., Graduation, Promotion"
                        className="w-full h-[52px] px-4 border border-[rgba(157,53,103,0.5)] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] font-hellix text-base leading-6 tracking-[-0.176px]"
                      />
                    </div>
                  )}

                  {/* Date */}
                  <div className="relative">
                    <div className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10">
                      <label className="text-sm font-lora font-medium leading-[22px] tracking-[-0.084px] text-[#313131]">
                        Date {isFixedDateType ? "" : "*"}
                      </label>
                    </div>
                    <DatePicker
                      value={newOccasion.date}
                      onChange={(date) => {
                        setNewOccasion({
                          ...newOccasion,
                          date: date || "",
                        });
                      }}
                      minDate={new Date()}
                      disabled={isFixedDateType}
                      placeholder="Select a future date"
                    />
                    {isFixedDateType && selectedOccasionType && (
                      <p className="mt-1 text-xs text-[#999] font-hellix">
                        Date is automatically set to {selectedOccasionType.fixed_month && selectedOccasionType.fixed_day 
                          ? new Date(2000, selectedOccasionType.fixed_month - 1, selectedOccasionType.fixed_day).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
                          : ''} each year
                      </p>
                    )}
                  </div>

                  {/* Notes */}
                  <div className="relative">
                    <div className="absolute -top-3 left-[13px] bg-white px-[3px] py-[2px] z-10">
                      <label className="text-sm font-lora font-medium leading-[22px] tracking-[-0.084px] text-[#313131]">
                        Note
                      </label>
                    </div>
                    <textarea
                      value={newOccasion.notes}
                      onChange={(e) =>
                        setNewOccasion({
                          ...newOccasion,
                          notes: e.target.value,
                        })
                      }
                      placeholder="Any Special Details......................"
                      className="w-full h-[103px] px-4 py-3 border border-[rgba(157,53,103,0.5)] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] placeholder:text-[#999] font-hellix text-base leading-6 tracking-[-0.176px] resize-none"
                    />
                  </div>

                  {/* Recur Annually Checkbox */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="recurAnnually"
                      checked={newOccasion.recurAnnually}
                      onChange={(e) =>
                        setNewOccasion({
                          ...newOccasion,
                          recurAnnually: e.target.checked,
                        })
                      }
                      className="w-5 h-5 text-[#9D3567] border-[rgba(157,53,103,0.5)] rounded focus:ring-2 focus:ring-[#9D3567]/30 cursor-pointer"
                    />
                    <label
                      htmlFor="recurAnnually"
                      className="text-sm font-lora font-medium leading-[22px] tracking-[-0.084px] text-[#313131] cursor-pointer"
                    >
                      Recur every year
                    </label>
                    {selectedOccasionType && (selectedOccasionType.is_recurring || selectedOccasionType.has_fixed_date) && (
                      <span className="text-xs text-[#999] font-hellix">
                        (Recommended for {selectedOccasionType.name})
                      </span>
                    )}
                  </div>

                  {/* Buttons */}
                  <div className="flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="w-[246px] h-[54px] bg-[#9D3567] rounded text-white text-base font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] transition-all flex items-center justify-center"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-[246px] h-[54px] bg-[#9D3567] rounded text-white text-base font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] transition-all flex items-center justify-center disabled:opacity-50"
                    >
                      {loading ? "Creating..." : "RECORD OCCASION"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!showForm && sortedOccasions.length === 0 && (
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-16 text-center shadow-sm">
              <div className="w-20 h-20 bg-[#F8F8F8] rounded-2xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-[#9D3567] opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 className="text-3xl font-lora font-semibold text-[#322D29] mb-4">
                Begin Recording Occasions
              </h2>
              <p className="text-lg text-[#322D29] mb-10 max-w-md mx-auto font-hellix leading-relaxed">
                Mark the moments that matter and never miss an important date.
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center justify-center gap-2.5 h-[54px] px-[53px] bg-[#9D3567] rounded text-white text-sm font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] transition-colors"
              >
                Record Your First Occasion
              </button>
            </div>
          )}

          {/* Occasions List */}
          {!showForm && sortedOccasions.length > 0 && (
            <div className="space-y-5">
              {sortedOccasions.map((occasion) => {
                // Use recipient name from API if available, otherwise try to find from context
                const recipientName = (occasion as any).recipientName || recipients.find(
                  (r) => r.id === occasion.recipientId
                )?.name || "Unknown";
                const date = new Date(occasion.date);
                const today = new Date();
                const daysUntil = Math.ceil(
                  (date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
                );

                return (
                  <div
                    key={occasion.id}
                    className="bg-white rounded-2xl border border-[#E9EAEB] p-8 hover:shadow-lg transition-all duration-300 group"
                  >
                    <div className="flex items-start gap-6">
                      {/* Calendar Icon */}
                      <div className="flex-shrink-0">
                        <Calendar className="w-6 h-6 text-[#9D3567]" />
                      </div>
                      
                      {/* Main Content */}
                      <div className="flex-1 flex items-start justify-between gap-6">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-4">
                            <h3 className="text-2xl font-lora font-semibold text-[#322D29]">
                              {recipientName} - {occasion.type}
                            </h3>
                            {daysUntil <= 7 && daysUntil >= 0 && (
                              <span className="px-3 py-1.5 bg-yellow-100 text-[#322D29] text-xs rounded-full font-bold">
                                Upcoming
                              </span>
                            )}
                          </div>
                          <div className="grid sm:grid-cols-2 gap-6 mt-6 text-sm">
                            <div>
                              <p className="text-[#999] font-hellix mb-1">Date</p>
                              <p className="font-semibold text-[#322D29] font-hellix">
                                {date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
                              </p>
                            </div>
                            <div>
                              <p className="text-[#999] font-hellix mb-1">Countdown</p>
                              <p className="font-semibold text-[#322D29] font-hellix">
                                {daysUntil} days
                              </p>
                            </div>
                          </div>
                          {occasion.notes && (
                            <p className="mt-5 text-sm text-[#322D29] font-hellix leading-relaxed">
                              {occasion.notes}
                            </p>
                          )}
                        </div>
                        
                        {/* Action Buttons */}
                        <div className="flex gap-3 flex-shrink-0">
                          <Link
                            to={`/gifts/${occasion.recipientId}/${occasion.id}`}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-[#9D3567] text-white rounded-lg text-sm font-hellix font-semibold uppercase tracking-[0.5px] hover:bg-[#8B2F5C] transition-all"
                          >
                            GIFT IDEAS
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => setRemindersModalOccasionId(parseInt(occasion.id))}
                            className="inline-flex items-center gap-2 px-4 py-3 bg-white border border-[#E9EAEB] text-[#322D29] rounded-lg text-sm font-hellix font-semibold hover:bg-[#F8F8F8] transition-all"
                            aria-label="Manage reminders"
                          >
                            <Bell className="w-4 h-4" />
                            REMINDERS
                          </button>
                          <button
                            onClick={() => setDeleteId(occasion.id)}
                            className="inline-flex items-center justify-center w-10 h-10 border border-[#E9EAEB] text-[#322D29] hover:bg-[#F8F8F8] transition-all rounded-lg"
                            aria-label="Delete occasion"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md p-8 border border-[#E9EAEB]">
            <h2 className="text-2xl font-lora font-semibold text-[#322D29] mb-2">
              Remove Occasion?
            </h2>
            <p className="text-[#322D29] mb-8 font-hellix">
              This will permanently remove this occasion from your records.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 px-4 py-2 border border-[#9D3567] rounded text-[#9D3567] hover:bg-[#9D3567]/5 transition-colors font-hellix font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteId)}
                className="flex-1 px-4 py-2 bg-[#9D3567] text-white rounded hover:bg-[#8B2F5C] transition-colors font-hellix font-semibold"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Reminders Modal */}
      {remindersModalOccasionId && (
        <ManageRemindersModal
          isOpen={!!remindersModalOccasionId}
          onClose={() => setRemindersModalOccasionId(null)}
          occasionId={remindersModalOccasionId}
        />
      )}

      <Footer />
    </>
  );
}
