/**
 * Thank You page after survey submission
 * Shows a CTA to create an account for wishlist features
 */
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { CheckCircle, Gift, Heart } from "lucide-react";
import { useState, useEffect } from "react";

export default function SurveyThankYou() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isMounted, setIsMounted] = useState(false);
  
  const recipientId = searchParams.get("recipientId");
  const recipientName = searchParams.get("recipientName") || "Recipient";
  const recipientEmail = searchParams.get("recipientEmail") || "";
  const recipientFirstName = searchParams.get("recipientFirstName") || "";
  const recipientLastName = searchParams.get("recipientLastName") || "";

  // Debug logging
  useEffect(() => {
    console.log("[SurveyThankYou] URL params:", {
      recipientId,
      recipientName,
      recipientEmail,
      recipientFirstName,
      recipientLastName,
      allParams: Object.fromEntries(searchParams.entries())
    });
  }, [searchParams, recipientId, recipientName, recipientEmail, recipientFirstName, recipientLastName]);

  // Build registration URL with prepopulated data
  const registrationParams = new URLSearchParams();
  if (recipientFirstName) registrationParams.set("firstName", recipientFirstName);
  if (recipientLastName) registrationParams.set("lastName", recipientLastName);
  if (recipientEmail) registrationParams.set("email", recipientEmail);
  const registrationUrl = `/register/recipient${registrationParams.toString() ? `?${registrationParams.toString()}` : ""}`;
  
  // Debug the registration URL
  useEffect(() => {
    console.log("[SurveyThankYou] Registration URL:", registrationUrl);
  }, [registrationUrl]);

  // Prevent FOUC by ensuring component is mounted before rendering
  // Use a small delay to ensure skeleton shows first and styles are loaded
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  // Show skeleton loader to prevent FOUC (with inline styles to prevent flash)
  if (!isMounted) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#F6F2F0', padding: '4rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {/* Logo Skeleton */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ height: '4rem', width: '16rem', backgroundColor: '#E5E7EB', borderRadius: '0.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
        </div>

        {/* Main Content Skeleton */}
        <div style={{ maxWidth: '42rem', width: '100%', textAlign: 'center' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)', padding: '3rem' }}>
            {/* Success Icon Skeleton */}
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: '5rem', height: '5rem', backgroundColor: '#E5E7EB', borderRadius: '9999px', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
            </div>

            {/* Title Skeleton */}
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ height: '2.5rem', width: '12rem', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', margin: '0 auto', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
            </div>

            {/* Message Skeleton */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ height: '1.25rem', width: '100%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', marginBottom: '0.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
              <div style={{ height: '1.25rem', width: '85%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', margin: '0 auto', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
            </div>

            {/* Benefits Section Skeleton */}
            <div style={{ backgroundColor: '#F8F8F8', borderRadius: '0.5rem', padding: '2rem', marginBottom: '2rem', textAlign: 'left' }}>
              {/* Benefits Title Skeleton */}
              <div style={{ height: '1.5rem', width: '60%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', marginBottom: '1rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>

              {/* Benefit Items Skeleton */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {[1, 2].map((i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                    <div style={{ width: '2.5rem', height: '2.5rem', backgroundColor: '#E5E7EB', borderRadius: '9999px', flexShrink: 0, animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ height: '1.25rem', width: '50%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', marginBottom: '0.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                      <div style={{ height: '1rem', width: '100%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', marginBottom: '0.25rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                      <div style={{ height: '1rem', width: '90%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Button Skeleton */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{ height: '3rem', width: '12rem', backgroundColor: '#E5E7EB', borderRadius: '0.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
              <div style={{ height: '3rem', width: '12rem', backgroundColor: '#E5E7EB', borderRadius: '0.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
            </div>
          </div>
        </div>
        <style>{`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F6F2F0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 1rem' }}>
      {/* Logo */}
      <div style={{ marginBottom: '2rem' }}>
        <img
          src="https://cdn.builder.io/api/v1/image/assets%2F644ffd0a6cd842f99b86b99055264e43%2Fc4443580f0ad474d84bd2c2096538dc9?format=webp&width=800"
          alt="With Regards - It's giving...more than a gift"
          style={{ height: 'auto', width: 'auto', maxWidth: '250px' }}
        />
      </div>
      
      <div style={{ maxWidth: '42rem', margin: '0 auto', textAlign: 'center' }}>
        <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)', padding: '3rem' }}>
          {/* Success Icon */}
          <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: '5rem', height: '5rem', backgroundColor: 'rgba(157, 53, 103, 0.1)', borderRadius: '9999px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle style={{ width: '3rem', height: '3rem', color: '#9D3567' }} />
            </div>
          </div>

          {/* Thank You Message */}
          <h1 style={{ fontSize: '2.25rem', fontFamily: 'Lora, serif', fontWeight: 600, color: '#322D29', marginBottom: '1rem' }}>
            Thank You!
          </h1>
          <p style={{ fontSize: '1.125rem', color: '#322D29', marginBottom: '2rem', fontFamily: 'system-ui, sans-serif', lineHeight: '1.75' }}>
            Your survey has been submitted successfully. Your responses will help create better gift recommendations for you!
          </p>

          {/* Benefits Section */}
          <div style={{ backgroundColor: '#F8F8F8', borderRadius: '0.5rem', padding: '2rem', marginBottom: '2rem', textAlign: 'left' }}>
            <h2 style={{ fontSize: '1.25rem', fontFamily: 'Lora, serif', fontWeight: 600, color: '#322D29', marginBottom: '1rem' }}>
              Create an account to unlock more features:
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ width: '2.5rem', height: '2.5rem', backgroundColor: 'rgba(157, 53, 103, 0.1)', borderRadius: '9999px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '0.25rem' }}>
                  <Gift style={{ width: '1.25rem', height: '1.25rem', color: '#9D3567' }} />
                </div>
                <div>
                  <h3 style={{ fontFamily: 'Lora, serif', fontWeight: 600, color: '#322D29', marginBottom: '0.25rem' }}>
                    Create Your Wishlist
                  </h3>
                  <p style={{ color: '#322D29', fontFamily: 'system-ui, sans-serif', fontSize: '0.875rem' }}>
                    Add products you love with titles, descriptions, and links. Help your benefactors find the perfect gifts for you!
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ width: '2.5rem', height: '2.5rem', backgroundColor: 'rgba(157, 53, 103, 0.1)', borderRadius: '9999px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '0.25rem' }}>
                  <Heart style={{ width: '1.25rem', height: '1.25rem', color: '#9D3567' }} />
                </div>
                <div>
                  <h3 style={{ fontFamily: 'Lora, serif', fontWeight: 600, color: '#322D29', marginBottom: '0.25rem' }}>
                    Better Gift Recommendations
                  </h3>
                  <p style={{ color: '#322D29', fontFamily: 'system-ui, sans-serif', fontSize: '0.875rem' }}>
                    Your preferences and wishlist help benefactors discover gifts that truly match your interests and style.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center', alignItems: 'center' }}>
            <Link
              to={registrationUrl}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem 2rem', backgroundColor: '#9D3567', color: 'white', borderRadius: '0.5rem', fontFamily: 'system-ui, sans-serif', fontWeight: 600, textDecoration: 'none', transition: 'background-color 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#8B2F5C'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#9D3567'}
            >
              Create Account
            </Link>
            <button
              onClick={() => navigate("/")}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem 2rem', border: '1px solid #9D3567', color: '#9D3567', borderRadius: '0.5rem', fontFamily: 'system-ui, sans-serif', fontWeight: 600, backgroundColor: 'transparent', cursor: 'pointer', transition: 'background-color 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(157, 53, 103, 0.05)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

