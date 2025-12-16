import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAppContext } from "../App";
import Header from "../components/Header";
import Footer from "../components/Footer";
import PostSurveyModal from "../components/PostSurveyModal";
import { surveysAPI, usersAPI } from "../services/api";

interface SurveyStep {
  id: number;
  step_number: number;
  title: string;
  description?: string;
}

interface SurveyQuestion {
  id: number;
  question_text: string;
  question_type: string;
  order: number;
  step_number: number;
  is_required: boolean;
  options?: SurveyQuestionOption[];
}

interface SurveyQuestionOption {
  id: number;
  option_text: string;
  option_value: string;
  order: number;
  option_metadata?: {
    help_text?: string;
  };
}

interface Survey {
  id: number;
  name: string;
  description?: string;
  steps: SurveyStep[];
  questions: SurveyQuestion[];
}

export default function Survey() {
  const { user, recipients, setRecipients, isInitializing } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const recipientId = searchParams.get("recipientId");

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingRecipients, setLoadingRecipients] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [responses, setResponses] = useState<Record<number, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showPostSurveyModal, setShowPostSurveyModal] = useState(false);

  // Load recipients if not already loaded
  useEffect(() => {
    if (isInitializing || !user || recipients.length > 0) return;

    const loadRecipients = async () => {
      try {
        setLoadingRecipients(true);
        const recipientsData = await usersAPI.getRecipients();
        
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
            preferences: { occasions: [] },
            upcomingOccasions: 0,
          };
        });
        
        setRecipients(transformedRecipients);
      } catch (err: any) {
        console.error("Error loading recipients:", err);
        toast.error("Failed to load recipients.");
      } finally {
        setLoadingRecipients(false);
      }
    };

    loadRecipients();
  }, [user, isInitializing, recipients.length, setRecipients]);

  useEffect(() => {
    // Wait for session restoration to complete
    if (isInitializing) return;
    
    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
      return;
    }
    if (!recipientId) {
      navigate("/recipients");
      return;
    }

    // Load survey
    const loadSurvey = async () => {
      try {
        setLoading(true);
        // Get assigned surveys (filtered by target_user_type = "benefactor")
        const assignedSurveys = await surveysAPI.getAssignedSurveys();
        
        if (assignedSurveys.length === 0) {
          toast.error("No surveys available. Please contact support.");
          navigate("/recipients");
          return;
        }

        // Get the first survey (or you could allow selection)
        const firstSurvey = assignedSurveys[0];
        
        // Fetch full survey details with steps and questions
        const surveyDetails = await surveysAPI.getSurveyForTaking(firstSurvey.id);
        
        setSurvey(surveyDetails);
      } catch (err: any) {
        console.error("Error loading survey:", err);
        toast.error("Failed to load survey. Please try again.");
        navigate("/recipients");
      } finally {
        setLoading(false);
      }
    };

    if (user && recipientId) {
      loadSurvey();
    }
  }, [user, isInitializing, recipientId, navigate]);

  // Handle recipient not found - must be after all hooks
  useEffect(() => {
    const recipient = recipients.find(r => r.id === recipientId);
    if (!recipient && !loadingRecipients && !isInitializing && user && recipientId) {
      toast.error("Recipient not found");
      navigate("/recipients");
    }
  }, [recipients, recipientId, loadingRecipients, isInitializing, user, navigate]);

  // Show loading while initializing, loading recipients, or loading survey
  if (isInitializing || loading || loadingRecipients) {
    return (
      <>
        <Header />
        <main className="min-h-screen relative bg-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#9D3567]"></div>
              <p className="mt-4 text-sm text-gray-500">
                {loadingRecipients ? "Loading recipient..." : "Loading survey..."}
              </p>
            </div>
          </div>
        </main>
      </>
    );
  }

  // Early returns after all hooks
  if (!user || !survey) {
    return null;
  }

  if (!recipientId) {
    return null; // Will redirect in useEffect
  }

  const recipient = recipients.find(r => r.id === recipientId);

  if (!recipient && !loadingRecipients) {
    return (
      <>
        <Header />
        <main className="min-h-screen relative bg-white">
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <p className="text-lg text-gray-700">Recipient not found. Redirecting...</p>
            </div>
          </div>
        </main>
      </>
    );
  }

  // Helper function to replace placeholders in question text
  const replacePlaceholders = (text: string): string => {
    if (!text) return text;
    if (!recipient) return text;
    return text.replace(/\{\{RECIPIENT_NAME\}\}/g, recipient.name);
  };

  // Group questions by steps (like admin preview)
  const steps = survey.steps || [];
  const sortedSteps = steps.length > 0 
    ? [...steps].sort((a, b) => a.step_number - b.step_number)
    : [];

  const questionsByStep = sortedSteps.length > 0 
    ? sortedSteps.map(step => ({
        step,
        questions: (survey.questions || []).filter(q => 
          q.step_number === step.step_number
        ).sort((a, b) => a.order - b.order)
      }))
    : [{ step: null, questions: (survey.questions || []).sort((a, b) => a.order - b.order) }];

  const totalSteps = questionsByStep.length;
  const currentStepData = questionsByStep[currentStepIndex];
  const currentStep = currentStepData?.step;
  const currentStepQuestions = currentStepData?.questions || [];
  const progress = totalSteps > 0 ? Math.round(((currentStepIndex + 1) / totalSteps) * 100) : 0;

  const handleAnswerChange = (questionId: number, value: any) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value,
    }));
  };

  // Check if all required questions are answered
  // When on last step, check all steps; otherwise check current step only
  const areAllRequiredQuestionsAnswered = () => {
    if (currentStepIndex === totalSteps - 1) {
      // On last step: check all required questions across all steps
      return questionsByStep.every(stepData => {
        return stepData.questions.every(question => {
          if (!question.is_required) return true;
          const answer = responses[question.id];
          // Check if answer exists and is not empty
          if (answer === undefined || answer === null || answer === "") return false;
          // For arrays (multi-select), check if not empty
          if (Array.isArray(answer) && answer.length === 0) return false;
          return true;
        });
      });
    } else {
      // On intermediate steps: check only current step
      return currentStepQuestions.every(question => {
        if (!question.is_required) return true;
        const answer = responses[question.id];
        // Check if answer exists and is not empty
        if (answer === undefined || answer === null || answer === "") return false;
        // For arrays (multi-select), check if not empty
        if (Array.isArray(answer) && answer.length === 0) return false;
        return true;
      });
    }
  };

  const handleNext = async () => {
    if (currentStepIndex < totalSteps - 1) {
      // Scroll to top immediately before changing step
      window.scrollTo(0, 0);
      setCurrentStepIndex(currentStepIndex + 1);
      // Also scroll after a small delay to ensure it happens after render
      setTimeout(() => {
        window.scrollTo(0, 0);
      }, 100);
    } else {
      await handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      // Scroll to top immediately before changing step
      window.scrollTo(0, 0);
      setCurrentStepIndex(currentStepIndex - 1);
      // Also scroll after a small delay to ensure it happens after render
      setTimeout(() => {
        window.scrollTo(0, 0);
      }, 100);
    }
  };

  const handleSubmit = async () => {
    if (!survey || !recipientId) return;

    try {
      setSubmitting(true);

      // Submit all responses
      for (const [questionId, answer] of Object.entries(responses)) {
        if (answer === undefined || answer === null || answer === "") continue;

        const question = survey.questions?.find(q => q.id === parseInt(questionId));
        if (!question) continue;

        let responseData: any = {
          question_id: parseInt(questionId),
          filled_for_id: parseInt(recipientId),
        };

        // Format answer based on question type to match backend schema
        if (question.question_type === "single_select") {
          // Single select: use response_value (option value as string)
          if (Array.isArray(answer)) {
            // If array, take first item
            const optionId = answer[0];
            const option = question.options?.find(opt => opt.id === optionId);
            responseData.response_value = option?.option_value || String(optionId);
          } else {
            // Find option by ID or text
            const option = question.options?.find(opt => opt.id === answer || opt.option_text === answer);
            if (option) {
              responseData.response_value = option.option_value;
            } else {
              responseData.response_value = String(answer);
            }
          }
        } else if (question.question_type === "multi_select") {
          // Multi select: use response_values (array of option values as strings)
          if (Array.isArray(answer)) {
            const optionValues = answer.map(optionId => {
              const option = question.options?.find(opt => opt.id === optionId);
              return option?.option_value || String(optionId);
            });
            responseData.response_values = optionValues;
          } else {
            // Single value, convert to array
            const option = question.options?.find(opt => opt.id === answer || opt.option_text === answer);
            responseData.response_values = option ? [option.option_value] : [String(answer)];
          }
        } else if (question.question_type === "text" || question.question_type === "textarea") {
          responseData.response_text = String(answer);
        } else if (question.question_type === "number" || question.question_type === "rating") {
          // Store as response_value for numeric responses
          responseData.response_value = String(answer);
        } else if (question.question_type === "boolean") {
          responseData.response_value = String(Boolean(answer));
        }

        await surveysAPI.submitResponse(survey.id, responseData);
      }

      toast.success("Survey completed successfully!");
      
      // Update recipient in context
      const updatedRecipients = recipients.map(r => {
        if (r.id === recipientId) {
          return {
            ...r,
            benefactorSurveyCompleted: true,
            recipientSurveyCompleted: false,
          };
        }
        return r;
      });
      setRecipients(updatedRecipients);
      
      // Show modal instead of navigating
      setShowPostSurveyModal(true);
    } catch (err: any) {
      console.error("Error submitting survey:", err);
      toast.error("Failed to submit survey. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };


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

        <div className="relative z-10 max-w-[950px] mx-auto px-4 py-16">
          <div className="bg-white rounded-[10px] p-16">
            <div className="max-w-[623px] mx-auto space-y-10">
              {/* Progress Header */}
              <div className="flex items-center justify-end">
                <div className="text-xl font-hellix font-semibold leading-[33.75px] text-[#9D3567]">
                  {progress}%
                </div>
              </div>

              {/* Step Title and Description */}
              {currentStep && (
                <div className="space-y-2 mb-8">
                  <h2 className="text-2xl font-lora font-semibold leading-[40px] text-[#9D3567]">
                    {currentStep.title}
                  </h2>
                  {currentStep.description && (
                    <p className="text-lg font-hellix font-normal leading-[28px] text-[#322D29]">
                      {replacePlaceholders(currentStep.description)}
                    </p>
                  )}
                </div>
              )}

              {/* All Questions from Current Step */}
              <div className="space-y-8">
                {currentStepQuestions.map((question, qIndex) => {
                  const getCurrentAnswer = () => {
                    return responses[question.id];
                  };

                  return (
                    <div key={question.id} className="space-y-6">
                      {/* Question Title */}
                      <div>
                        <h3 className="text-[28px] font-lora font-semibold leading-[40px] tracking-[-0.5px] text-[#9D3567]">
                          {replacePlaceholders(question.question_text)}
                        </h3>
                        {question.help_text && (
                          <p className="text-sm font-hellix font-normal leading-[20px] text-[#999] mt-2">
                            {replacePlaceholders(question.help_text)}
                          </p>
                        )}
                      </div>

                      {/* Question Options/Input */}
                      <div className="space-y-3">
                        {(question.question_type === "single_select" || question.question_type === "multi_select") && question.options && (
                          <div className="space-y-3">
                            {question.options
                              .sort((a, b) => a.order - b.order)
                              .map((option) => {
                                const isSelected = question.question_type === "single_select"
                                  ? getCurrentAnswer() === option.id || getCurrentAnswer() === option.option_text
                                  : (getCurrentAnswer() as number[] || []).includes(option.id) || (getCurrentAnswer() as string[] || []).includes(option.option_text);
                                
                                return (
                                  <label
                                    key={option.id}
                                    className={`flex items-start gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                                      isSelected 
                                        ? 'border-[#9D3567] bg-[#9D3567]/5' 
                                        : 'border-[#E9EAEB] bg-white hover:border-[#9D3567]/50 hover:bg-[#F6F2F0]'
                                    }`}
                                  >
                                    <div className="relative flex-shrink-0 mt-0.5">
                                      {question.question_type === "single_select" ? (
                                        <>
                                          <input
                                            type="radio"
                                            name={`question-${question.id}`}
                                            value={option.id}
                                            checked={isSelected}
                                            onChange={() => handleAnswerChange(question.id, option.id)}
                                            className="sr-only"
                                          />
                                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                            isSelected 
                                              ? 'border-[#9D3567] bg-[#9D3567]' 
                                              : 'border-[#9D3567] bg-white'
                                          }`}>
                                            {isSelected && (
                                              <div className="w-2.5 h-2.5 rounded-full bg-white"></div>
                                            )}
                                          </div>
                                        </>
                                      ) : (
                                        <>
                                          <input
                                            type="checkbox"
                                            value={option.id}
                                            checked={isSelected}
                                            onChange={() => {
                                              const current = getCurrentAnswer() as number[] || [];
                                              if (isSelected) {
                                                handleAnswerChange(question.id, current.filter(id => id !== option.id));
                                              } else {
                                                handleAnswerChange(question.id, [...current, option.id]);
                                              }
                                            }}
                                            className="sr-only"
                                          />
                                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                                            isSelected 
                                              ? 'border-[#9D3567] bg-[#9D3567]' 
                                              : 'border-[#9D3567] bg-white'
                                          }`}>
                                            {isSelected && (
                                              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M2 7L5.5 10.5L12 4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                              </svg>
                                            )}
                                          </div>
                                        </>
                                      )}
                                    </div>
                                    <div className="flex-1">
                                      <span className="text-lg font-hellix font-normal leading-[28px] text-[#322D29] block">
                                        {option.option_text}
                                      </span>
                                      {option.option_metadata?.help_text && (
                                        <span className="text-sm font-hellix font-normal leading-[20px] text-[#999] mt-1 block">
                                          {option.option_metadata.help_text}
                                        </span>
                                      )}
                                    </div>
                                  </label>
                                );
                              })}
                          </div>
                        )}

                        {(question.question_type === "text" || question.question_type === "textarea") && (
                          <textarea
                            value={getCurrentAnswer() as string || ""}
                            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                            placeholder="Tell us more..."
                            className="w-full h-[120px] px-4 py-3 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#322D29] placeholder:text-[#999] font-hellix resize-none"
                            required={question.is_required}
                          />
                        )}

                        {question.question_type === "number" && (
                          <input
                            type="number"
                            value={getCurrentAnswer() as number || ""}
                            onChange={(e) => handleAnswerChange(question.id, parseFloat(e.target.value) || 0)}
                            placeholder="Enter a number"
                            className="w-full h-[52px] px-4 border border-[#9D356780] rounded focus:outline-none focus:ring-2 focus:ring-[#9D3567]/30 focus:border-[#9D3567] text-[#322D29] placeholder:text-[#999] font-hellix"
                            required={question.is_required}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between pt-6 border-t border-[#E9EAEB]">
                <button
                  onClick={handleBack}
                  disabled={currentStepIndex === 0}
                  className="w-[246px] h-[54px] bg-[#9D3567] rounded text-white text-base font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M0.229142 10.553C0.229376 10.5532 0.229571 10.5535 0.229844 10.5538L4.31203 14.6163C4.61785 14.9206 5.1125 14.9195 5.41691 14.6136C5.72129 14.3078 5.72012 13.8131 5.4143 13.5088L2.67352 10.7813L19.2188 10.7813C19.6502 10.7813 20 10.4315 20 10C20 9.56852 19.6502 9.21875 19.2188 9.21875L2.67355 9.21875L5.41426 6.49125C5.72008 6.18688 5.72125 5.69223 5.41688 5.38641C5.11246 5.08051 4.61777 5.07946 4.31199 5.38375L0.229805 9.44625C0.229571 9.44649 0.229374 9.44676 0.229102 9.44699C-0.0768752 9.75239 -0.0758987 10.2486 0.229142 10.553Z" fill="white"/>
                  </svg>
                  BACK
                </button>

                {/* Step Indicators */}
                <div className="flex items-center gap-2">
                  {questionsByStep.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        window.scrollTo(0, 0);
                        setCurrentStepIndex(index);
                        setTimeout(() => {
                          window.scrollTo(0, 0);
                        }, 100);
                      }}
                      className={`h-2 rounded-full transition-all ${
                        index === currentStepIndex
                          ? 'w-8 bg-[#9D3567]'
                          : 'w-2 bg-gray-300 hover:bg-gray-400'
                      }`}
                      aria-label={`Go to step ${index + 1}`}
                    />
                  ))}
                </div>

                <button
                  onClick={handleNext}
                  disabled={submitting || (currentStepIndex === totalSteps - 1 && !areAllRequiredQuestionsAnswered())}
                  className="w-[246px] h-[54px] bg-[#9D3567] rounded text-white text-base font-hellix font-semibold uppercase tracking-[1px] leading-[20.8px] hover:bg-[#8B2F5C] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "SUBMITTING..." : currentStepIndex === totalSteps - 1 ? "COMPLETE" : "NEXT"}
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19.7709 9.44699C19.7706 9.44676 19.7704 9.44648 19.7702 9.44625L15.688 5.38375C15.3821 5.07941 14.8875 5.08054 14.5831 5.3864C14.2787 5.69222 14.2799 6.18687 14.5857 6.49125L17.3265 9.21875H0.78125C0.349766 9.21875 0 9.56851 0 10C0 10.4315 0.349766 10.7812 0.78125 10.7812H17.3264L14.5857 13.5087C14.2799 13.8131 14.2788 14.3078 14.5831 14.6136C14.8875 14.9195 15.3822 14.9205 15.688 14.6162L19.7702 10.5537C19.7704 10.5535 19.7706 10.5532 19.7709 10.553C20.0769 10.2476 20.0759 9.75136 19.7709 9.44699Z" fill="white"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      
      {recipient && (
        <PostSurveyModal
          isOpen={showPostSurveyModal}
          recipientName={recipient.name}
          recipientId={recipientId!}
          onClose={(shouldNavigate = true) => {
            setShowPostSurveyModal(false);
            if (shouldNavigate) {
              navigate("/recipients");
            }
          }}
        />
      )}
    </>
  );
}
