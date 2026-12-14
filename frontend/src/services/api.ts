import axios, { AxiosError } from 'axios';
import type { ApiResponse, HealthStatus } from '../types';
import type { BackendMeResponse } from '../types/auth';
import { isSupabaseConfigured, supabase } from './supabase';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

/** Public API client — never attaches Authorization headers. */
export const publicApiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/** Protected API client — attaches the current Supabase Bearer token. */
export const protectedApiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

protectedApiClient.interceptors.request.use(async (config) => {
  if (isSupabaseConfigured && supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.access_token) {
      config.headers.Authorization = `Bearer ${session.access_token}`;
    }
  }
  return config;
});

protectedApiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Gracefully reject on 401 without triggering infinite retry/refresh loops
    if (error.response?.status === 401) {
      return Promise.reject(
        new Error('Your session has expired or is invalid. Please sign in again.')
      );
    }
    return Promise.reject(error);
  }
);

export const healthService = {
  async checkHealth(): Promise<ApiResponse<HealthStatus>> {
    const response = await publicApiClient.get<ApiResponse<HealthStatus>>('/health');
    return response.data;
  },
};

export const accountService = {
  async getMe(): Promise<ApiResponse<BackendMeResponse>> {
    const response =
      await protectedApiClient.get<ApiResponse<BackendMeResponse>>('/me');
    return response.data;
  },
};
