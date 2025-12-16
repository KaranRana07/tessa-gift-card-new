/**
 * Public Survey Page - No authentication required
 * Accessed via invitation token: /survey/invite/:token
 */
import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://backend.withregards.com/api/v1';

interface SurveyQuestion {
  id: number;
  question_text: string;
  question_type: string;
  order: number;
  step_number: number;
  is_required: boolean;
  placeholder?: string;
  help_text?: string;
  options?: Array<{
    id: number;
    option_text: string;
    option_value: string;
  }>;
}

interface SurveyStep {
  id: number;
  step_number: number;
  title: string;
  description?: string;
}

interface Survey {
  id: number;
  title: string;
  description?: string;
  steps: SurveyStep[];
  questions: SurveyQuestion[];
}

export default function PublicSurvey() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [recipient, setRecipient] = useState<{ id: number | null; name: string; email: string } | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [responses, setResponses] = useState<Record<number, any>>({});
  const [mounted, setMounted] = useState(false);

  // Ensure component is mounted before showing content
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!token) {
      toast.error("Invalid survey link");
      return;
    }

    const loadSurvey = async () => {
      try {
        setLoading(true);
        console.log(`[PublicSurvey] Loading survey with token: ${token}`);
        console.log(`[PublicSurvey] API URL: ${API_BASE_URL}/public/survey/${token}`);
        
        const response = await fetch(`${API_BASE_URL}/public/survey/${token}`);
        
        console.log(`[PublicSurvey] Response status: ${response.status}`);
        
        if (!response.ok) {
          let errorDetail = "Failed to load survey";
          try {
            const error = await response.json();
            errorDetail = error.detail || error.message || errorDetail;
            console.error("[PublicSurvey] API Error:", error);
          } catch (e) {
            const text = await response.text();
            console.error("[PublicSurvey] Error response text:", text);
            errorDetail = text || errorDetail;
          }
          throw new Error(errorDetail);
        }

        const data = await response.json();
        console.log("[PublicSurvey] Survey data received:", data);
        
        if (!data.survey) {
          throw new Error("Survey data not found in response");
        }
        
        setSurvey(data.survey);
        setRecipient(data.recipient);
      } catch (err: any) {
        console.error("[PublicSurvey] Error loading survey:", err);
        toast.error(err.message || "Failed to load survey. Please check the link and try again.");
        // Don't redirect immediately - show error to user
      } finally {
        setLoading(false);
      }
    };

    loadSurvey();
  }, [token]);

  const steps = survey?.steps || [];
  const sortedSteps = [...steps].sort((a, b) => a.step_number - b.step_number);
  const questionsByStep = sortedSteps.length > 0
    ? sortedSteps.map(step => ({
        step,
        questions: (survey?.questions || [])
          .filter(q => q.step_number === step.step_number)
          .sort((a, b) => a.order - b.order)
      }))
    : [{ step: { id: 0, step_number: 1, title: "Survey" }, questions: survey?.questions || [] }];

  const totalSteps = questionsByStep.length;
  const currentStep = questionsByStep[currentStepIndex];
  const currentQuestions = currentStep?.questions || [];

  const handleResponseChange = (questionId: number, value: any) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const handleNext = () => {
    if (currentStepIndex < totalSteps - 1) {
      window.scrollTo(0, 0);
      setCurrentStepIndex(currentStepIndex + 1);
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      window.scrollTo(0, 0);
      setCurrentStepIndex(currentStepIndex - 1);
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
    }
  };

  const handleSubmit = async () => {
    if (!token) return;

    // Validate required questions
    const requiredQuestions = currentQuestions.filter(q => q.is_required);
    const missingRequired = requiredQuestions.filter(q => !responses[q.id] || 
      (Array.isArray(responses[q.id]) && responses[q.id].length === 0));

    if (missingRequired.length > 0) {
      toast.error("Please answer all required questions");
      return;
    }

    try {
      setSubmitting(true);

      // Format responses for API
      const formattedResponses: Record<string, any> = {};
      Object.keys(responses).forEach(questionId => {
        const value = responses[parseInt(questionId)];
        formattedResponses[questionId] = {
          response_text: typeof value === 'string' ? value : null,
          response_value: typeof value === 'string' || typeof value === 'number' ? String(value) : null,
          response_values: Array.isArray(value) ? value : null,
          response_data: typeof value === 'object' && !Array.isArray(value) ? value : {}
        };
      });

      const response = await fetch(`${API_BASE_URL}/public/survey/${token}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formattedResponses),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to submit survey");
      }

      const result = await response.json();
      
      console.log("[PublicSurvey] Survey submission result:", result);
      console.log("[PublicSurvey] Current recipient state:", recipient);
      
      // Use recipient data from state (already loaded) or from API response
      const recipientId = result.recipient_id || recipient?.id;
      const recipientName = result.recipient_name || recipient?.name || "";
      const recipientEmail = result.recipient_email || recipient?.email || "";
      
      // Parse first and last name from recipient name or use API response
      let recipientFirstName = result.recipient_first_name || "";
      let recipientLastName = result.recipient_last_name || "";
      
      // If API didn't provide first/last name, try to parse from recipient name
      if (!recipientFirstName && !recipientLastName && recipientName) {
        const nameParts = recipientName.trim().split(/\s+/);
        recipientFirstName = nameParts[0] || "";
        recipientLastName = nameParts.slice(1).join(" ") || nameParts[0] || "";
      }
      
      // Always include recipient info if we have it, even if some fields are empty
      const params = new URLSearchParams();
      if (recipientId) params.set("recipientId", String(recipientId));
      if (recipientName) params.set("recipientName", recipientName);
      if (recipientEmail) params.set("recipientEmail", recipientEmail);
      if (recipientFirstName) params.set("recipientFirstName", recipientFirstName);
      if (recipientLastName) params.set("recipientLastName", recipientLastName);
      
      const thankYouUrl = `/survey/thank-you?${params.toString()}`;
      console.log("[PublicSurvey] Navigating to thank you page:", thankYouUrl);
      console.log("[PublicSurvey] Params being sent:", {
        recipientId,
        recipientName,
        recipientEmail,
        recipientFirstName,
        recipientLastName,
        paramsString: params.toString()
      });
      navigate(thankYouUrl);
    } catch (err: any) {
      console.error("Error submitting survey:", err);
      toast.error(err.message || "Failed to submit survey. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Show skeleton loader while loading or not mounted
  if (loading || !mounted) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#F6F2F0', padding: '4rem 1rem' }}>
        {/* Main Content Skeleton */}
        <div style={{ maxWidth: '48rem', margin: '0 auto' }}>
          {/* Logo Skeleton */}
          <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
            <div style={{ height: '4rem', width: '16rem', backgroundColor: '#E5E7EB', borderRadius: '0.5rem', margin: '0 auto', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
          </div>

          {/* Title Skeleton */}
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)', padding: '2rem', marginBottom: '1.5rem' }}>
            <div style={{ height: '2rem', width: '75%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', marginBottom: '1rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
            <div style={{ height: '1rem', width: '100%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', marginBottom: '0.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
            <div style={{ height: '1rem', width: '83%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
          </div>

          {/* Step Indicator Skeleton */}
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)', padding: '1.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem' }}>
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ height: '2.5rem', width: '2.5rem', backgroundColor: '#E5E7EB', borderRadius: '9999px', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                {i < 3 && <div style={{ height: '0.25rem', width: '4rem', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>}
              </div>
            ))}
          </div>

          {/* Question Skeleton */}
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)', padding: '2rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {[1, 2, 3].map((i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ height: '1.5rem', width: '75%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                  <div style={{ height: '3rem', width: '100%', backgroundColor: '#E5E7EB', borderRadius: '0.25rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
                </div>
              ))}
            </div>
          </div>

          {/* Button Skeleton */}
          <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
            <div style={{ height: '3rem', width: '8rem', backgroundColor: '#E5E7EB', borderRadius: '0.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
            <div style={{ height: '3rem', width: '8rem', backgroundColor: '#E5E7EB', borderRadius: '0.5rem', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}></div>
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

  if (!survey) {
    return (
      <div className="min-h-screen bg-[#F6F2F0] flex flex-col items-center justify-center py-16 px-4">
        {/* Logo */}
        <div className="mb-8">
          <img
            src="https://cdn.builder.io/api/v1/image/assets%2F644ffd0a6cd842f99b86b99055264e43%2Fc4443580f0ad474d84bd2c2096538dc9?format=webp&width=800"
            alt="With Regards - It's giving...more than a gift"
            className="h-auto w-auto max-w-[250px]"
          />
        </div>
        
        <div className="max-w-md bg-white rounded-lg shadow-sm p-12 text-center">
          <div className="mb-6">
            <div className="text-6xl font-lora font-semibold text-[#9D3567] mb-4">
              404
            </div>
            <h2 className="text-2xl font-lora font-semibold text-[#322D29] mb-4">
              Survey Not Found
            </h2>
          </div>
          <p className="text-[#322D29] font-hellix mb-4 leading-relaxed">
            The survey link may be invalid, expired, or already completed.
          </p>
          <p className="text-sm text-[#999] font-hellix mb-8">
            Please contact the person who sent you this invitation for a new link.
          </p>
          <button
            onClick={() => navigate("/")}
            className="px-8 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  const replacePlaceholders = (text: string): string => {
    if (!text || !recipient) return text;
    return text.replace(/\{\{RECIPIENT_NAME\}\}/g, recipient.name);
  };

  return (
    <div className="min-h-screen bg-[#F6F2F0] py-16">
      <div className="max-w-3xl mx-auto px-4">
        {/* Logo */}
        <div className="mb-8 text-center">
          <img
            src="https://cdn.builder.io/api/v1/image/assets%2F644ffd0a6cd842f99b86b99055264e43%2Fc4443580f0ad474d84bd2c2096538dc9?format=webp&width=800"
            alt="With Regards - It's giving...more than a gift"
            className="h-auto w-auto max-w-[250px] mx-auto"
          />
        </div>
        
        <div className="bg-white rounded-lg shadow-sm p-8">
          <h1 className="text-3xl font-lora font-semibold text-[#322D29] mb-2">
            {survey.title}
          </h1>
          {survey.description && (
            <p className="text-[#322D29] mb-8 font-hellix">
              {replacePlaceholders(survey.description)}
            </p>
          )}

          {/* Step indicator */}
          {totalSteps > 1 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-hellix text-[#999]">
                  Step {currentStepIndex + 1} of {totalSteps}
                </span>
                <span className="text-sm font-hellix text-[#999]">
                  {Math.round(((currentStepIndex + 1) / totalSteps) * 100)}% Complete
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-[#9D3567] h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((currentStepIndex + 1) / totalSteps) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Current step title */}
          {currentStep?.step && (
            <div className="mb-6">
              <h2 className="text-xl font-lora font-semibold text-[#322D29] mb-2">
                {currentStep.step.title}
              </h2>
              {currentStep.step.description && (
                <p className="text-[#322D29] font-hellix">
                  {replacePlaceholders(currentStep.step.description)}
                </p>
              )}
            </div>
          )}

          {/* Questions */}
          <div className="space-y-6 mb-8">
            {currentQuestions.map((question) => {
              const responseValue = responses[question.id];

              return (
                <div key={question.id} className="space-y-2">
                  <label className="block text-sm font-lora font-medium text-[#322D29]">
                    {replacePlaceholders(question.question_text)}
                    {question.is_required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  {question.help_text && (
                    <p className="text-xs text-[#999] font-hellix">
                      {replacePlaceholders(question.help_text)}
                    </p>
                  )}

                  {/* Render input based on question type */}
                  {question.question_type === "text" && (
                    <input
                      type="text"
                      value={responseValue || ""}
                      onChange={(e) => handleResponseChange(question.id, e.target.value)}
                      placeholder={question.placeholder || ""}
                      className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                    />
                  )}

                  {question.question_type === "textarea" && (
                    <textarea
                      value={responseValue || ""}
                      onChange={(e) => handleResponseChange(question.id, e.target.value)}
                      placeholder={question.placeholder || ""}
                      rows={4}
                      className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                    />
                  )}

                  {question.question_type === "single_select" && question.options && (
                    <div className="space-y-2">
                      {question.options.map((option) => (
                        <label
                          key={option.id}
                          className="flex items-center gap-3 p-3 border border-[#E9EAEB] rounded-lg hover:bg-[#F8F8F8] cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={`question_${question.id}`}
                            value={option.option_value}
                            checked={responseValue === option.option_value}
                            onChange={() => handleResponseChange(question.id, option.option_value)}
                            className="w-4 h-4 text-[#9D3567] focus:ring-[#9D3567]"
                          />
                          <span className="font-hellix text-[#322D29]">{option.option_text}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {question.question_type === "multi_select" && question.options && (
                    <div className="space-y-2">
                      {question.options.map((option) => (
                        <label
                          key={option.id}
                          className="flex items-center gap-3 p-3 border border-[#E9EAEB] rounded-lg hover:bg-[#F8F8F8] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={Array.isArray(responseValue) && responseValue.includes(option.option_value)}
                            onChange={(e) => {
                              const current = Array.isArray(responseValue) ? responseValue : [];
                              if (e.target.checked) {
                                handleResponseChange(question.id, [...current, option.option_value]);
                              } else {
                                handleResponseChange(question.id, current.filter(v => v !== option.option_value));
                              }
                            }}
                            className="w-4 h-4 text-[#9D3567] focus:ring-[#9D3567]"
                          />
                          <span className="font-hellix text-[#322D29]">{option.option_text}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {question.question_type === "rating" && (
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => handleResponseChange(question.id, rating)}
                          className={`w-12 h-12 rounded-lg border-2 font-hellix font-semibold transition-colors ${
                            responseValue === rating
                              ? "bg-[#9D3567] text-white border-[#9D3567]"
                              : "bg-white text-[#322D29] border-[#E9EAEB] hover:border-[#9D3567]"
                          }`}
                        >
                          {rating}
                        </button>
                      ))}
                    </div>
                  )}

                  {question.question_type === "date" && (
                    <input
                      type="date"
                      value={responseValue || ""}
                      onChange={(e) => handleResponseChange(question.id, e.target.value)}
                      className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Navigation buttons */}
          <div className="flex justify-between gap-4">
            <button
              onClick={handleBack}
              disabled={currentStepIndex === 0}
              className="px-6 py-3 border border-[#9D3567] text-[#9D3567] rounded-lg font-hellix font-semibold hover:bg-[#9D3567]/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Back
            </button>
            <button
              onClick={handleNext}
              disabled={submitting}
              className="px-6 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : currentStepIndex < totalSteps - 1 ? (
                "Next"
              ) : (
                "Submit"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

