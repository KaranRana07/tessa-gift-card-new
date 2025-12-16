import { Link, useNavigate } from "react-router-dom";
import { Plus, X, Gift } from "lucide-react";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ActivePlansDisplay from "../components/ActivePlansDisplay";
import { useEffect, useState } from "react";
import { usersAPI, occasionsAPI, authAPI } from "../services/api";
import { toast } from "sonner";

export default function Dashboard() {
  const { user, recipients, setRecipients, occasions, setOccasions } = useAppContext();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [showWishlistPrompt, setShowWishlistPrompt] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token && !user) {
      navigate("/login");
    }
    
    // Check if we should show wishlist prompt (from registration)
    const shouldShowPrompt = sessionStorage.getItem('showWishlistPrompt');
    if (shouldShowPrompt === 'true') {
      setShowWishlistPrompt(true);
      sessionStorage.removeItem('showWishlistPrompt');
    }
  }, [user, navigate]);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        const [recipientsData, occasionsData] = await Promise.all([
          usersAPI.getRecipients(),
          occasionsAPI.getOccasions(),
        ]);
        
        // Transform recipients to match App context format
        const transformedRecipients = recipientsData.map((r: any) => {
          // Get relationship display name: use relationship_type.display_name if available,
          // otherwise use relationship_custom, otherwise empty string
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
            upcomingOccasions: occasionsData.filter((o: any) => o.recipient_id === r.id).length,
          };
        });
        
        setRecipients(transformedRecipients);
        
        // Transform occasions to match App context format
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
        console.error("Error loading dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };
    
    if (user) {
      loadData();
    }
  }, [user, setRecipients, setOccasions]);

  // Show loading while checking authentication
  if (loading || !user) {
    const token = localStorage.getItem('access_token');
    // If no token, redirect will happen in useEffect
    // If token exists, wait for App context to restore session
    if (!token) {
      return null; // Will redirect in useEffect
    }
    return (
      <>
        <Header />
        <main className="min-h-screen relative bg-white">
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

  const upcomingOccasions = occasions
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);

  const totalRecipients = recipients.length;
  const thisMonthOccasions = occasions.filter((o) => {
    const date = new Date(o.date);
    const now = new Date();
    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  }).length;

  const getSavedGifts = () => 4; // As shown in the design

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

        <div className="relative z-10 max-w-[1441px] mx-auto px-4 sm:px-8 py-16">
          {/* Welcome Section */}
          <div className="mb-12">
            <h1 className="text-[56px] font-lora font-semibold text-[#9D3567] leading-[55px] tracking-[-2.24px] mb-7">
              Welcome back, {user.name.split(" ")[0]}!
            </h1>
            <p className="text-xl text-[#322D29] font-nunito leading-[33.75px]">
              Let's create meaningful connections through thoughtful gifts.
            </p>
          </div>

          {/* Hero Card */}
          <div className="relative h-[302px] rounded-md mb-12 overflow-hidden">
            {/* Background Image */}
            <img
              src="https://api.builder.io/api/v1/image/assets/TEMP/1c4302d9aed25240a31cff71b07a16b26230a0c7?width=2882"
              alt=""
              className="absolute inset-0 w-full h-full object-cover rounded-md"
            />
            
            {/* Gift Illustration */}
            <img
              src="https://api.builder.io/api/v1/image/assets/TEMP/dc5561ce35ddb3e5de9508da3221965accf6e077?width=736"
              alt=""
              className="absolute right-8 top-[-18px] w-[368px] h-[368px]"
            />

            {/* Content */}
            <div className="relative h-full flex flex-col justify-center px-16 py-12 max-w-[577px]">
              <h2 className="text-[32px] font-lora font-semibold text-white leading-[55px] mb-6">
                Ready to create your first gift?
              </h2>
              <p className="text-lg text-white font-nunito leading-[25px] mb-8">
                Start by adding recipients to your cirlce. Then create occasions and get personalized gift recommendations.
              </p>
              <Link
                to="/recipients/add"
                className="inline-flex items-center justify-center gap-2.5 w-[254px] h-[54px] border border-white rounded text-white font-nunito font-bold uppercase text-base tracking-wide hover:bg-white/10 transition-all"
              >
                <svg width="19" height="19" viewBox="0 0 19 19" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9.5 16.3274C8.98752 16.3274 8.57227 15.9121 8.57227 15.3996V3.60034C8.57227 3.08786 8.98752 2.67261 9.5 2.67261C10.0125 2.67261 10.4277 3.08786 10.4277 3.60034V15.3996C10.4277 15.9121 10.0125 16.3274 9.5 16.3274Z" fill="white"/>
                  <path d="M15.3996 10.4277H3.60034C3.08786 10.4277 2.67261 10.0125 2.67261 9.5C2.67261 8.98752 3.08786 8.57227 3.60034 8.57227H15.3996C15.9121 8.57227 16.3274 8.98752 16.3274 9.5C16.3274 10.0125 15.9121 10.4277 15.3996 10.4277Z" fill="white"/>
                </svg>
                add recipient
              </Link>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {/* Total Recipients */}
            <div className="bg-white rounded-2xl border border-[#E4E5EB] p-9 hover:shadow-lg transition-all">
              <div className="flex items-center justify-between mb-16">
                <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M15.0351 20.3417C13.5098 20.3416 12.0189 19.8893 10.7507 19.0419C9.48251 18.1944 8.49411 16.99 7.91045 15.5808C7.3268 14.1716 7.17411 12.621 7.47169 11.1251C7.76928 9.62915 8.50376 8.25504 9.58228 7.17652C10.6608 6.098 12.0349 5.36351 13.5309 5.06593C15.0268 4.76835 16.5774 4.92104 17.9866 5.50469C19.3957 6.08835 20.6002 7.07675 21.4476 8.34492C22.2951 9.61309 22.7474 11.1041 22.7475 12.6293C22.7453 14.6741 21.932 16.6345 20.4861 18.0804C19.0403 19.5262 17.0799 20.3395 15.0351 20.3417ZM15.0351 7.41773C14.0043 7.41781 12.9966 7.72356 12.1395 8.29633C11.2825 8.86909 10.6145 9.68314 10.2201 10.6355C9.82567 11.5879 9.72253 12.6359 9.92371 13.6469C10.1249 14.6579 10.6213 15.5866 11.3503 16.3154C12.0793 17.0443 13.008 17.5406 14.019 17.7417C15.0301 17.9427 16.078 17.8394 17.0304 17.4449C17.9827 17.0503 18.7967 16.3822 19.3693 15.5251C19.9419 14.6679 20.2476 13.6602 20.2475 12.6294C20.2458 11.2476 19.6961 9.92279 18.719 8.94574C17.7418 7.9687 16.4169 7.41917 15.0351 7.41773Z" fill="#9D3567"/>
                  <path d="M26.6659 32.0444C26.3916 32.0441 26.1249 31.9536 25.9071 31.7869C25.6893 31.6201 25.5324 31.3863 25.4607 31.1215L24.205 26.4926C23.9881 25.6986 23.5166 24.9978 22.8628 24.4978C22.209 23.9978 21.4091 23.7262 20.5861 23.7249H9.41411C8.59103 23.7262 7.79116 23.9978 7.13737 24.4978C6.48358 24.9978 6.01202 25.6986 5.79512 26.4926L4.53942 31.1215C4.49646 31.2799 4.42273 31.4283 4.32242 31.5581C4.22212 31.688 4.09722 31.7969 3.95485 31.8785C3.81248 31.9601 3.65543 32.0129 3.49266 32.0338C3.3299 32.0547 3.1646 32.0434 3.00622 32.0004C2.84784 31.9574 2.69948 31.8837 2.56959 31.7834C2.43971 31.6831 2.33085 31.5582 2.24924 31.4158C2.16762 31.2735 2.11485 31.1164 2.09393 30.9536C2.07302 30.7909 2.08436 30.6256 2.12732 30.4672L3.38302 25.8383C3.74403 24.5148 4.52975 23.3465 5.61938 22.513C6.70901 21.6794 8.04224 21.2269 9.41411 21.2249H20.586C21.9578 21.2269 23.2911 21.6794 24.3807 22.513C25.4703 23.3465 26.2561 24.5148 26.6171 25.8383L27.8728 30.4672C27.9159 30.6256 27.9273 30.7909 27.9065 30.9537C27.8856 31.1166 27.8329 31.2737 27.7513 31.4161C27.6696 31.5585 27.5607 31.6834 27.4307 31.7837C27.3008 31.8839 27.1523 31.9576 26.9939 32.0004C26.887 32.0297 26.7767 32.0445 26.6659 32.0444Z" fill="#9D3567"/>
                  <path d="M26.7831 17.2331C26.1254 17.233 25.4713 17.1368 24.8414 16.9475C24.5247 16.8517 24.2588 16.6341 24.1023 16.3426C23.9457 16.0511 23.9111 15.7094 24.0061 15.3924C24.1012 15.0754 24.318 14.809 24.6092 14.6517C24.9003 14.4944 25.242 14.459 25.5592 14.5533C26.1422 14.7279 26.7559 14.7749 27.3587 14.6913C27.9615 14.6077 28.5392 14.3953 29.0526 14.0685C29.566 13.7418 30.0031 13.3084 30.3342 12.7978C30.6652 12.2872 30.8825 11.7113 30.9713 11.1092C31.06 10.5071 31.0181 9.89304 30.8485 9.3086C30.6788 8.72416 30.3854 8.18308 29.9881 7.72212C29.5908 7.26115 29.0989 6.8911 28.5459 6.63709C27.9928 6.38309 27.3916 6.25109 26.7831 6.25005C25.8541 6.24609 24.9512 6.55738 24.222 7.13303C24.093 7.23477 23.9451 7.31005 23.7869 7.35459C23.6287 7.39912 23.4633 7.41203 23.3001 7.39257C23.1369 7.37311 22.9792 7.32166 22.8359 7.24118C22.6926 7.16069 22.5666 7.05274 22.4651 6.92351C22.3635 6.79427 22.2885 6.64629 22.2442 6.48802C22.1999 6.32976 22.1873 6.16431 22.207 6.00116C22.2268 5.838 22.2785 5.68034 22.3592 5.53718C22.4399 5.39403 22.5481 5.26819 22.6775 5.16688C23.8464 4.24386 25.2937 3.7444 26.7831 3.75005C28.571 3.75005 30.2858 4.46031 31.5501 5.7246C32.8143 6.98888 33.5246 8.70361 33.5246 10.4916C33.5246 12.2795 32.8143 13.9943 31.5501 15.2586C30.2858 16.5228 28.571 17.2331 26.7831 17.2331Z" fill="#9D3567"/>
                  <path d="M36.6658 27.9167C36.3869 27.9164 36.1162 27.8229 35.8965 27.6512C35.6768 27.4794 35.5208 27.2392 35.4532 26.9686L34.6865 23.8851C34.4625 23.0025 33.9505 22.2198 33.2315 21.6609C32.5124 21.1021 31.6275 20.7992 30.7169 20.8001H23.3333C23.0017 20.8001 22.6838 20.6684 22.4494 20.4339C22.2149 20.1995 22.0833 19.8816 22.0833 19.5501C22.0833 19.2185 22.2149 18.9006 22.4494 18.6662C22.6838 18.4317 23.0017 18.3001 23.3333 18.3001H30.7169C32.1847 18.299 33.6109 18.788 34.7693 19.6895C35.9278 20.591 36.7521 21.8533 37.1117 23.2765L37.88 26.3648C37.9261 26.5491 37.9295 26.7416 37.89 26.9274C37.8505 27.1133 37.7691 27.2877 37.652 27.4373C37.5349 27.587 37.3852 27.708 37.2143 27.791C37.0434 27.8741 36.8558 27.9171 36.6658 27.9167Z" fill="#9D3567"/>
                </svg>
                <span className="text-lg text-[#322D29] font-medium font-nunito">
                  {totalRecipients}/{user.recipientLimit}
                </span>
              </div>
              <h3 className="text-[60px] font-larken font-bold text-[#9D3567] leading-[77px] mb-6">
                {totalRecipients}
              </h3>
              <p className="text-lg text-[#322D29] font-medium font-nunito">
                Total Recipients.
              </p>
            </div>

            {/* This Month */}
            <div className="bg-white rounded-2xl border border-[#E4E5EB] p-9 hover:shadow-lg transition-all">
              <div className="flex items-center justify-between mb-16">
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <g clipPath="url(#clip0_476_915)">
                    <path d="M4.23116 28H23.7689C25.8171 28 27.4815 26.3355 27.4815 24.2874V5.78664C27.4815 3.73849 25.8171 2.07404 23.7689 2.07404H22.2964V1.03702C22.2964 0.466641 21.8296 0 21.2593 0C20.6889 0 20.2222 0.466641 20.2222 1.03702V2.07404H7.77785V1.03702C7.77785 0.466641 7.31113 0 6.74075 0C6.17037 0 5.70373 0.466641 5.70373 1.03702V2.07404H4.23116C2.18301 2.07404 0.518555 3.73849 0.518555 5.78664V24.2874C0.518555 26.3355 2.18301 28 4.23116 28ZM2.59268 5.78664C2.59268 4.88444 3.32896 4.14816 4.23116 4.14816H5.70373V5.18518C5.70373 5.75555 6.17037 6.22219 6.74075 6.22219C7.31113 6.22219 7.77777 5.75555 7.77777 5.18518V4.14816H20.2222V5.18518C20.2222 5.75555 20.6889 6.22219 21.2593 6.22219C21.8296 6.22219 22.2963 5.75555 22.2963 5.18518V4.14816H23.7688C24.671 4.14816 25.4073 4.88444 25.4073 5.78664V8.81482H2.59268V5.78664ZM2.59268 10.8889H25.4075V24.2874C25.4075 25.1896 24.6712 25.9259 23.769 25.9259H4.23116C3.32896 25.9259 2.59268 25.1896 2.59268 24.2874V10.8889Z" fill="#9D3567"/>
                  </g>
                  <defs>
                    <clipPath id="clip0_476_915">
                      <rect width="28" height="28" fill="white"/>
                    </clipPath>
                  </defs>
                </svg>
                <span className="text-lg text-[#322D29] font-medium font-nunito">
                  0/15
                </span>
              </div>
              <h3 className="text-[60px] font-larken font-bold text-[#9D3567] leading-[77px] mb-6">
                {thisMonthOccasions}
              </h3>
              <p className="text-lg text-[#322D29] font-medium font-nunito">
                This Month
              </p>
            </div>

            {/* Saved Ideas */}
            <div className="bg-white rounded-2xl border border-[#E4E5EB] p-9 hover:shadow-lg transition-all">
              <div className="flex items-center justify-between mb-16">
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <g clipPath="url(#clip0_476_922)">
                    <path d="M25.5391 6.5625H22.2009C22.717 5.8765 23.0234 5.0242 23.0234 4.10156C23.0234 1.83996 21.1835 0 18.9219 0C17.5596 0 16.555 0.488086 15.7604 1.53601C15.0957 2.41276 14.6097 3.63688 14 5.18355C13.3903 3.63683 12.9043 2.41276 12.2396 1.53601C11.445 0.488086 10.4404 0 9.07812 0C6.81652 0 4.97656 1.83996 4.97656 4.10156C4.97656 5.0242 5.28298 5.8765 5.79912 6.5625H2.46094C1.10398 6.5625 0 7.66648 0 9.02344V10.6641C0 11.7335 0.685836 12.6453 1.64062 12.9839V25.5391C1.64062 26.896 2.7446 28 4.10156 28H23.8984C25.2554 28 26.3594 26.896 26.3594 25.5391V12.9839C27.3142 12.6453 28 11.7335 28 10.6641V9.02344C28 7.66648 26.896 6.5625 25.5391 6.5625ZM15.5058 5.83734C16.7624 2.64917 17.2402 1.64062 18.9219 1.64062C20.2788 1.64062 21.3828 2.7446 21.3828 4.10156C21.3828 5.45852 20.2788 6.5625 18.9219 6.5625H15.2188C15.3193 6.31012 15.4152 6.06714 15.5058 5.83734ZM9.07812 1.64062C10.7598 1.64062 11.2376 2.64917 12.4942 5.83734C12.5848 6.06714 12.6807 6.31012 12.7812 6.5625H9.07812C7.72116 6.5625 6.61719 5.45852 6.61719 4.10156C6.61719 2.7446 7.72116 1.64062 9.07812 1.64062ZM10.7188 26.3594H4.10156C3.64924 26.3594 3.28125 25.9914 3.28125 25.5391V13.125H10.7188V26.3594ZM10.7188 11.4844H2.46094C2.00862 11.4844 1.64062 11.1164 1.64062 10.6641V9.02344C1.64062 8.57112 2.00862 8.20312 2.46094 8.20312H10.7188V11.4844ZM15.6406 26.3594H12.3594V8.20312C12.5313 8.20312 14.6978 8.20312 15.6406 8.20312V26.3594ZM24.7188 25.5391C24.7188 25.9914 24.3508 26.3594 23.8984 26.3594H17.2812V13.125H24.7188V25.5391ZM26.3594 10.6641C26.3594 11.1164 25.9914 11.4844 25.5391 11.4844H17.2812V8.20312H25.5391C25.9914 8.20312 26.3594 8.57112 26.3594 9.02344V10.6641Z" fill="#9D3567"/>
                  </g>
                  <defs>
                    <clipPath id="clip0_476_922">
                      <rect width="28" height="28" fill="white"/>
                    </clipPath>
                  </defs>
                </svg>
                <span className="text-lg text-[#322D29] font-medium font-nunito">
                  0/15
                </span>
              </div>
              <h3 className="text-[60px] font-larken font-bold text-[#9D3567] leading-[77px] mb-6">
                {getSavedGifts()}
              </h3>
              <p className="text-lg text-[#322D29] font-medium font-nunito">
                Saved Ideas
              </p>
            </div>

            {/* Active Plans Display */}
            <ActivePlansDisplay />
          </div>

          {/* Bottom Section */}
          <div className="grid lg:grid-cols-[1fr,467px] gap-5">
            {/* Upcoming Occasions */}
            <div className="bg-[#FBF9F8] rounded-[10px] border border-[#E4E5EB] p-10">
              <div className="flex items-center justify-between mb-20">
                <div className="flex items-center gap-5">
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g clipPath="url(#clip0_483_956)">
                      <path d="M3.32452 22H18.6756C20.2849 22 21.5927 20.6922 21.5927 19.083V4.54665C21.5927 2.93739 20.2849 1.6296 18.6756 1.6296H17.5186V0.8148C17.5186 0.366646 17.1519 0 16.7037 0C16.2556 0 15.8889 0.366646 15.8889 0.8148V1.6296H6.11121V0.8148C6.11121 0.366646 5.74449 0 5.29634 0C4.84818 0 4.48154 0.366646 4.48154 0.8148V1.6296H3.32452C1.71526 1.6296 0.407471 2.93739 0.407471 4.54665V19.083C0.407471 20.6922 1.71526 22 3.32452 22ZM2.03714 4.54665C2.03714 3.83778 2.61565 3.25927 3.32452 3.25927H4.48154V4.07407C4.48154 4.52222 4.84818 4.88887 5.29634 4.88887C5.74449 4.88887 6.11114 4.52222 6.11114 4.07407V3.25927H15.8889V4.07407C15.8889 4.52222 16.2556 4.88887 16.7037 4.88887C17.1519 4.88887 17.5185 4.52222 17.5185 4.07407V3.25927H18.6756C19.3844 3.25927 19.9629 3.83778 19.9629 4.54665V6.92593H2.03714V4.54665ZM2.03714 8.55553H19.9631V19.083C19.9631 19.7918 19.3846 20.3703 18.6757 20.3703H3.32452C2.61565 20.3703 2.03714 19.7918 2.03714 19.083V8.55553Z" fill="#9D3567"/>
                    </g>
                    <defs>
                      <clipPath id="clip0_483_956">
                        <rect width="22" height="22" fill="white"/>
                      </clipPath>
                    </defs>
                  </svg>
                  <h2 className="text-xl font-lora font-semibold text-[#9D3567] leading-[55px]">
                    Upcoming Occasions
                  </h2>
                </div>
                <Link
                  to="/occasions"
                  className="text-lg text-[#322D29] font-medium font-nunito hover:text-[#9D3567] transition-colors"
                >
                  View All
                </Link>
              </div>

              {upcomingOccasions.length === 0 ? (
                <div className="text-center py-10">
                  <svg className="mx-auto mb-6" width="31" height="31" viewBox="0 0 31 31" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4.68436 31H26.3155C28.5831 31 30.4258 29.1572 30.4258 26.8896V6.40664C30.4258 4.13905 28.5831 2.29625 26.3155 2.29625H24.6851V1.14813C24.6851 0.516638 24.1684 0 23.5369 0C22.9054 0 22.3888 0.516638 22.3888 1.14813V2.29625H8.61105V1.14813C8.61105 0.516638 8.09432 0 7.46283 0C6.83134 0 6.31471 0.516638 6.31471 1.14813V2.29625H4.68436C2.41677 2.29625 0.573975 4.13905 0.573975 6.40664V26.8896C0.573975 29.1572 2.41677 31 4.68436 31ZM2.87032 6.40664C2.87032 5.40778 3.6855 4.5926 4.68436 4.5926H6.31471V5.74073C6.31471 6.37222 6.83134 6.88886 7.46283 6.88886C8.09432 6.88886 8.61096 6.37222 8.61096 5.74073V4.5926H22.3888V5.74073C22.3888 6.37222 22.9054 6.88886 23.5369 6.88886C24.1684 6.88886 24.685 6.37222 24.685 5.74073V4.5926H26.3154C27.3142 4.5926 28.1294 5.40778 28.1294 6.40664V9.75927H2.87032V6.40664ZM2.87032 12.0555H28.1296V26.8896C28.1296 27.8885 27.3144 28.7036 26.3156 28.7036H4.68436C3.6855 28.7036 2.87032 27.8885 2.87032 26.8896V12.0555Z" fill="#9D3567"/>
                  </svg>
                  <h3 className="text-[32px] font-larken font-bold text-[#9D3567] leading-[77px] mb-4">
                    No occasions yet
                  </h3>
                  <p className="text-base text-[#322D29] font-nunito mb-6">
                    Add occasions to get reminders and gift ideas.
                  </p>
                  <Link
                    to="/occasions"
                    className="inline-flex items-center justify-center w-[232px] h-[54px] bg-[#9D3567] text-white rounded font-nunito font-semibold uppercase text-sm tracking-wide hover:bg-[#8B2F5B] transition-all"
                  >
                    add Occasion
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {upcomingOccasions.map((occasion) => {
                    // Use recipient name from API if available, otherwise try to find from context
                    const recipientName = (occasion as any).recipientName || recipients.find(
                      (r) => r.id === occasion.recipientId
                    )?.name || "Unknown";
                    const date = new Date(occasion.date);
                    return (
                      <div
                        key={occasion.id}
                        className="p-4 bg-white rounded-lg border border-[#E4E5EB]"
                      >
                        <h3 className="font-semibold text-[#9D3567] mb-1">
                          {recipientName}
                        </h3>
                        <p className="text-sm text-[#322D29]">
                          {occasion.type} • {date.toLocaleDateString()}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recipients */}
            <div className="bg-[#FBF9F8] rounded-[10px] border border-[#E4E5EB] p-10">
              <div className="flex items-center justify-between mb-20">
                <div className="flex items-center gap-5">
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g clipPath="url(#clip0_485_1015)">
                      <path d="M3.32452 22H18.6756C20.2849 22 21.5927 20.6922 21.5927 19.083V4.54665C21.5927 2.93739 20.2849 1.6296 18.6756 1.6296H17.5186V0.8148C17.5186 0.366646 17.1519 0 16.7037 0C16.2556 0 15.8889 0.366646 15.8889 0.8148V1.6296H6.11121V0.8148C6.11121 0.366646 5.74449 0 5.29634 0C4.84818 0 4.48154 0.366646 4.48154 0.8148V1.6296H3.32452C1.71526 1.6296 0.407471 2.93739 0.407471 4.54665V19.083C0.407471 20.6922 1.71526 22 3.32452 22ZM2.03714 4.54665C2.03714 3.83778 2.61565 3.25927 3.32452 3.25927H4.48154V4.07407C4.48154 4.52222 4.84818 4.88887 5.29634 4.88887C5.74449 4.88887 6.11114 4.52222 6.11114 4.07407V3.25927H15.8889V4.07407C15.8889 4.52222 16.2556 4.88887 16.7037 4.88887C17.1519 4.88887 17.5185 4.52222 17.5185 4.07407V3.25927H18.6756C19.3844 3.25927 19.9629 3.83778 19.9629 4.54665V6.92593H2.03714V4.54665ZM2.03714 8.55553H19.9631V19.083C19.9631 19.7918 19.3846 20.3703 18.6757 20.3703H3.32452C2.61565 20.3703 2.03714 19.7918 2.03714 19.083V8.55553Z" fill="#9D3567"/>
                    </g>
                    <defs>
                      <clipPath id="clip0_485_1015">
                        <rect width="22" height="22" fill="white"/>
                      </clipPath>
                    </defs>
                  </svg>
                  <h2 className="text-xl font-lora font-semibold text-[#9D3567] leading-[55px]">
                    Recipients
                  </h2>
                </div>
                <Link
                  to="/recipients"
                  className="text-lg text-[#322D29] font-medium font-nunito hover:text-[#9D3567] transition-colors"
                >
                  View All
                </Link>
              </div>

              {recipients.length === 0 ? (
                <div className="text-center py-10">
                  <svg className="mx-auto mb-6" width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M15.0351 20.3417C13.5098 20.3416 12.0189 19.8893 10.7507 19.0419C9.48251 18.1944 8.49411 16.99 7.91045 15.5808C7.3268 14.1716 7.17411 12.621 7.47169 11.1251C7.76928 9.62915 8.50376 8.25504 9.58228 7.17652C10.6608 6.098 12.0349 5.36351 13.5309 5.06593C15.0268 4.76835 16.5774 4.92104 17.9866 5.50469C19.3957 6.08835 20.6002 7.07675 21.4476 8.34492C22.2951 9.61309 22.7474 11.1041 22.7475 12.6293C22.7453 14.6741 21.932 16.6345 20.4861 18.0804C19.0403 19.5262 17.0799 20.3395 15.0351 20.3417ZM15.0351 7.41773C14.0043 7.41781 12.9966 7.72356 12.1395 8.29633C11.2825 8.86909 10.6145 9.68314 10.2201 10.6355C9.82567 11.5879 9.72253 12.6359 9.92371 13.6469C10.1249 14.6579 10.6213 15.5866 11.3503 16.3154C12.0793 17.0443 13.008 17.5406 14.019 17.7417C15.0301 17.9427 16.078 17.8394 17.0304 17.4449C17.9827 17.0503 18.7967 16.3822 19.3693 15.5251C19.9419 14.6679 20.2476 13.6602 20.2475 12.6294C20.2458 11.2476 19.6961 9.92279 18.719 8.94574C17.7418 7.9687 16.4169 7.41917 15.0351 7.41773Z" fill="#9D3567"/>
                    <path d="M26.6659 32.0444C26.3916 32.0441 26.1249 31.9536 25.9071 31.7869C25.6893 31.6201 25.5324 31.3863 25.4607 31.1215L24.205 26.4926C23.9881 25.6986 23.5166 24.9978 22.8628 24.4978C22.209 23.9978 21.4091 23.7262 20.5861 23.7249H9.41411C8.59103 23.7262 7.79116 23.9978 7.13737 24.4978C6.48358 24.9978 6.01202 25.6986 5.79512 26.4926L4.53942 31.1215C4.49646 31.2799 4.42273 31.4283 4.32242 31.5581C4.22212 31.688 4.09722 31.7969 3.95485 31.8785C3.81248 31.9601 3.65543 32.0129 3.49266 32.0338C3.3299 32.0547 3.1646 32.0434 3.00622 32.0004C2.84784 31.9574 2.69948 31.8837 2.56959 31.7834C2.43971 31.6831 2.33085 31.5582 2.24924 31.4158C2.16762 31.2735 2.11485 31.1164 2.09393 30.9536C2.07302 30.7909 2.08436 30.6256 2.12732 30.4672L3.38302 25.8383C3.74403 24.5148 4.52975 23.3465 5.61938 22.513C6.70901 21.6794 8.04224 21.2269 9.41411 21.2249H20.586C21.9578 21.2269 23.2911 21.6794 24.3807 22.513C25.4703 23.3465 26.2561 24.5148 26.6171 25.8383L27.8728 30.4672C27.9159 30.6256 27.9273 30.7909 27.9065 30.9537C27.8856 31.1166 27.8329 31.2737 27.7513 31.4161C27.6696 31.5585 27.5607 31.6834 27.4307 31.7837C27.3008 31.8839 27.1523 31.9576 26.9939 32.0004C26.887 32.0297 26.7767 32.0445 26.6659 32.0444Z" fill="#9D3567"/>
                    <path d="M26.7831 17.2331C26.1254 17.233 25.4713 17.1368 24.8414 16.9475C24.5247 16.8517 24.2588 16.6341 24.1023 16.3426C23.9457 16.0511 23.9111 15.7094 24.0061 15.3924C24.1012 15.0754 24.318 14.809 24.6092 14.6517C24.9003 14.4944 25.242 14.459 25.5592 14.5533C26.1422 14.7279 26.7559 14.7749 27.3587 14.6913C27.9615 14.6077 28.5392 14.3953 29.0526 14.0685C29.566 13.7418 30.0031 13.3084 30.3342 12.7978C30.6652 12.2872 30.8825 11.7113 30.9713 11.1092C31.06 10.5071 31.0181 9.89304 30.8485 9.3086C30.6788 8.72416 30.3854 8.18308 29.9881 7.72212C29.5908 7.26115 29.0989 6.8911 28.5459 6.63709C27.9928 6.38309 27.3916 6.25109 26.7831 6.25005C25.8541 6.24609 24.9512 6.55738 24.222 7.13303C24.093 7.23477 23.9451 7.31005 23.7869 7.35459C23.6287 7.39912 23.4633 7.41203 23.3001 7.39257C23.1369 7.37311 22.9792 7.32166 22.8359 7.24118C22.6926 7.16069 22.5666 7.05274 22.4651 6.92351C22.3635 6.79427 22.2885 6.64629 22.2442 6.48802C22.1999 6.32976 22.1873 6.16431 22.207 6.00116C22.2268 5.838 22.2785 5.68034 22.3592 5.53718C22.4399 5.39403 22.5481 5.26819 22.6775 5.16688C23.8464 4.24386 25.2937 3.7444 26.7831 3.75005C28.571 3.75005 30.2858 4.46031 31.5501 5.7246C32.8143 6.98888 33.5246 8.70361 33.5246 10.4916C33.5246 12.2795 32.8143 13.9943 31.5501 15.2586C30.2858 16.5228 28.571 17.2331 26.7831 17.2331Z" fill="#9D3567"/>
                    <path d="M36.6658 27.9167C36.3869 27.9164 36.1162 27.8229 35.8965 27.6512C35.6768 27.4794 35.5208 27.2392 35.4532 26.9686L34.6865 23.8851C34.4625 23.0025 33.9505 22.2198 33.2315 21.6609C32.5124 21.1021 31.6275 20.7992 30.7169 20.8001H23.3333C23.0017 20.8001 22.6838 20.6684 22.4494 20.4339C22.2149 20.1995 22.0833 19.8816 22.0833 19.5501C22.0833 19.2185 22.2149 18.9006 22.4494 18.6662C22.6838 18.4317 23.0017 18.3001 23.3333 18.3001H30.7169C32.1847 18.299 33.6109 18.788 34.7693 19.6895C35.9278 20.591 36.7521 21.8533 37.1117 23.2765L37.88 26.3648C37.9261 26.5491 37.9295 26.7416 37.89 26.9274C37.8505 27.1133 37.7691 27.2877 37.652 27.4373C37.5349 27.587 37.3852 27.708 37.2143 27.791C37.0434 27.8741 36.8558 27.9171 36.6658 27.9167Z" fill="#9D3567"/>
                  </svg>
                  <h3 className="text-[32px] font-larken font-bold text-[#9D3567] leading-[77px] mb-4">
                    No recipients yet
                  </h3>
                  <p className="text-base text-[#322D29] font-nunito mb-6">
                    Add your first recipient to begin
                  </p>
                  <Link
                    to="/recipients/add"
                    className="inline-flex items-center justify-center w-[232px] h-[54px] bg-[#9D3567] text-white rounded font-nunito font-semibold uppercase text-sm tracking-wide hover:bg-[#8B2F5B] transition-all"
                  >
                    add RECIPIENTS
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {recipients.slice(0, 5).map((recipient) => (
                    <div
                      key={recipient.id}
                      className="p-4 bg-white rounded-lg border border-[#E4E5EB]"
                    >
                      <h3 className="font-semibold text-[#9D3567] mb-1">
                        {recipient.name}
                      </h3>
                      <p className="text-sm text-[#322D29]">
                        {recipient.relationship}
                      </p>
                    </div>
                  ))}
                  <Link
                    to="/recipients/add"
                    className="inline-flex items-center gap-2 text-sm text-[#9D3567] hover:text-[#8B2F5B] font-semibold transition-colors mt-4"
                  >
                    <Plus className="w-4 h-4" />
                    Add Recipient
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      
      {/* Wishlist Prompt Modal */}
      {showWishlistPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#9D3567]/10 rounded-full flex items-center justify-center">
                  <Gift className="w-6 h-6 text-[#9D3567]" />
                </div>
                <h2 className="text-2xl font-lora font-semibold text-[#322D29]">
                  Create Your Wishlist
                </h2>
              </div>
              <button
                onClick={() => setShowWishlistPrompt(false)}
                className="text-[#999] hover:text-[#322D29] transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <p className="text-[#322D29] font-hellix mb-6">
              Great! You've successfully registered. Would you like to create a wishlist for yourself? 
              This will help your benefactors find the perfect gifts for you.
            </p>
            
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowWishlistPrompt(false);
                  navigate("/wishlist");
                }}
                className="flex-1 px-6 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
              >
                Yes, Create Wishlist
              </button>
              <button
                onClick={() => setShowWishlistPrompt(false)}
                className="flex-1 px-6 py-3 border border-[#9D3567] text-[#9D3567] rounded-lg font-hellix font-semibold hover:bg-[#9D3567]/5 transition-colors"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}
      
      <Footer />
    </>
  );
}
