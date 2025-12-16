import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { paymentsAPI, quotaAPI, authAPI, usersAPI } from "../services/api";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { 
  Calendar, CreditCard, Users, Gift, ArrowRight, CheckCircle2, Clock, XCircle, 
  User, Lock, Eye, EyeOff, History, Edit2, Save, X
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface Purchase {
  id: number;
  type: string;
  status: string;
  subscription_status?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end: boolean;
  amount_cents: number;
  currency: string;
  created_at: string;
  plan?: {
    id: number;
    name: string;
    description?: string | null;
  };
  plan_price?: {
    id: number;
    label: string;
    billing_period?: string | null;
    ideas_total?: number | null;
    ideas_per_recipient?: number | null;
    recipients_limit?: number | null;
    validity_days?: number | null;
    price_cents: number;
    currency: string;
  };
}

interface PerRecipientQuota {
  recipient_id: number;
  recipient_name: string;
  ideas_used: number;
  ideas_limit: number | null;
  ideas_remaining: number | null;
}

interface UserProfile {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  is_verified: boolean;
  user_type?: {
    id: number;
    name: string;
    display_name: string;
  };
}

export default function Profile() {
  const navigate = useNavigate();
  const { user: contextUser } = useAppContext();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [perRecipientQuota, setPerRecipientQuota] = useState<PerRecipientQuota[]>([]);
  const [ideasPerRecipient, setIdeasPerRecipient] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Password change state
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  
  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedFirstName, setEditedFirstName] = useState("");
  const [editedLastName, setEditedLastName] = useState("");
  const [updatingProfile, setUpdatingProfile] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get user profile first to check user type
      const profileData = await authAPI.getCurrentUser();
      setUserProfile(profileData);
      setEditedFirstName(profileData.first_name);
      setEditedLastName(profileData.last_name);
      
      // Check if user is a recipient
      const isRecipient = profileData.user_type?.name === "recipient";
      
      if (isRecipient) {
        // Recipients don't have purchases or quota - set empty arrays
        setPurchases([]);
        setPerRecipientQuota([]);
      } else {
        // Benefactors can access purchases and quota
        try {
          const [purchasesData, perRecipientData] = await Promise.all([
            paymentsAPI.getPurchases().catch(() => []),
            quotaAPI.getPerRecipientQuota().catch(() => null)
          ]);
          
          setPurchases(purchasesData || []);
          
          if (perRecipientData) {
            setPerRecipientQuota(perRecipientData.recipients || []);
            setIdeasPerRecipient(perRecipientData.ideas_per_recipient);
          }
        } catch (err: any) {
          // If benefactor APIs fail, log but don't fail the whole page
          console.error("Error loading benefactor data:", err);
          setPurchases([]);
        }
      }
    } catch (err: any) {
      console.error("Error loading profile data:", err);
      setError(err.message || "Failed to load profile data");
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userProfile) return;
    
    if (!editedFirstName.trim() || !editedLastName.trim()) {
      toast.error("First name and last name are required");
      return;
    }
    
    if (editedFirstName.trim().length < 2 || editedLastName.trim().length < 2) {
      toast.error("Names must be at least 2 characters long");
      return;
    }
    
    try {
      setUpdatingProfile(true);
      const updatedProfile = await usersAPI.updateProfile({
        first_name: editedFirstName.trim(),
        last_name: editedLastName.trim(),
      });
      
      setUserProfile(updatedProfile);
      setIsEditingProfile(false);
      toast.success("Profile updated successfully");
      
      // Update context user if available
      if (contextUser) {
        // Update context user name
        const updatedContextUser = {
          ...contextUser,
          name: `${updatedProfile.first_name} ${updatedProfile.last_name}`,
        };
        // Note: We can't directly update context here, but the next page load will fetch updated data
      }
    } catch (err: any) {
      console.error("Error updating profile:", err);
      toast.error(err.message || "Failed to update profile");
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleCancelEdit = () => {
    if (userProfile) {
      setEditedFirstName(userProfile.first_name);
      setEditedLastName(userProfile.last_name);
    }
    setIsEditingProfile(false);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long");
      return;
    }
    
    try {
      setChangingPassword(true);
      await authAPI.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      
      toast.success("Password changed successfully");
      setShowPasswordChange(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      console.error("Error changing password:", err);
      toast.error(err.message || "Failed to change password. Please check your current password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const formatCurrency = (cents: number, currency: string = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(cents / 100);
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  // Subscription management state
  const [canceling, setCanceling] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [subscriptionToCancel, setSubscriptionToCancel] = useState<number | null>(null);

  const handleCancelSubscription = (purchaseId: number) => {
    setSubscriptionToCancel(purchaseId);
    setShowCancelConfirm(true);
  };

  const confirmCancelSubscription = async () => {
    if (!subscriptionToCancel) return;
    
    try {
      setCanceling(true);
      const updatedPurchase = await paymentsAPI.cancelSubscription(subscriptionToCancel);
      
      // Update local state
      setPurchases(prev => prev.map(p => 
        p.id === updatedPurchase.id ? { ...p, ...updatedPurchase } : p
      ));
      
      toast.success("Subscription will be canceled at the end of the current billing period");
      setShowCancelConfirm(false);
      setSubscriptionToCancel(null);
    } catch (err: any) {
      console.error("Error canceling subscription:", err);
      toast.error(err.message || "Failed to cancel subscription");
    } finally {
      setCanceling(false);
    }
  };

  const handleRenewSubscription = async (purchaseId: number) => {
    try {
      setRenewing(true);
      const updatedPurchase = await paymentsAPI.renewSubscription(purchaseId);
      
      // Update local state
      setPurchases(prev => prev.map(p => 
        p.id === updatedPurchase.id ? { ...p, ...updatedPurchase } : p
      ));
      
      toast.success("Subscription renewed successfully. Your subscription will continue beyond the current billing period.");
    } catch (err: any) {
      console.error("Error renewing subscription:", err);
      toast.error(err.message || "Failed to renew subscription");
    } finally {
      setRenewing(false);
    }
  };

  const getStatusBadge = (status: string, subscriptionStatus?: string | null) => {
    const isActive = status === "active" && (!subscriptionStatus || subscriptionStatus === "active");
    
    if (isActive) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
          <CheckCircle2 className="w-3 h-3" />
          Active
        </span>
      );
    } else if (status === "cancelled" || subscriptionStatus === "canceled") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
          <XCircle className="w-3 h-3" />
          Cancelled
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
          <Clock className="w-3 h-3" />
          {status}
        </span>
      );
    }
  };

  const activeSubscriptions = purchases.filter(
    p => p.type === "subscription" && 
    (p.status === "active" || p.status === "pending") && 
    (p.subscription_status === "active" || p.subscription_status === "trialing" || !p.subscription_status)
  );

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-[#F8F8F8] p-6">
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-8">
              <div className="animate-pulse space-y-4">
                <div className="h-8 bg-gray-200 rounded w-1/3"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                <div className="h-32 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-[#F8F8F8] p-6">
          <div className="max-w-6xl mx-auto">
            <div className="bg-white rounded-lg border border-red-200 p-8">
              <p className="text-red-600">{error}</p>
              <button
                onClick={loadData}
                className="mt-4 px-4 py-2 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#F8F8F8] p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
            <h1 className="text-2xl font-lora font-bold text-[#322D29]">My Profile</h1>
            <p className="text-sm font-hellix text-[#999] mt-1">Manage your account and subscriptions</p>
          </div>

          {/* Personal Details */}
          <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-5 h-5 text-[#9D3567]" />
              <h2 className="text-xl font-lora font-semibold text-[#322D29]">Personal Details</h2>
            </div>
            
            {userProfile && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <div></div>
                  {!isEditingProfile ? (
                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="flex items-center gap-2 px-4 py-2 text-sm font-hellix font-semibold text-[#9D3567] hover:bg-[#9D3567]/10 rounded-lg transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit Profile
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCancelEdit}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-hellix font-semibold text-[#999] hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4" />
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {isEditingProfile ? (
                  <form onSubmit={handleProfileUpdate} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-hellix text-[#322D29] mb-1">First Name</label>
                        <input
                          type="text"
                          value={editedFirstName}
                          onChange={(e) => setEditedFirstName(e.target.value)}
                          className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]"
                          required
                          minLength={2}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-hellix text-[#322D29] mb-1">Last Name</label>
                        <input
                          type="text"
                          value={editedLastName}
                          onChange={(e) => setEditedLastName(e.target.value)}
                          className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]"
                          required
                          minLength={2}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-hellix text-[#999] mb-1">Email</label>
                        <p className="text-base font-lora text-[#322D29]">{userProfile.email}</p>
                        <p className="text-xs font-hellix text-[#999] mt-1">Email cannot be changed</p>
                        {userProfile.is_verified ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 mt-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 mt-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
                            <Clock className="w-3 h-3" />
                            Not Verified
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={updatingProfile}
                      className="flex items-center gap-2 px-6 py-2 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors font-hellix font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Save className="w-4 h-4" />
                      {updatingProfile ? "Saving..." : "Save Changes"}
                    </button>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-hellix text-[#999] mb-1">First Name</label>
                      <p className="text-base font-lora text-[#322D29]">{userProfile.first_name}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-hellix text-[#999] mb-1">Last Name</label>
                      <p className="text-base font-lora text-[#322D29]">{userProfile.last_name}</p>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-hellix text-[#999] mb-1">Email</label>
                      <p className="text-base font-lora text-[#322D29]">{userProfile.email}</p>
                      {userProfile.is_verified ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 mt-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 mt-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
                          <Clock className="w-3 h-3" />
                          Not Verified
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Password Change Section */}
                <div className="pt-4 border-t border-[#E9EAEB]">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Lock className="w-5 h-5 text-[#9D3567]" />
                      <h3 className="text-lg font-lora font-semibold text-[#322D29]">Password</h3>
                    </div>
                    <button
                      onClick={() => setShowPasswordChange(!showPasswordChange)}
                      className="px-4 py-2 text-sm font-hellix font-semibold text-[#9D3567] hover:bg-[#9D3567]/10 rounded-lg transition-colors"
                    >
                      {showPasswordChange ? "Cancel" : "Change Password"}
                    </button>
                  </div>

                  {showPasswordChange && (
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div>
                        <label className="block text-sm font-hellix text-[#322D29] mb-1">Current Password</label>
                        <div className="relative">
                          <input
                            type={showCurrentPassword ? "text" : "password"}
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#322D29]"
                          >
                            {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-hellix text-[#322D29] mb-1">New Password</label>
                        <div className="relative">
                          <input
                            type={showNewPassword ? "text" : "password"}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]"
                            required
                            minLength={8}
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#322D29]"
                          >
                            {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <p className="text-xs font-hellix text-[#999] mt-1">Must be at least 8 characters</p>
                      </div>

                      <div>
                        <label className="block text-sm font-hellix text-[#322D29] mb-1">Confirm New Password</label>
                        <div className="relative">
                          <input
                            type={showConfirmPassword ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567]"
                            required
                            minLength={8}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#322D29]"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={changingPassword}
                        className="px-6 py-2 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors font-hellix font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {changingPassword ? "Changing..." : "Change Password"}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Active Subscriptions - Only for benefactors */}
          {userProfile.user_type?.name !== "recipient" && activeSubscriptions.length > 0 && (
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#9D3567]" />
                  <h2 className="text-xl font-lora font-semibold text-[#322D29]">Active Subscriptions</h2>
                </div>
                <Link
                  to="/purchases"
                  className="flex items-center gap-2 text-sm font-hellix font-semibold text-[#9D3567] hover:text-[#8B2F5C] transition-colors"
                >
                  <History className="w-4 h-4" />
                  View All Purchases
                </Link>
              </div>
              
              <div className="space-y-4">
                {activeSubscriptions.map((purchase) => (
                  <div
                    key={purchase.id}
                    className="border border-[#E9EAEB] rounded-lg p-5 hover:border-[#9D3567] transition-colors"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-lora font-semibold text-[#322D29]">
                            {purchase.plan?.name || "Subscription"}
                          </h3>
                          {getStatusBadge(purchase.status, purchase.subscription_status)}
                        </div>
                        <p className="text-sm font-hellix text-[#999] mb-3">
                          {purchase.plan_price?.label || "Plan"}
                        </p>
                        
                        <div className="grid grid-cols-2 gap-4 mt-4">
                          {purchase.plan_price?.ideas_per_recipient && (
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-[#9D3567]" />
                              <div>
                                <p className="text-xs font-hellix text-[#999]">Per Recipient</p>
                                <p className="text-sm font-lora font-semibold text-[#322D29]">
                                  {purchase.plan_price.ideas_per_recipient} ideas
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {purchase.plan_price?.ideas_total && (
                            <div className="flex items-center gap-2">
                              <Gift className="w-4 h-4 text-[#9D3567]" />
                              <div>
                                <p className="text-xs font-hellix text-[#999]">Total Cap</p>
                                <p className="text-sm font-lora font-semibold text-[#322D29]">
                                  {purchase.plan_price.ideas_total} ideas
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {purchase.current_period_start && purchase.current_period_end && (
                            <>
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-[#9D3567]" />
                                <div>
                                  <p className="text-xs font-hellix text-[#999]">Current Period</p>
                                  <p className="text-sm font-lora font-semibold text-[#322D29]">
                                    {formatDate(purchase.current_period_start)} - {formatDate(purchase.current_period_end)}
                                  </p>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-[#9D3567]" />
                                <div>
                                  <p className="text-xs font-hellix text-[#999]">Billing</p>
                                  <p className="text-sm font-lora font-semibold text-[#322D29]">
                                    {purchase.plan_price?.billing_period === "yearly" ? "Yearly" : "Monthly"}
                                  </p>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-lg font-lora font-bold text-[#322D29]">
                          {formatCurrency(purchase.amount_cents, purchase.currency)}
                        </p>
                        <p className="text-xs font-hellix text-[#999]">
                          {purchase.plan_price?.billing_period === "yearly" ? "per year" : "per month"}
                        </p>
                      </div>
                    </div>
                    
                    {purchase.cancel_at_period_end && (
                      <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-sm font-hellix text-yellow-800 mb-2">
                          This subscription will cancel at the end of the current billing period.
                        </p>
                        <button
                          onClick={() => handleRenewSubscription(purchase.id)}
                          disabled={renewing}
                          className="text-sm font-hellix font-semibold text-[#9D3567] hover:text-[#8B2F5C] transition-colors disabled:opacity-50"
                        >
                          {renewing ? "Renewing..." : "Renew Subscription"}
                        </button>
                      </div>
                    )}
                    
                    {!purchase.cancel_at_period_end && (
                      <div className="mt-4">
                        <button
                          onClick={() => handleCancelSubscription(purchase.id)}
                          disabled={canceling}
                          className="w-full px-4 py-2 text-sm font-hellix font-semibold text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {canceling ? "Canceling..." : "Cancel Subscription"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Per-Recipient Credits (if subscription exists) - Only for benefactors */}
          {userProfile.user_type?.name !== "recipient" && activeSubscriptions.length > 0 && ideasPerRecipient !== null && perRecipientQuota.length > 0 && (
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-[#9D3567]" />
                <h2 className="text-xl font-lora font-semibold text-[#322D29]">Per-Recipient Credits</h2>
              </div>
              
              <div className="space-y-3">
                {perRecipientQuota.map((recipient) => (
                  <div
                    key={recipient.recipient_id}
                    className="flex items-center justify-between p-4 border border-[#E9EAEB] rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-lora font-semibold text-[#322D29]">{recipient.recipient_name}</p>
                      <p className="text-sm font-hellix text-[#999] mt-1">
                        {recipient.ideas_used} of {recipient.ideas_limit || "∞"} ideas used
                      </p>
                    </div>
                    
                    <div className="text-right">
                      {recipient.ideas_remaining !== null ? (
                        <>
                          <p className="text-lg font-lora font-bold text-[#9D3567]">
                            {recipient.ideas_remaining}
                          </p>
                          <p className="text-xs font-hellix text-[#999]">remaining</p>
                        </>
                      ) : (
                        <p className="text-sm font-hellix text-[#999]">Unlimited</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State for Subscriptions - Only for benefactors */}
          {userProfile.user_type?.name !== "recipient" && activeSubscriptions.length === 0 && (
            <div className="bg-white rounded-lg border border-[#E9EAEB] p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#9D3567]" />
                  <h2 className="text-xl font-lora font-semibold text-[#322D29]">Active Subscriptions</h2>
                </div>
                <Link
                  to="/purchases"
                  className="flex items-center gap-2 text-sm font-hellix font-semibold text-[#9D3567] hover:text-[#8B2F5C] transition-colors"
                >
                  <History className="w-4 h-4" />
                  View All Purchases
                </Link>
              </div>
              
              <div className="text-center py-8">
                <CreditCard className="w-12 h-12 text-[#9D3567] mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-lora font-semibold text-[#322D29] mb-2">No Active Subscriptions</h3>
                <p className="text-sm font-hellix text-[#999] mb-6">
                  You don't have any active subscriptions.
                </p>
                <Link
                  to="/plans"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#9D3567] text-white rounded-lg hover:bg-[#8B2F5C] transition-colors font-hellix font-semibold"
                >
                  Browse Plans
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />

      {/* Cancel Subscription Confirmation Modal */}
      {showCancelConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-xl font-lora font-bold text-[#322D29]">Cancel Subscription</h3>
                <p className="text-sm font-hellix text-[#999]">Are you sure you want to cancel?</p>
              </div>
            </div>
            
            <div className="mb-6">
              <p className="text-sm font-hellix text-[#666] mb-3">
                Your subscription will remain active until the end of the current billing period. 
                You'll continue to have access to all features until then.
              </p>
              {subscriptionToCancel && (() => {
                const purchase = purchases.find(p => p.id === subscriptionToCancel);
                if (purchase?.current_period_end) {
                  return (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-xs font-hellix text-blue-800">
                        <strong>Access until:</strong> {formatDate(purchase.current_period_end)}
                      </p>
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowCancelConfirm(false);
                  setSubscriptionToCancel(null);
                }}
                className="flex-1 px-4 py-2 text-sm font-hellix font-semibold text-[#999] hover:bg-gray-100 border border-gray-200 rounded-lg transition-colors"
                disabled={canceling}
              >
                Keep Subscription
              </button>
              <button
                onClick={confirmCancelSubscription}
                disabled={canceling}
                className="flex-1 px-4 py-2 text-sm font-hellix font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {canceling ? "Canceling..." : "Yes, Cancel Subscription"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
