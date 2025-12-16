import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAppContext, Recipient } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import PostRecipientModal from "../components/PostRecipientModal";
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

export default function AddRecipient() {
  const { user, addRecipient, isInitializing } = useAppContext();
  const navigate = useNavigate();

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
  const [showPostRecipientModal, setShowPostRecipientModal] = useState(false);
  const [newRecipientId, setNewRecipientId] = useState<string>("");
  const [newRecipientName, setNewRecipientName] = useState<string>("");

  useEffect(() => {
    // Wait for session restoration to complete
    if (isInitializing) return;
    
    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
      return;
    }

    // Load relationships from API
    const loadRelationships = async () => {
      try {
        setLoadingRelationships(true);
        const data = await relationshipsAPI.getRelationships();
        setRelationships(data);
      } catch (err: any) {
        console.error("Error loading relationships:", err);
        setError("Failed to load relationships. Please refresh the page.");
      } finally {
        setLoadingRelationships(false);
      }
    };

    if (user) {
      loadRelationships();
    }
  }, [user, isInitializing, navigate]);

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

  const selectedRelationship = relationships.find(r => r.id === relationshipId);
  const isOtherSelected = selectedRelationship?.name === "other";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prevent double submission
    if (loading) {
      return;
    }
    
    if (!firstName || !lastName || !relationshipId || !email) {
      setError("Please fill in all required fields");
      return;
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address");
      return;
    }

    if (isOtherSelected && !relationshipCustom.trim()) {
      setError("Please specify the custom relationship");
      return;
    }

    setLoading(true);
    setError("");
    
    try {
      const newRecipientData = await usersAPI.createRecipient({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        relationship_id: relationshipId,
        relationship_custom: isOtherSelected ? relationshipCustom.trim() : undefined,
        date_of_birth: dateOfBirth || undefined,
      });

      const relationshipDisplay = isOtherSelected 
        ? relationshipCustom.trim() 
        : selectedRelationship?.display_name || "";

      const newRecipient: Recipient = {
        id: String(newRecipientData.id),
        name: `${newRecipientData.first_name} ${newRecipientData.last_name}`,
        relationship: relationshipDisplay,
        email: newRecipientData.email,
        photo: "",
        benefactorSurveyCompleted: false,
        recipientSurveyCompleted: false,
        preferences: {
          occasions: [],
          emotionalInvestment: "",
          giftVibe: [],
          experienceVsObject: "",
          shoppingProfile: "",
          loveLangage: "",
          outcomeMatters: "",
          cultural: "",
          foodPreferences: [],
          personality: [],
          popCulture: "",
          favoriteStores: [],
          wouldntWant: [],
        },
        upcomingOccasions: 0,
      };

      // Add to context
      addRecipient(newRecipient);
      
      // Store recipient info for modal
      setNewRecipientId(String(newRecipientData.id));
      setNewRecipientName(`${newRecipientData.first_name} ${newRecipientData.last_name}`);
      
      // Show modal instead of navigating
      setShowPostRecipientModal(true);
    } catch (err: any) {
      setError(err.message || "Failed to create recipient. Please try again.");
    } finally {
      setLoading(false);
    }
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
                  Tell Us About Your Recipient
                </h1>
                <p className="text-base text-[#322D29] font-nunito leading-[33.75px]">
                  We'll use this to find perfect gifts
                </p>
              </div>

              {/* Error Display */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6 text-sm">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-11">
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
                      onChange={(e) => setRelationshipId(e.target.value ? parseInt(e.target.value) : null)}
                      disabled={loadingRelationships}
                      className="w-full h-[52px] px-4 pt-3 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] font-nunito appearance-none bg-white disabled:opacity-50"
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
                      />
                    </div>
                  )}

                  {/* Email Address */}
                  <div className="relative">
                    <label className="absolute -top-3 left-3 bg-white px-1 text-sm font-medium text-[#313131] font-lora z-10">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jane@example@gmail.com"
                      className="w-full h-[52px] px-4 pt-3 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#999] placeholder:text-[#999] font-nunito"
                      required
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
                    onClick={() => navigate("/dashboard")}
                    className="w-[246px] h-[54px] bg-[#9D3567] text-white rounded font-nunito font-semibold uppercase text-base tracking-wide hover:bg-[#8B2F5B] transition-all"
                  >
                    cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-[246px] h-[54px] bg-[#9D3567] text-white rounded font-nunito font-semibold uppercase text-base tracking-wide hover:bg-[#8B2F5B] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? "Creating..." : "continue"}
                    {!loading && <ArrowRight className="w-5 h-5" />}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      
      <PostRecipientModal
        isOpen={showPostRecipientModal}
        recipientName={newRecipientName}
        recipientId={newRecipientId}
        onClose={(shouldNavigate = true) => {
          setShowPostRecipientModal(false);
          if (shouldNavigate) {
            navigate("/recipients");
          }
        }}
      />
    </>
  );
}
