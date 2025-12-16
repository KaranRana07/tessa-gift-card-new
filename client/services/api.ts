/**
 * API service layer for frontend
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://backend.withregards.com/api/v1';

// Token management
const getToken = (): string | null => {
  return localStorage.getItem('access_token');
};

const setToken = (token: string): void => {
  localStorage.setItem('access_token', token);
};

const removeToken = (): void => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};

const getRefreshToken = (): string | null => {
  return localStorage.getItem('refresh_token');
};

const setRefreshToken = (token: string): void => {
  localStorage.setItem('refresh_token', token);
};

// Global logout handler
let logoutHandler: (() => void) | null = null;

export const setLogoutHandler = (handler: () => void) => {
  logoutHandler = handler;
};

// Token refresh state to prevent multiple simultaneous refresh attempts
let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  // If already refreshing, return the existing promise
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        return null;
      }

      // Backend expects refresh_token as a query parameter or form data
      // Using URLSearchParams for form data (more reliable for FastAPI)
      const formData = new URLSearchParams();
      formData.append('refresh_token', refreshToken);
      
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      if (!response.ok) {
        // Refresh token is invalid or expired
        return null;
      }

      const data = await response.json();
      const newAccessToken = data.access_token;
      
      // Update stored tokens
      setToken(newAccessToken);
      if (data.refresh_token) {
        setRefreshToken(data.refresh_token);
      }

      return newAccessToken;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

const handleAuthError = async (originalRequest?: RequestInit) => {
  // Try to refresh the token first
  const newToken = await refreshAccessToken();
  
  if (newToken && originalRequest) {
    // Retry the original request with the new token
    return newToken;
  }
  
  // If refresh failed or no original request, logout
  removeToken();
  
  // Call logout handler if set (will clear user context and redirect)
  if (logoutHandler) {
    logoutHandler();
  } else {
    // Fallback: redirect to login if handler not set
    // Store current path for redirect after login
    const currentPath = window.location.pathname;
    if (currentPath !== '/login' && currentPath !== '/register') {
      sessionStorage.setItem('redirectAfterLogin', currentPath);
    }
    window.location.href = '/login';
  }
  
  return null;
};

// API request helper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  retryCount = 0
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    // Handle authentication errors globally
    // Only 401 is an authentication error (unauthorized) - requires token refresh
    // 403 is a permission error (forbidden) - user is authenticated but lacks permission
    if (response.status === 401 && retryCount === 0) {
      // Try to refresh token and retry the request once
      const newToken = await handleAuthError(options);
      
      if (newToken) {
        // Retry the request with the new token
        const retryHeaders: HeadersInit = {
          'Content-Type': 'application/json',
          ...options.headers,
          'Authorization': `Bearer ${newToken}`,
        };
        
        const retryResponse = await fetch(`${API_BASE_URL}${endpoint}`, {
          ...options,
          headers: retryHeaders,
        });
        
        if (!retryResponse.ok) {
          // If retry also fails with 401, handle as auth error
          if (retryResponse.status === 401) {
            await handleAuthError();
          }
          
          const error = await retryResponse.json().catch(() => ({ detail: retryResponse.statusText }));
          
          // Handle FastAPI validation errors (detail is an array)
          let errorMessage: string;
          if (Array.isArray(error.detail)) {
            errorMessage = error.detail
              .map((err: any) => {
                const field = err.loc && err.loc.length > 1 ? err.loc[err.loc.length - 1] : 'field';
                return `${field}: ${err.msg || err.message || 'Invalid value'}`;
              })
              .join(', ');
          } else if (typeof error.detail === 'string') {
            errorMessage = error.detail;
          } else if (error.message) {
            errorMessage = error.message;
          } else {
            errorMessage = `HTTP error! status: ${retryResponse.status}`;
          }
          
          const errorWithStatus = new Error(errorMessage);
          (errorWithStatus as any).status = retryResponse.status;
          (errorWithStatus as any).response = { status: retryResponse.status };
          (errorWithStatus as any).originalError = error;
          throw errorWithStatus;
        }
        
        // Handle 204 No Content responses
        if (retryResponse.status === 204) {
          return undefined as T;
        }
        
        // Parse successful retry response
        const text = await retryResponse.text();
        if (!text) {
          return undefined as T;
        }
        
        return JSON.parse(text);
      } else {
        // Refresh failed, user will be logged out
        const error = await response.json().catch(() => ({ detail: response.statusText }));
        
        // Handle FastAPI validation errors (detail is an array)
        let errorMessage: string;
        if (Array.isArray(error.detail)) {
          errorMessage = error.detail
            .map((err: any) => {
              const field = err.loc && err.loc.length > 1 ? err.loc[err.loc.length - 1] : 'field';
              return `${field}: ${err.msg || err.message || 'Invalid value'}`;
            })
            .join(', ');
        } else if (typeof error.detail === 'string') {
          errorMessage = error.detail;
        } else if (error.message) {
          errorMessage = error.message;
        } else {
          errorMessage = `HTTP error! status: ${response.status}`;
        }
        
        const errorWithStatus = new Error(errorMessage);
        (errorWithStatus as any).status = response.status;
        (errorWithStatus as any).response = { status: response.status };
        (errorWithStatus as any).originalError = error;
        throw errorWithStatus;
      }
    }
    
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    
    // Handle FastAPI validation errors (detail is an array)
    let errorMessage: string;
    if (Array.isArray(error.detail)) {
      // Format validation errors: "field: message"
      errorMessage = error.detail
        .map((err: any) => {
          const field = err.loc && err.loc.length > 1 ? err.loc[err.loc.length - 1] : 'field';
          return `${field}: ${err.msg || err.message || 'Invalid value'}`;
        })
        .join(', ');
    } else if (typeof error.detail === 'string') {
      errorMessage = error.detail;
    } else if (error.message) {
      errorMessage = error.message;
    } else {
      errorMessage = `HTTP error! status: ${response.status}`;
    }
    
    const errorWithStatus = new Error(errorMessage);
    (errorWithStatus as any).status = response.status;
    (errorWithStatus as any).response = { status: response.status };
    (errorWithStatus as any).originalError = error;
    throw errorWithStatus;
  }

  // Handle 204 No Content responses (no body)
  if (response.status === 204) {
    return undefined as T;
  }

  // Try to parse JSON, but handle empty responses gracefully
  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text);
}

// Auth API
export const authAPI = {
  register: async (data: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    user_type?: string; // Optional: "benefactor" or "recipient"
  }) => {
    const response = await apiRequest<{
      id: number;
      email: string;
      first_name: string;
      last_name: string;
      is_verified: boolean;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response;
  },

  requestOTP: async (email: string) => {
    return apiRequest<{ message: string; otp_code?: string; dev_mode?: boolean }>('/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  verifyOTP: async (email: string, otp_code: string) => {
    const response = await apiRequest<{
      access_token: string;
      refresh_token: string;
      token_type: string;
      expires_in: number;
    }>('/auth/login-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp_code }),
    });
    setToken(response.access_token);
    localStorage.setItem('refresh_token', response.refresh_token);
    return response;
  },

  login: async (email: string, password: string) => {
    const response = await apiRequest<{
      access_token: string;
      refresh_token: string;
      token_type: string;
      expires_in: number;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(response.access_token);
    localStorage.setItem('refresh_token', response.refresh_token);
    return response;
  },

  logout: () => {
    removeToken();
  },

  getCurrentUser: async () => {
    return apiRequest<{
      id: number;
      email: string;
      first_name: string;
      last_name: string;
      user_type: { id: number; name: string; display_name?: string };
      is_verified: boolean;
      is_active: boolean;
    }>('/auth/me');
  },

  changePassword: async (data: {
    current_password: string;
    new_password: string;
  }) => {
    return apiRequest<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// Plans API
export const plansAPI = {
  getPlans: async (params?: {
    type?: string;
    is_active?: boolean;
    page?: number;
    size?: number;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.type) queryParams.append('type', params.type);
    if (params?.is_active !== undefined) queryParams.append('is_active', String(params.is_active));
    if (params?.page) queryParams.append('page', String(params.page));
    if (params?.size) queryParams.append('size', String(params.size));
    
    const query = queryParams.toString();
    return apiRequest<Array<{
      id: number;
      code: string;
      name: string;
      type: 'subscription' | 'one_time';
      description?: string;
      is_active: boolean;
      sort_order: number;
      prices: Array<{
        id: number;
        label: string;
        billing_period: string;
        ideas_included?: number;
        price_cents: number;
        currency: string;
        trial_days?: number;
        is_active: boolean;
      }>;
      features?: Array<{
        id: number;
        label: string;
        feature_key?: string;
        description?: string;
        sort_order: number;
      }>;
      limits?: {
        ideas_total?: number;
        ideas_per_recipient?: number;
        recipients_limit?: number;
        validity_days?: number;
      };
    }>>(`/plans/public${query ? `?${query}` : ''}`);
  },

  getPlan: async (planId: number) => {
    return apiRequest<{
      id: number;
      code: string;
      name: string;
      type: 'subscription' | 'one_time';
      description?: string;
      is_active: boolean;
      prices: Array<any>;
      limits?: any;
    }>(`/plans/public/${planId}`);
  },
};

// Relationships API - Updated to use admin endpoint (public list endpoint)
export const relationshipsAPI = {
  getRelationships: async () => {
    return apiRequest<Array<{
      id: number;
      name: string;
      display_name: string;
      description?: string;
      is_active: boolean;
      sort_order: number;
    }>>('/admin/relationships');
  },
};

// Users API (for creating recipients) - Updated to use benefactor endpoints
export const usersAPI = {
  createRecipient: async (data: {
    first_name: string;
    last_name: string;
    email?: string;
    relationship_id?: number;
    relationship_custom?: string;
    date_of_birth?: string;
  }) => {
    return apiRequest<{
      id: number;
      email?: string;
      first_name: string;
      last_name: string;
      user_type: { id: number; name: string };
    }>('/benefactor/recipients', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getRecipients: async () => {
    return apiRequest<Array<{
      id: number;
      email?: string;
      first_name: string;
      last_name: string;
      relationship_id?: number;
      relationship_custom?: string;
      relationship_type?: {
        id: number;
        name: string;
        display_name: string;
      };
      user_type: { id: number; name: string };
    }>>('/benefactor/recipients');
  },
  updateRecipient: async (recipientId: number, data: {
    first_name: string;
    last_name: string;
    email?: string | null;
    password?: string;
    date_of_birth?: string | null;
    relationship_id?: number | null;
    relationship_custom?: string | null;
  }) => {
    return apiRequest<{
      id: number;
      email?: string;
      first_name: string;
      last_name: string;
      relationship_id?: number;
      relationship_custom?: string;
      relationship_type?: {
        id: number;
        name: string;
        display_name: string;
      };
      user_type: { id: number; name: string };
    }>(`/benefactor/recipients/${recipientId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  deleteRecipient: async (recipientId: number) => {
    return apiRequest<void>(`/benefactor/recipients/${recipientId}`, {
      method: 'DELETE',
    });
  },

  inviteRecipientToSurvey: async (recipientId: number) => {
    return apiRequest<{
      message: string;
      invitation_id: number;
      token: string;
      survey_link: string;
    }>(`/benefactor/recipients/${recipientId}/invite-survey`, {
      method: 'POST',
    });
  },

  updateProfile: async (data: {
    first_name?: string;
    last_name?: string;
  }) => {
    return apiRequest<{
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
    }>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// Surveys API - Updated to use benefactor endpoints
export const surveysAPI = {
  getAssignedSurveys: async () => {
    return apiRequest<Array<{
      id: number;
      name: string;
      description?: string;
      target_user_type: string;
      status: string;
      is_active: boolean;
    }>>('/benefactor/surveys/assigned');
  },

  getSurveyForTaking: async (surveyId: number) => {
    type SurveyQuestionOption = {
      id: number;
      option_text: string;
      option_value: string;
      order: number;
      option_metadata?: {
        help_text?: string;
      };
    };
    
    type SurveyQuestion = {
      id: number;
      question_text: string;
      question_type: string;
      order: number;
      step_number: number;
      is_required: boolean;
      options?: Array<SurveyQuestionOption>;
    };
    
    type SurveyStep = {
      id: number;
      step_number: number;
      title: string;
      description?: string;
    };
    
    type SurveyForTaking = {
      id: number;
      name: string;
      description?: string;
      steps: Array<SurveyStep>;
      questions: Array<SurveyQuestion>;
    };
    
    return apiRequest<SurveyForTaking>(`/benefactor/surveys/${surveyId}/take`);
  },

  getCompletionStatus: async (filledForId: number) => {
    return apiRequest<{
      benefactor_survey_completed: boolean;
      recipient_survey_completed: boolean;
      benefactor_survey_id: number | null;
      recipient_survey_id: number | null;
    }>(`/benefactor/surveys/completion-status?filled_for_id=${filledForId}`);
  },

  submitResponse: async (surveyId: number, data: {
    question_id: number;
    filled_for_id: number;
    answer_text?: string;
    answer_number?: number;
    answer_boolean?: boolean;
    selected_options?: number[];
  }) => {
    return apiRequest<{
      id: number;
      survey_id: number;
      question_id: number;
      filled_by_id: number;
      filled_for_id: number;
      answer_text?: string;
    }>(`/benefactor/surveys/${surveyId}/responses`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// Occasions API - Updated to use benefactor endpoints
export const occasionRemindersAPI = {
  getReminders: async (occasionId: number) => {
    return apiRequest<{
      occasion_id: number;
      occasion_date: string;
      recipient_name: string;
      occasion_type: string;
      reminders: Array<{
        id: number;
        occasion_id: number;
        reminder_days_before: number;
        is_enabled: boolean;
        created_at: string;
        updated_at: string;
      }>;
    }>(`/benefactor/occasions/${occasionId}/reminders`);
  },

  updateReminders: async (occasionId: number, data: {
    occasion_id: number;
    reminders: Array<{
      reminder_days_before: number;
      is_enabled: boolean;
    }>;
  }) => {
    return apiRequest<{
      occasion_id: number;
      occasion_date: string;
      recipient_name: string;
      occasion_type: string;
      reminders: Array<{
        id: number;
        occasion_id: number;
        reminder_days_before: number;
        is_enabled: boolean;
        created_at: string;
        updated_at: string;
      }>;
    }>(`/benefactor/occasions/${occasionId}/reminders`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  initializeReminders: async (occasionId: number) => {
    return apiRequest<{
      occasion_id: number;
      occasion_date: string;
      recipient_name: string;
      occasion_type: string;
      reminders: Array<{
        id: number;
        occasion_id: number;
        reminder_days_before: number;
        is_enabled: boolean;
        created_at: string;
        updated_at: string;
      }>;
    }>(`/benefactor/occasions/${occasionId}/reminders/initialize`, {
      method: 'POST',
    });
  },
};

export const occasionsAPI = {
  getOccasions: async () => {
    return apiRequest<Array<{
      id: number;
      recipient_id: number;
      recipient?: {
        id: number;
        first_name: string;
        last_name: string;
        email?: string;
      };
      occasion_type_id?: number | null;
      occasion_type: string;
      occasion_date: string;
      budget?: number;
      notes?: string;
      gift_status?: string;
      occasion_type_ref?: {
        id: number;
        name: string;
        has_fixed_date: boolean;
        fixed_month?: number | null;
        fixed_day?: number | null;
        is_recurring: boolean;
      };
      next_occurrence_date?: string | null;
    }>>('/benefactor/occasions');
  },

  getOccasionTypes: async () => {
    return apiRequest<Array<{
      id: number;
      name: string;
      has_fixed_date: boolean;
      fixed_month?: number | null;
      fixed_day?: number | null;
      is_recurring: boolean;
      is_active: boolean;
      description?: string | null;
    }>>('/benefactor/occasions/types');
  },

  createOccasion: async (data: {
    recipient_id: number;
    occasion_type_id?: number | null;
    occasion_type?: string | null;
    occasion_date: string;
    budget?: number;
    notes?: string;
    recur_annually?: boolean;
  }) => {
    return apiRequest<{
      id: number;
      recipient_id: number;
      occasion_type_id?: number | null;
      occasion_type: string;
      occasion_date: string;
      budget?: number;
      notes?: string;
    }>('/benefactor/occasions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateOccasion: async (occasionId: number, data: Partial<{
    occasion_type: string;
    occasion_date: string;
    budget?: number;
    notes?: string;
  }>) => {
    return apiRequest<{
      id: number;
      recipient_id: number;
      occasion_type: string;
      occasion_date: string;
    }>(`/benefactor/occasions/${occasionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteOccasion: async (occasionId: number) => {
    return apiRequest<void>(`/benefactor/occasions/${occasionId}`, {
      method: 'DELETE',
    });
  },
};

// Payments API - Updated to use benefactor endpoints
export const paymentsAPI = {
  createCheckoutSession: async (data: {
    plan_id: number;
    plan_price_id: number;
    type: string; // "subscription" or "one_time"
  }) => {
    return apiRequest<{
      session_id: string;
      url: string;
    }>('/benefactor/payments/checkout-session', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  createPaymentIntent: async (data: {
    plan_id: number;
    plan_price_id: number;
    type: string; // "one_time" only
  }) => {
    return apiRequest<{
      client_secret: string;
      payment_intent_id: string;
    }>('/benefactor/payments/payment-intent', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  createSubscriptionSetup: async (data: {
    plan_id: number;
    plan_price_id: number;
    type: string; // "subscription" only
  }) => {
    return apiRequest<{
      client_secret: string;
      setup_intent_id: string;
      customer_id: string;
    }>('/benefactor/payments/subscription-setup', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  confirmPayment: async (payment_intent_id: string) => {
    return apiRequest<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      status: string;
      amount_cents: number;
      currency: string;
      plan?: {
        id: number;
        name: string;
        description?: string | null;
      };
      plan_price?: {
        id: number;
        label: string;
        ideas_total?: number | null;
        validity_days?: number | null;
      };
    }>('/benefactor/payments/confirm-payment', {
      method: 'POST',
      body: JSON.stringify({ payment_intent_id }),
    });
  },

  confirmSubscriptionFromSetupIntent: async (setup_intent_id: string) => {
    return apiRequest<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      status: string;
      subscription_status?: string | null;
      amount_cents: number;
      currency: string;
      plan?: {
        id: number;
        name: string;
        description?: string | null;
      };
      plan_price?: {
        id: number;
        label: string;
        ideas_total?: number | null;
        validity_days?: number | null;
      };
    }>('/benefactor/payments/confirm-subscription-from-setup-intent', {
      method: 'POST',
      body: JSON.stringify({ setup_intent_id }),
    });
  },

  confirmSubscription: async (setup_intent_id: string, payment_method_id: string) => {
    return apiRequest<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      status: string;
      subscription_status?: string | null;
      amount_cents: number;
      currency: string;
      plan?: {
        id: number;
        name: string;
        description?: string | null;
      };
      plan_price?: {
        id: number;
        label: string;
        ideas_total?: number | null;
        validity_days?: number | null;
      };
    }>('/benefactor/payments/confirm-subscription', {
      method: 'POST',
      body: JSON.stringify({ setup_intent_id, payment_method_id }),
    });
  },

  getStripeConfig: async () => {
    return apiRequest<{
      publishable_key: string;
    }>('/benefactor/payments/stripe-config');
  },

  getPurchases: async () => {
    return apiRequest<Array<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      quantity: number;
      amount_cents: number;
      currency: string;
      status: string;
      subscription_status?: string | null;
      current_period_start?: string | null;
      current_period_end?: string | null;
      cancel_at_period_end: boolean;
      external_subscription_id?: string | null;
      notes?: string | null;
      created_at: string;
      updated_at: string;
    }>>('/benefactor/payments/purchases');
  },

  getPurchaseTransactions: async (purchaseId: number) => {
    return apiRequest<Array<{
      id: number;
      purchase_id: number;
      user_id: number;
      external_payment_id?: string | null;
      kind: string;
      amount_cents: number;
      currency: string;
      status: string;
      gateway?: string | null;
      raw_response?: string | null;
      created_at: string;
      updated_at: string;
    }>>(`/benefactor/payments/purchases/${purchaseId}/transactions`);
  },

  getPurchaseBySession: async (sessionId: string) => {
    return apiRequest<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      quantity: number;
      amount_cents: number;
      currency: string;
      status: string;
      subscription_status?: string | null;
      current_period_start?: string | null;
      current_period_end?: string | null;
      cancel_at_period_end: boolean;
      external_subscription_id?: string | null;
      notes?: string | null;
      created_at: string;
      updated_at: string;
    }>(`/benefactor/payments/purchases/by-session/${sessionId}`);
  },

  getPurchaseById: async (purchaseId: number) => {
    return apiRequest<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      quantity: number;
      amount_cents: number;
      currency: string;
      status: string;
      subscription_status?: string | null;
      current_period_start?: string | null;
      current_period_end?: string | null;
      cancel_at_period_end: boolean;
      external_subscription_id?: string | null;
      notes?: string | null;
      created_at: string;
      updated_at: string;
      plan?: {
        id: number;
        code: string;
        name: string;
        type: string;
      };
      plan_price?: {
        id: number;
        label?: string;
        billing_period: string;
        ideas_total?: number;
        validity_days?: number;
      };
    }>(`/benefactor/payments/purchases/${purchaseId}`);
  },

  getUserPurchases: async () => {
    return apiRequest<Array<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      quantity: number;
      amount_cents: number;
      currency: string;
      status: string;
      subscription_status?: string | null;
      current_period_start?: string | null;
      current_period_end?: string | null;
      cancel_at_period_end: boolean;
      external_subscription_id?: string | null;
      notes?: string | null;
      created_at: string;
      updated_at: string;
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
    }>>('/benefactor/payments/purchases');
  },

  cancelSubscription: async (purchaseId: number) => {
    return apiRequest<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      status: string;
      subscription_status?: string | null;
      cancel_at_period_end: boolean;
      plan?: {
        id: number;
        name: string;
      };
      plan_price?: {
        id: number;
        label?: string;
      };
    }>(`/benefactor/payments/subscriptions/${purchaseId}/cancel`, {
      method: 'POST',
    });
  },

  renewSubscription: async (purchaseId: number) => {
    return apiRequest<{
      id: number;
      user_id: number;
      plan_id: number;
      plan_price_id: number;
      type: string;
      status: string;
      subscription_status?: string | null;
      cancel_at_period_end: boolean;
      plan?: {
        id: number;
        name: string;
      };
      plan_price?: {
        id: number;
        label?: string;
      };
    }>(`/benefactor/payments/subscriptions/${purchaseId}/renew`, {
      method: 'POST',
    });
  },
};

// Gift Ideas API
            export const giftIdeasAPI = {
              generateIdeas: async (occasionId: number, numIdeas: number = 5, budget?: number | null) => {
                return apiRequest<{
                  success: boolean;
                  ideas: Array<{
                    id: number;
                    occasion_id: number;
                    idea_text: string;
                    price_range?: string;
                    reasoning?: string;
                    generated_at: string;
                    is_active: boolean;
                    product_title?: string;
                    product_link?: string;
                    product_price?: string;
                    product_description?: string;
                    product_image_url?: string;
                    product_category?: string;
                    purchase_links?: Array<{ store: string; url: string; note?: string }>;
                    quick_gift_note?: string;
                  }>;
                  generation_id?: number;
                  credits_used: number;
                  credits_remaining: number;
                  message?: string;
                }>('/benefactor/gift-ideas/generate', {
                  method: 'POST',
                  body: JSON.stringify({
                    occasion_id: occasionId,
                    num_ideas: numIdeas,
                    budget: budget !== undefined ? budget : null,
                  }),
                });
              },

  getIdeasForOccasion: async (occasionId: number) => {
    return apiRequest<Array<{
      id: number;
      occasion_id: number;
      idea_text: string;
      price_range?: string;
      reasoning?: string;
      generated_at: string;
      is_active: boolean;
      product_title?: string;
      product_link?: string;
      product_price?: string;
      product_description?: string;
      product_image_url?: string;
      product_category?: string;
      purchase_links?: Array<{ store: string; url: string; note?: string }>;
      quick_gift_note?: string;
    }>>(`/benefactor/gift-ideas/occasion/${occasionId}`);
  },
};

// Quota API
export const quotaAPI = {
  getQuota: async () => {
    return apiRequest<{
      can_generate: boolean;
      quota_source?: string;
      message?: string;
      summary: {
        total_remaining: number;
        free: {
          remaining: number;
          total: number;
        };
        subscription: {
          remaining: number;
          total: number;
          monthly_limit_exhausted: boolean;
          next_reset_date?: string;
        };
        one_time: {
          remaining: number;
          total: number;
          expires_at?: string;
        };
        next_expiring_pool?: {
          valid_until: string;
          credits_remaining: number;
        };
      };
    }>('/benefactor/quota');
  },

  getPerRecipientQuota: async () => {
    return apiRequest<{
      ideas_per_recipient: number | null;
      has_subscription: boolean;
      recipients: Array<{
        recipient_id: number;
        recipient_name: string;
        ideas_used: number;
        ideas_limit: number | null;
        ideas_remaining: number | null;
      }>;
    }>('/benefactor/quota/per-recipient');
  },
};

// Wishlist API
export const wishlistAPI = {
  // For recipients: get their own wishlist
  getMyWishlist: async () => {
    return apiRequest<Array<{
      id: number;
      recipient_id: number;
      title: string;
      description?: string;
      product_link?: string;
      product_image_url?: string;
      priority: number;
      created_at: string;
      updated_at: string;
    }>>('/benefactor/wishlist');
  },

  // For recipients: create wishlist item
  createWishlistItem: async (data: {
    title: string;
    description?: string;
    product_link?: string;
    product_image_url?: string;
    priority?: number;
  }) => {
    return apiRequest<{
      id: number;
      recipient_id: number;
      title: string;
      description?: string;
      product_link?: string;
      product_image_url?: string;
      priority: number;
      created_at: string;
      updated_at: string;
    }>('/benefactor/wishlist', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // For recipients: update wishlist item
  updateWishlistItem: async (itemId: number, data: {
    title?: string;
    description?: string;
    product_link?: string;
    product_image_url?: string;
    priority?: number;
  }) => {
    return apiRequest<{
      id: number;
      recipient_id: number;
      title: string;
      description?: string;
      product_link?: string;
      product_image_url?: string;
      priority: number;
      created_at: string;
      updated_at: string;
    }>(`/benefactor/wishlist/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // For recipients: delete wishlist item
  deleteWishlistItem: async (itemId: number) => {
    return apiRequest<{ message: string }>(`/benefactor/wishlist/${itemId}`, {
      method: 'DELETE',
    });
  },

  // For benefactors: get wishlists of all their recipients
  getRecipientsWishlists: async (recipientId?: number) => {
    const url = recipientId 
      ? `/benefactor/wishlist/recipients?recipient_id=${recipientId}`
      : '/benefactor/wishlist/recipients';
    return apiRequest<Array<{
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
    }>>(url);
  },
};

export { getToken, setToken, removeToken };

