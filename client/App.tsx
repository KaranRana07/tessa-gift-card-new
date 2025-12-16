import { BrowserRouter, Routes, Route } from "react-router-dom";
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authAPI, setLogoutHandler } from "./services/api";

import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import Register from "./pages/Register";
import RecipientRegister from "./pages/RecipientRegister";
import Plans from "./pages/Plans";
import Dashboard from "./pages/Dashboard";
import Recipients from "./pages/Recipients";
import AddRecipient from "./pages/AddRecipient";
import EditRecipient from "./pages/EditRecipient";
import Occasions from "./pages/Occasions";
import GiftRecommendations from "./pages/GiftRecommendations";
import Survey from "./pages/Survey";
import PublicSurvey from "./pages/PublicSurvey";
import SurveyThankYou from "./pages/SurveyThankYou";
import Wishlist from "./pages/Wishlist";
import RecipientWishlists from "./pages/RecipientWishlists";
import Checkout from "./pages/Checkout";
import CheckoutEmbedded from "./pages/CheckoutEmbedded";
import PaymentSuccess from "./pages/PaymentSuccess";
import Profile from "./pages/Profile";
import PastPurchases from "./pages/PastPurchases";
import ScrollToTop from "./components/ScrollToTop";
import { Toaster } from "./components/ui/sonner";

export interface Recipient {
  id: string;
  name: string;
  relationship: string;
  photo?: string;
  email?: string;
  benefactorSurveyCompleted: boolean;
  recipientSurveyCompleted: boolean;
  preferences?: RecipientPreferences;
  upcomingOccasions: number;
}

export interface RecipientPreferences {
  occasions: Occasion[];
  emotionalInvestment?: string;
  giftVibe?: string[];
  experienceVsObject?: string;
  shoppingProfile?: string;
  loveLangage?: string;
  outcomeMatters?: string;
  cultural?: string;
  foodPreferences?: string[];
  personality?: string[];
  popCulture?: string;
  favoriteStores?: string[];
  wouldntWant?: string[];
}

export interface Occasion {
  id: string;
  recipientId: string;
  type: string;
  date: string;
  budget?: string;
  reminder?: string;
  notes?: string;
  giftStatus: "no-ideas" | "ideas-ready" | "purchased";
}

export interface GiftIdea {
  id: string;
  name: string;
  price: number;
  image?: string;
  store: string;
  description: string;
  why: string;
  link?: string;
  saved?: boolean;
}

export interface Notification {
  id: string;
  type: "occasion" | "survey" | "ideas" | "subscription" | "invitation";
  message: string;
  timestamp: Date;
  read: boolean;
  actionUrl?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  subscriptionTier: "free" | "thoughtful" | "generous";
  recipientLimit: number;
  userType?: "benefactor" | "recipient";
}

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  recipients: Recipient[];
  setRecipients: (recipients: Recipient[]) => void;
  occasions: Occasion[];
  setOccasions: (occasions: Occasion[]) => void;
  giftIdeas: GiftIdea[];
  setGiftIdeas: (ideas: GiftIdea[]) => void;
  notifications: Notification[];
  setNotifications: (notifs: Notification[]) => void;
  addRecipient: (recipient: Recipient) => void;
  addOccasion: (occasion: Occasion) => void;
  addNotification: (notification: Notification) => void;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return context;
}

function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [giftIdeas, setGiftIdeas] = useState<GiftIdea[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);

  // Restore user session on app load
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const token = localStorage.getItem('access_token');
        if (token) {
          // Token exists, verify it and get user profile
          const userProfile = await authAPI.getCurrentUser();
          
          // Transform API user to App User format
          setUser({
            id: String(userProfile.id),
            name: `${userProfile.first_name} ${userProfile.last_name}`,
            email: userProfile.email,
            subscriptionTier: "free", // TODO: Get from user profile or subscription API
            recipientLimit: 3, // TODO: Get from user profile or subscription API
            userType: userProfile.user_type?.name as "benefactor" | "recipient" | undefined,
          });
        }
      } catch (err: any) {
        // Only clear tokens if it's an authentication error (401/403)
        // Don't clear on network errors or other temporary issues
        const errorStatus = err?.response?.status || err?.status;
        if (errorStatus === 401 || errorStatus === 403) {
          console.error("Session expired or invalid:", err);
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          setUser(null);
        } else {
          // For other errors, log but don't clear tokens - might be temporary
          console.error("Failed to restore session (non-auth error):", err);
          // Keep tokens but set user to null so pages can handle it
          setUser(null);
        }
      } finally {
        setIsInitializing(false);
      }
    };

    restoreSession();
  }, []);

  const addRecipient = (recipient: Recipient) => {
    setRecipients([...recipients, recipient]);
  };

  const addOccasion = (occasion: Occasion) => {
    setOccasions([...occasions, occasion]);
  };

  const addNotification = (notification: Notification) => {
    setNotifications([notification, ...notifications]);
  };

  // Set up global logout handler for API client to handle token expiration
  useEffect(() => {
    const handleLogout = () => {
      // Clear user context
      setUser(null);
      setRecipients([]);
      setOccasions([]);
      setGiftIdeas([]);
      setNotifications([]);
      
      // Store current path for redirect after login (if not already on login/register)
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register' && currentPath !== '/') {
        sessionStorage.setItem('redirectAfterLogin', currentPath);
      }
      
      // Redirect to login
      window.location.href = '/login';
    };
    
    setLogoutHandler(handleLogout);
    
    return () => {
      setLogoutHandler(() => {});
    };
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        recipients,
        setRecipients,
        occasions,
        setOccasions,
        giftIdeas,
        setGiftIdeas,
        notifications,
        setNotifications,
        addRecipient,
        addOccasion,
        addNotification,
        isInitializing,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register/recipient" element={<RecipientRegister />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/checkout" element={<CheckoutEmbedded />} />
          <Route path="/checkout/redirect" element={<Checkout />} />
          <Route path="/payment/success" element={<PaymentSuccess />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/recipients" element={<Recipients />} />
          <Route path="/recipients/add" element={<AddRecipient />} />
          <Route path="/recipients/edit/:recipientId" element={<EditRecipient />} />
          <Route path="/recipients/survey" element={<Survey />} />
          <Route path="/survey/invite/:token" element={<PublicSurvey />} />
          <Route path="/survey/thank-you" element={<SurveyThankYou />} />
          <Route path="/occasions" element={<Occasions />} />
          <Route path="/gifts/:recipientId/:occasionId" element={<GiftRecommendations />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/purchases" element={<PastPurchases />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/recipient-wishlists" element={<RecipientWishlists />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </BrowserRouter>
    </AppProvider>
  );
}
