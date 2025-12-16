import { Link, useNavigate } from "react-router-dom";
import { Gift, Mail, Heart } from "lucide-react";
import { toast } from "sonner";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useEffect, useState } from "react";
import { usersAPI, occasionsAPI, surveysAPI, wishlistAPI } from "../services/api";

export default function Recipients() {
  const { user, recipients, setRecipients, occasions, setOccasions, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [invitingRecipientId, setInvitingRecipientId] = useState<string | null>(null);

  useEffect(() => {
    // Wait for session restoration to complete
    if (isInitializing) return;
    
    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
      return;
    }

    const loadData = async () => {
      try {
        setLoading(true);
        const [recipientsData, occasionsData] = await Promise.all([
          usersAPI.getRecipients(),
          occasionsAPI.getOccasions(),
        ]);
        
        console.log('Recipients API response:', recipientsData);
        console.log('Number of recipients:', recipientsData.length);
        
        // Get wishlist data to check which recipients have wishlists
        let wishlistData: any[] = [];
        try {
          wishlistData = await wishlistAPI.getRecipientsWishlists();
        } catch (err) {
          console.error("Error loading wishlists:", err);
          // Continue without wishlist data
        }
        
        // Create a set of recipient IDs that have wishlist items
        const recipientsWithWishlists = new Set(
          wishlistData.map((item: any) => item.recipient_id)
        );
        
        // Transform recipients and check survey completion status
        const transformedRecipients = await Promise.all(
          recipientsData.map(async (r: any) => {
            // Get relationship display name: use relationship_type.display_name if available,
            // otherwise use relationship_custom, otherwise empty string
            const relationshipDisplay = r.relationship_type?.display_name || r.relationship_custom || "";
            
            // Check survey completion status for this recipient
            let benefactorSurveyCompleted = false;
            let recipientSurveyCompleted = false;
            try {
              const completionStatus = await surveysAPI.getCompletionStatus(r.id);
              benefactorSurveyCompleted = completionStatus.benefactor_survey_completed;
              recipientSurveyCompleted = completionStatus.recipient_survey_completed;
            } catch (err) {
              console.error("Error checking survey completion status:", err);
              // Default to false if check fails
            }
            
            return {
              id: String(r.id),
              name: `${r.first_name} ${r.last_name}`,
              relationship: relationshipDisplay,
              email: r.email,
              photo: "",
              benefactorSurveyCompleted,
              recipientSurveyCompleted,
              hasWishlist: recipientsWithWishlists.has(r.id),
              preferences: {
                occasions: [],
              },
              upcomingOccasions: occasionsData.filter((o: any) => o.recipient_id === r.id).length,
            };
          })
        );
        
        setRecipients(transformedRecipients);
        
        // Transform occasions
        const transformedOccasions = occasionsData.map((o: any) => ({
          id: String(o.id),
          recipientId: String(o.recipient_id),
          recipientName: o.recipient ? `${o.recipient.first_name} ${o.recipient.last_name}` : undefined,
          type: o.occasion_type,
          date: o.occasion_date,
          budget: o.budget ? String(o.budget) : undefined,
          notes: o.notes,
          giftStatus: (o.gift_status || "no-ideas") as any,
        }));
        
        setOccasions(transformedOccasions);
      } catch (err: any) {
        console.error("Error loading recipients:", err);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      loadData();
    }
  }, [user, isInitializing, navigate, setRecipients, setOccasions]);

  // Show loading while initializing
  if (isInitializing) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-[#F6F2F0] py-16 relative">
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

  // If not initializing and no user/token, redirect (will happen in useEffect)
  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-[#F6F2F0] py-16 relative">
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

  const handleDelete = async (id: string) => {
    try {
      await usersAPI.deleteRecipient(parseInt(id));
      setRecipients(recipients.filter((r) => r.id !== id));
      setDeleteId(null);
      toast.success("Recipient deleted successfully!");
    } catch (err: any) {
      console.error("Error deleting recipient:", err);
      toast.error("Failed to delete recipient. Please try again.");
    }
  };

  const handleEditRecipient = (recipientId: string) => {
    navigate(`/recipients/edit/${recipientId}`);
  };

  const handleFillSurvey = (recipientId: string) => {
    navigate(`/recipients/survey?recipientId=${recipientId}`);
  };

  const handleInviteToSurvey = async (recipientId: string) => {
    const recipient = recipients.find(r => r.id === recipientId);
    if (!recipient?.email) {
      toast.error("Please add an email address for this recipient first.");
      return;
    }

    try {
      setInvitingRecipientId(recipientId);
      const result = await usersAPI.inviteRecipientToSurvey(parseInt(recipientId));
      toast.success(`Survey invitation sent to ${recipient.email}!`);
    } catch (err: any) {
      console.error("Error sending survey invitation:", err);
      toast.error(err.message || "Failed to send survey invitation. Please try again.");
    } finally {
      setInvitingRecipientId(null);
    }
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#F6F2F0] py-16 relative">
        <div className="absolute inset-0 opacity-55 pointer-events-none">
          <img
            src="https://api.builder.io/api/v1/image/assets/TEMP/25805b85ee9b7ab1a9bb9121e0ef8891b372b99b?width=4144"
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-white"></div>
        </div>

        <div className="max-w-[1441px] mx-auto px-4 sm:px-8 lg:px-16 relative z-10">
          <div className="flex items-center justify-between mb-16">
            <div className="space-y-7">
              <h1 className="text-[56px] font-lora font-semibold leading-[55px] tracking-[-2.24px] text-[#9D3567]">
                Recipients
              </h1>
              <p className="text-xl font-hellix font-normal leading-[33.75px] text-[#322D29]">
                Curate gifts for the people you care about.
              </p>
            </div>
            <Link
              to="/recipients/add"
              className="flex items-center justify-center gap-2.5 h-[54px] px-[53px] bg-[#9D3567] rounded text-white text-sm font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] transition-colors"
            >
              ADD RECIPIENTS
            </Link>
          </div>

          {recipients.length === 0 ? (
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-16 text-center shadow-sm">
              <div className="w-20 h-20 bg-[#F8F8F8] rounded-2xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-[#9D3567] opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <h2 className="text-3xl font-lora font-semibold text-[#322D29] mb-4">
                Begin Your Gifting Circle
              </h2>
              <p className="text-lg text-[#322D29] mb-10 max-w-md mx-auto font-hellix leading-relaxed">
                Add recipients to discover thoughtful gifts tailored to those who matter most.
              </p>
              <Link
                to="/recipients/add"
                className="inline-flex items-center justify-center gap-2.5 h-[54px] px-[53px] bg-[#9D3567] rounded text-white text-sm font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] transition-colors"
              >
                Add Your First Recipient
              </Link>
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recipients.map((recipient) => {
                  const recipientOccasions = occasions.filter(
                    (o) => o.recipientId === recipient.id
                  );

                  return (
                    <div
                      key={recipient.id}
                      className="bg-white rounded-[10px] overflow-hidden shadow-sm hover:shadow-lg transition-shadow flex flex-col"
                    >
                      <div className="relative h-[133px] overflow-hidden">
                        <div className="absolute inset-0 bg-[#F7F6F4]"></div>
                        <img
                          src="https://api.builder.io/api/v1/image/assets/TEMP/9a260380f970cd16c383220d11608639336d742f?width=937"
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#9D3567]/60 to-[#9D3567]/90"></div>
                        <div className="absolute inset-0 flex flex-col items-start justify-center px-[42px]">
                          <h3 className="text-2xl font-lora font-semibold leading-[55px] text-white">
                            {recipient.name}
                          </h3>
                          <p className="text-sm font-hellix font-normal leading-[33.75px] text-white capitalize -mt-2">
                            {recipient.relationship}
                          </p>
                        </div>
                      </div>

                      <div className="p-8 flex flex-col flex-1">
                        <div className="space-y-6 flex-1">
                          <div>
                            <h4 className="text-sm font-lora font-medium leading-[22px] tracking-[-0.108px] text-[#313131] mb-1">
                              Upcoming Occasions
                            </h4>
                            <p className="text-sm font-hellix font-normal leading-[21px] tracking-[-0.176px] text-[#999]">
                              {recipientOccasions.length === 0 ? "Non scheduled" : `${recipientOccasions.length} occasion${recipientOccasions.length !== 1 ? "s" : ""}`}
                            </p>
                          </div>

                          {recipient.hasWishlist && (
                            <div className="flex items-center gap-3 mb-4">
                              <Link
                                to={`/recipient-wishlists?recipientId=${recipient.id}`}
                                className="flex items-center gap-2 text-sm font-hellix font-medium leading-[21px] text-[#322D29] hover:text-[#9D3567] transition-colors cursor-pointer"
                              >
                                <Heart className="w-[18px] h-[18px] text-[#9D3567]" />
                                View Wishlist
                              </Link>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col gap-3">
                              {!recipient.benefactorSurveyCompleted && (
                                <div className="flex items-center gap-2.5">
                                  <svg className="w-[18px] h-[18px] flex-shrink-0" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M16.418 4.21875H14.272C14.6038 3.77775 14.8008 3.22984 14.8008 2.63672C14.8008 1.18283 13.6179 0 12.1641 0C11.2883 0 10.6425 0.31377 10.1317 0.987434C9.70439 1.55106 9.39192 2.338 9 3.33229C8.60808 2.33796 8.29561 1.55106 7.86829 0.987434C7.3575 0.31377 6.71171 0 5.83594 0C4.38205 0 3.19922 1.18283 3.19922 2.63672C3.19922 3.22984 3.3962 3.77775 3.728 4.21875H1.58203C0.709699 4.21875 0 4.92845 0 5.80078V6.85547C0 7.54295 0.440895 8.12911 1.05469 8.3468V16.418C1.05469 17.2903 1.76439 18 2.63672 18H15.3633C16.2356 18 16.9453 17.2903 16.9453 16.418V8.3468C17.5591 8.12911 18 7.54295 18 6.85547V5.80078C18 4.92845 17.2903 4.21875 16.418 4.21875ZM9.96799 3.75258C10.7758 1.70304 11.083 1.05469 12.1641 1.05469C13.0364 1.05469 13.7461 1.76439 13.7461 2.63672C13.7461 3.50905 13.0364 4.21875 12.1641 4.21875H9.78353C9.84814 4.0565 9.90977 3.9003 9.96799 3.75258ZM5.83594 1.05469C6.91703 1.05469 7.22415 1.70304 8.03201 3.75258C8.09023 3.9003 8.15186 4.0565 8.21647 4.21875H5.83594C4.96361 4.21875 4.25391 3.50905 4.25391 2.63672C4.25391 1.76439 4.96361 1.05469 5.83594 1.05469ZM6.89062 16.9453H2.63672C2.34594 16.9453 2.10938 16.7087 2.10938 16.418V8.4375H6.89062V16.9453ZM6.89062 7.38281H1.58203C1.29125 7.38281 1.05469 7.14625 1.05469 6.85547V5.80078C1.05469 5.51 1.29125 5.27344 1.58203 5.27344H6.89062V7.38281ZM10.0547 16.9453H7.94531V5.27344C8.05581 5.27344 9.44859 5.27344 10.0547 5.27344V16.9453ZM15.8906 16.418C15.8906 16.7087 15.6541 16.9453 15.3633 16.9453H11.1094V8.4375H15.8906V16.418ZM16.9453 6.85547C16.9453 7.14625 16.7087 7.38281 16.418 7.38281H11.1094V5.27344H16.418C16.7087 5.27344 16.9453 5.51 16.9453 5.80078V6.85547Z" fill="#9D3567"/>
                                  </svg>
                                  <Link
                                    to={`/recipients/survey?recipientId=${recipient.id}`}
                                    className="text-sm font-hellix font-medium leading-[21px] text-[#322D29] hover:text-[#9D3567] transition-colors cursor-pointer"
                                  >
                                    Fill Survey
                                  </Link>
                                </div>
                              )}
                            </div>

                            <div className="flex flex-col gap-3">
                              {!recipient.recipientSurveyCompleted && (
                                <button
                                  onClick={() => handleInviteToSurvey(recipient.id)}
                                  disabled={invitingRecipientId === recipient.id}
                                  className="flex items-center gap-2.5 text-sm font-hellix font-medium leading-[21px] text-[#322D29] hover:text-[#9D3567] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <Mail className="w-[18px] h-[18px] flex-shrink-0" />
                                  <span>
                                    {invitingRecipientId === recipient.id ? "Sending..." : "Invite to fill survey"}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="mt-auto pt-6">
                          <div className="grid grid-cols-2 gap-4">
                            <button
                              onClick={() => handleEditRecipient(recipient.id)}
                              className="h-[48px] flex items-center justify-center border border-[#9D3567] rounded text-[#9D3567] text-sm font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#9D3567]/5 transition-colors cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setDeleteId(recipient.id)}
                              className="h-[48px] flex items-center justify-center bg-[#9D3567] rounded text-white text-sm font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] transition-colors cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>

      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md p-8 border border-[#E9EAEB]">
            <h2 className="text-2xl font-lora font-semibold text-[#322D29] mb-2">
              Remove Recipient?
            </h2>
            <p className="text-[#322D29] mb-8 font-hellix">
              This will remove the recipient and all associated gift history. This action cannot be undone.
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

      <Footer />
    </>
  );
}
