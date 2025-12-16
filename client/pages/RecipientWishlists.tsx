/**
 * Recipient Wishlists Page for Benefactors
 * Allows benefactors to view wishlists of their recipients
 */
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ExternalLink, Loader2, Users, Gift } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useAppContext } from "../App";
import { wishlistAPI, usersAPI } from "../services/api";

interface WishlistItem {
  id: number;
  recipient_id: number;
  recipient_name: string;
  recipient_email: string;
  title: string;
  description?: string;
  product_link?: string;
  product_image_url?: string;
  priority: number;
  created_at: string;
  updated_at: string;
}

export default function RecipientWishlists() {
  const { user, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [selectedRecipient, setSelectedRecipient] = useState<number | null>(null);
  const [recipients, setRecipients] = useState<Array<{ id: number; name: string; email: string }>>([]);

  useEffect(() => {
    if (isInitializing) return;

    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
      return;
    }

    // Verify user is a benefactor
    if (user.userType !== "benefactor") {
      toast.error("Only benefactors can view recipient wishlists");
      navigate("/");
      return;
    }

    // Check for recipient ID in URL params
    const recipientIdParam = searchParams.get('recipientId');
    if (recipientIdParam) {
      const recipientId = parseInt(recipientIdParam);
      if (!isNaN(recipientId)) {
        setSelectedRecipient(recipientId);
      }
    }

    // Load all recipients for the filter dropdown (independent of wishlist items)
    loadRecipients();
  }, [user, isInitializing, navigate, searchParams]);

  // Load all recipients for the filter dropdown
  const loadRecipients = async () => {
    try {
      const recipientsData = await usersAPI.getRecipients();
      const recipientsList = recipientsData.map((r: any) => ({
        id: r.id,
        name: `${r.first_name} ${r.last_name}`,
        email: r.email || '',
      }));
      setRecipients(recipientsList);
    } catch (err: any) {
      console.error("Error loading recipients:", err);
      // Don't show error toast here - just log it
    }
  };

  const loadData = async (recipientId?: number | null) => {
    try {
      setLoading(true);
      const wishlistData = await wishlistAPI.getRecipientsWishlists(recipientId || undefined);
      setItems(wishlistData);
    } catch (err: any) {
      console.error("Error loading wishlists:", err);
      toast.error("Failed to load wishlists");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.userType === "benefactor") {
      loadData(selectedRecipient);
    }
  }, [selectedRecipient, user]);

  const handleRecipientFilterChange = (recipientId: number | null) => {
    setLoading(true); // Show skeleton loader immediately
    setSelectedRecipient(recipientId);
    // Update URL without page reload
    const newUrl = recipientId 
      ? `/recipient-wishlists?recipientId=${recipientId}`
      : '/recipient-wishlists';
    navigate(newUrl, { replace: true });
  };

  if (isInitializing || loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-[#F6F2F0] py-16">
          <div className="max-w-6xl mx-auto px-4">
            {/* Header Skeleton */}
            <div className="mb-8">
              <div className="h-10 w-64 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="h-5 w-96 bg-gray-200 rounded animate-pulse"></div>
            </div>

            {/* Filter Skeleton */}
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <div className="flex items-center gap-4">
                <div className="w-5 h-5 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-5 w-32 bg-gray-200 rounded animate-pulse"></div>
                <div className="flex-1 max-w-xs h-10 bg-gray-200 rounded animate-pulse"></div>
              </div>
            </div>

            {/* Recipient Section Skeleton */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
                <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse"></div>
                <div className="flex-1">
                  <div className="h-6 w-48 bg-gray-200 rounded animate-pulse mb-2"></div>
                  <div className="h-4 w-64 bg-gray-200 rounded animate-pulse"></div>
                </div>
                <div className="h-6 w-16 bg-gray-200 rounded-full animate-pulse"></div>
              </div>

              {/* Wishlist Items Skeleton */}
              <div className="grid md:grid-cols-2 gap-6">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-gray-50 rounded-lg p-6">
                    <div className="h-48 w-full bg-gray-200 rounded-lg mb-4 animate-pulse"></div>
                    <div className="h-6 w-3/4 bg-gray-200 rounded animate-pulse mb-2"></div>
                    <div className="h-4 w-full bg-gray-200 rounded animate-pulse mb-2"></div>
                    <div className="h-4 w-5/6 bg-gray-200 rounded animate-pulse"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const sortedItems = [...items].sort((a, b) => {
    // Sort by recipient name first, then by priority, then by creation date
    if (a.recipient_name !== b.recipient_name) {
      return a.recipient_name.localeCompare(b.recipient_name);
    }
    if (b.priority !== a.priority) {
      return b.priority - a.priority;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  // Group items by recipient
  const itemsByRecipient = new Map<number, WishlistItem[]>();
  sortedItems.forEach((item) => {
    if (!itemsByRecipient.has(item.recipient_id)) {
      itemsByRecipient.set(item.recipient_id, []);
    }
    itemsByRecipient.get(item.recipient_id)!.push(item);
  });

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#F6F2F0] py-16">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-lora font-semibold text-[#322D29] mb-2">
                Recipient Wishlists
              </h1>
              <p className="text-[#999] font-hellix">
                View wishlists created by your recipients
              </p>
            </div>
          </div>

          {/* Filter by Recipient */}
          {recipients.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <div className="flex items-center gap-4">
                <Users className="w-5 h-5 text-[#9D3567]" />
                <label className="text-sm font-lora font-medium text-[#322D29]">
                  Filter by Recipient:
                </label>
                <select
                  value={selectedRecipient || ""}
                  onChange={(e) => handleRecipientFilterChange(e.target.value ? parseInt(e.target.value) : null)}
                  className="flex-1 max-w-xs px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                >
                  <option value="">All Recipients</option>
                  {recipients.map((recipient) => (
                    <option key={recipient.id} value={recipient.id}>
                      {recipient.name} ({recipient.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Wishlist Items */}
          {sortedItems.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <Gift className="w-16 h-16 text-[#9D3567] mx-auto mb-4 opacity-50" />
              <p className="text-[#322D29] font-hellix mb-2 text-lg">
                No wishlist items found
              </p>
              <p className="text-[#999] font-hellix text-sm">
                {selectedRecipient
                  ? "This recipient hasn't added any items to their wishlist yet."
                  : "Your recipients haven't added any items to their wishlists yet."}
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {Array.from(itemsByRecipient.entries()).map(([recipientId, recipientItems]) => {
                const recipient = recipients.find((r) => r.id === recipientId);
                return (
                  <div key={recipientId} className="bg-white rounded-lg shadow-sm p-6">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#E9EAEB]">
                      <div className="w-10 h-10 bg-gradient-to-br from-[#9D3567] to-[#8B2F5C] rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-lora font-semibold text-[#322D29]">
                          {recipient?.name || "Unknown Recipient"}
                        </h2>
                        <p className="text-sm font-hellix text-[#999]">
                          {recipient?.email || ""}
                        </p>
                      </div>
                      <div className="ml-auto">
                        <span className="px-3 py-1 bg-[#9D3567]/10 text-[#9D3567] rounded-full text-sm font-hellix font-semibold">
                          {recipientItems.length} {recipientItems.length === 1 ? "item" : "items"}
                        </span>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      {recipientItems.map((item) => (
                        <div
                          key={item.id}
                          className="bg-[#F6F2F0] rounded-lg p-6 hover:shadow-md transition-shadow flex flex-col h-full"
                        >
                          {item.product_image_url && (
                            <img
                              src={item.product_image_url}
                              alt={item.title}
                              className="w-full h-48 object-cover rounded-lg mb-4"
                            />
                          )}
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="text-lg font-lora font-semibold text-[#322D29] flex-1">
                              {item.title}
                            </h3>
                            {item.priority === 1 && (
                              <span className="ml-2 px-2 py-1 bg-[#9D3567] text-white text-xs font-hellix font-semibold rounded">
                                High Priority
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-[#322D29] font-hellix text-sm mb-4 line-clamp-3">
                              {item.description}
                            </p>
                          )}
                          {item.product_link && (
                            <a
                              href={item.product_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-[#9D3567] font-hellix text-sm hover:underline mb-4"
                            >
                              View Product <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

