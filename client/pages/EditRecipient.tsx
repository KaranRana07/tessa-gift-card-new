import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useAppContext, Recipient } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { DatePicker } from "../components/DatePicker";
import { usersAPI, relationshipsAPI } from "../services/api";

interface Relationship {
  id: number;
  name: string;
  display_name: string;
  description?: string;
  is_active: boolean;
  sort_order: number;
}

export default function EditRecipient() {
  const { user, recipients, setRecipients, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const { recipientId } = useParams<{ recipientId: string }>();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [relationshipId, setRelationshipId] = useState<number | null>(null);
  const [relationshipCustom, setRelationshipCustom] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState<string>("");
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadingRelationships, setLoadingRelationships] = useState(true);
  const [loadingRecipient, setLoadingRecipient] = useState(true);

  useEffect(() => {
    // Wait for session restoration to complete
    if (isInitializing) return;
    
    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
      return;
    }

    // Load relationships from API first
    const loadRelationships = async () => {
      try {
        setLoadingRelationships(true);
        const data = await relationshipsAPI.getRelationships();
        setRelationships(data);
      } catch (err: any) {
        console.error("Error loading relationships:", err);
        setError("Failed to load relationships. Please refresh the page.");
        toast.error("Failed to load relationships. Please refresh the page.");
      } finally {
        setLoadingRelationships(false);
      }
    };

    // Load relationships first
    if (user && relationships.length === 0) {
      loadRelationships();
    }
  }, [user, isInitializing, navigate, relationships.length]);

  // Load recipient data after relationships are loaded
  useEffect(() => {
    if (!user || isInitializing || relationships.length === 0 || !recipientId) {
      return;
    }

    const loadRecipient = async () => {
      try {
        setLoadingRecipient(true);
        // Always fetch from API to get the latest data
        const recipientsData = await usersAPI.getRecipients();
        const foundRecipient = recipientsData.find((r: any) => String(r.id) === recipientId);
        
        if (!foundRecipient) {
          setError("Recipient not found");
          toast.error("Recipient not found");
          setTimeout(() => navigate("/recipients"), 2000);
          return;
        }

        // Set form fields from API data
        setFirstName(foundRecipient.first_name || "");
        setLastName(foundRecipient.last_name || "");
        setEmail(foundRecipient.email || "");
        setDateOfBirth(foundRecipient.date_of_birth || "");
        
        // Set relationship
        if (foundRecipient.relationship_id) {
          setRelationshipId(foundRecipient.relationship_id);
          setRelationshipCustom("");
        } else if (foundRecipient.relationship_custom) {
          // Find "other" relationship option
          const otherRel = relationships.find(r => r.name === 'other');
          if (otherRel) {
            setRelationshipId(otherRel.id);
            setRelationshipCustom(foundRecipient.relationship_custom);
          } else {
            // If "other" not found, set custom and relationshipId will be set when relationships load
            setRelationshipCustom(foundRecipient.relationship_custom);
          }
        } else {
          setRelationshipId(null);
          setRelationshipCustom("");
        }
      } catch (err: any) {
        console.error("Error loading recipient:", err);
        setError("Failed to load recipient data.");
        toast.error("Failed to load recipient data.");
      } finally {
        setLoadingRecipient(false);
      }
    };

    loadRecipient();
  }, [user, isInitializing, navigate, recipientId, relationships]);

  // Show loading while initializing
  if (isInitializing) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-gradient-to-br from-[#9D3567] to-[#6F1536] text-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
              <p className="mt-4 text-sm text-white">Loading...</p>
            </div>
          </div>
        </main>
      </>
    );
  }

  // If not initializing and no user/token, redirect (will happen in useEffect)
  if (!user) {
    return null;
  }

  if (loadingRecipient || loadingRelationships) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-gradient-to-br from-[#9D3567] to-[#6F1536] text-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
              <p className="mt-4 text-sm text-white">Loading...</p>
            </div>
          </div>
        </main>
      </>
    );
  }

  const selectedRelationship = relationships.find(r => r.id === relationshipId);
  const isOtherSelected = selectedRelationship?.name === "other";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!firstName || !lastName || (!relationshipId && !relationshipCustom)) {
      setError("Please fill in required fields");
      return;
    }

    if (relationshipId === relationships.find(r => r.name === 'other')?.id && !relationshipCustom.trim()) {
      setError("Please specify the custom relationship.");
      return;
    }

    setLoading(true);
    setError("");
    
    try {

      // Handle relationship first to determine what to send
      const otherRelationship = relationships.find(r => r.name === 'other');
      const isOtherSelected = relationshipId === otherRelationship?.id;

      const updateData: {
        first_name: string;
        last_name: string;
        email?: string | null;
        date_of_birth?: string | null;
        relationship_id?: number | null;
        relationship_custom?: string | null;
      } = {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      };

      // Handle email - send null if empty (backend expects None/null for optional)
      if (email && email.trim()) {
        updateData.email = email.trim();
      } else {
        updateData.email = null;
      }

      // Handle date of birth - send null if empty
      if (dateOfBirth && dateOfBirth.trim()) {
        updateData.date_of_birth = dateOfBirth.trim();
      } else {
        updateData.date_of_birth = null;
      }

      // Handle relationship - must send one or the other, or null for both
      if (isOtherSelected) {
        // "Other" selected - use custom relationship
        updateData.relationship_custom = relationshipCustom.trim() || null;
        updateData.relationship_id = null;
      } else if (relationshipId) {
        // Predefined relationship selected
        updateData.relationship_id = relationshipId;
        updateData.relationship_custom = null;
      } else {
        // No relationship selected - this shouldn't happen due to validation
        setError("Please select a relationship");
        setLoading(false);
        return;
      }

      await usersAPI.updateRecipient(parseInt(recipientId!), updateData);
      
      toast.success("Recipient updated successfully!");
      
      // Refresh recipients in context before navigating
      if (setRecipients) {
        try {
          const updatedRecipients = await usersAPI.getRecipients();
          const transformedRecipients = updatedRecipients.map((r: any) => {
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
        } catch (refreshErr) {
          console.error("Error refreshing recipients:", refreshErr);
          // Continue with navigation even if refresh fails
        }
      }
      
      // Navigate back to recipients page
      navigate("/recipients");
    } catch (err: any) {
      console.error("Failed to update recipient:", err);
      const errorMessage = err.message || "Failed to update recipient.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleRelationshipChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setRelationshipId(value ? Number(value) : null);
    setRelationshipCustom(""); // Clear custom relationship when a predefined one is selected
  };

  return (
    <>
      <Header />
      <main className="min-h-screen relative bg-white">
        {/* Background */}
        <div className="absolute inset-0 bg-[#F6F2F0]"></div>
        
        {/* Background Pattern */}
        <img
          src="https://api.builder.io/api/v1/image/assets/TEMP/25805b85ee9b7ab1a9bb9121e0ef8891b372b99b?width=4144"
          alt=""
          className="absolute top-14 left-0 w-full max-w-[2072px] h-auto opacity-55 pointer-events-none"
        />

        <div className="relative z-10 max-w-[954px] mx-auto px-4 py-16">
          <div className="bg-white rounded-[10px] p-16">
            <div className="max-w-[725px] mx-auto">
              {/* Header */}
              <div className="text-center mb-11">
                <h1 className="text-[32px] font-lora font-semibold text-[#9D3567] leading-[55px] mb-2">
                  Edit Recipient
                </h1>
                <p className="text-base text-[#322D29] font-nunito leading-[33.75px]">
                  Update recipient information
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-11">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                    {error}
                  </div>
                )}

                <div className="space-y-5">
                  {/* First Name */}
                  <div className="relative">
                    <label className="absolute -top-3 left-3 bg-white px-1 text-sm font-medium text-[#313131] font-lora z-10">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="John"
                      className="w-full h-[52px] px-4 pt-3 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] placeholder:text-[#999] font-nunito"
                      required
                    />
                  </div>

                  {/* Last Name */}
                  <div className="relative">
                    <label className="absolute -top-3 left-3 bg-white px-1 text-sm font-medium text-[#313131] font-lora z-10">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Doe"
                      className="w-full h-[52px] px-4 pt-3 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] placeholder:text-[#999] font-nunito"
                      required
                    />
                  </div>

                  {/* Relationship */}
                  <div className="relative">
                    <label className="absolute -top-3 left-3 bg-white px-1 text-sm font-medium text-[#313131] font-lora z-10">
                      Relationship *
                    </label>
                    <select
                      value={relationshipId || ""}
                      onChange={handleRelationshipChange}
                      disabled={loadingRelationships}
                      className="w-full h-[52px] px-4 pt-3 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] font-nunito appearance-none bg-white disabled:opacity-50"
                      required
                    >
                      <option value="">Select relationship</option>
                      {relationships.map((rel) => (
                        <option key={rel.id} value={rel.id}>
                          {rel.display_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Custom Relationship Input (shown when "Other" is selected) */}
                  {isOtherSelected && (
                    <div className="relative">
                      <label className="absolute -top-3 left-3 bg-white px-1 text-sm font-medium text-[#313131] font-lora z-10">
                        Specify Relationship *
                      </label>
                      <input
                        type="text"
                        value={relationshipCustom}
                        onChange={(e) => setRelationshipCustom(e.target.value)}
                        placeholder="e.g., Cousin, Neighbor, etc."
                        maxLength={50}
                        className="w-full h-[52px] px-4 pt-3 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] placeholder:text-[#999] font-nunito"
                        required
                      />
                    </div>
                  )}

                  {/* Email Address */}
                  <div className="relative">
                    <label className="absolute -top-3 left-3 bg-white px-1 text-sm font-medium text-[#313131] font-lora z-10">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jane@example@gmail.com"
                      className="w-full h-[52px] px-4 pt-3 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] placeholder:text-[#999] font-nunito"
                    />
                  </div>

                  {/* Date of Birth */}
                  <div className="relative">
                    <div className="absolute -top-3 left-3 bg-white px-1 text-sm font-medium text-[#313131] font-lora z-10">
                      Date of Birth (Optional)
                    </div>
                    <DatePicker
                      value={dateOfBirth}
                      onChange={(date) => setDateOfBirth(date || "")}
                      placeholder="Select date of birth"
                      maxDate={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                </div>

                {/* Helper Text */}
                <p className="text-sm text-[#0D1217] font-nunito">
                  To invite them to fill their own preferences
                </p>

                {/* Action Buttons */}
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    onClick={() => navigate("/recipients")}
                    className="w-[246px] h-[54px] bg-[#9D3567] text-white rounded font-nunito font-semibold uppercase text-base tracking-wide hover:bg-[#8B2F5B] transition-all"
                  >
                    cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-[246px] h-[54px] bg-[#9D3567] text-white rounded font-nunito font-semibold uppercase text-base tracking-wide hover:bg-[#8B2F5B] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? "Updating..." : "continue"}
                    {!loading && <ArrowRight className="w-5 h-5" />}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

