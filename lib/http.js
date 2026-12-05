import axios from 'axios';

const http = axios.create({ baseURL: '/api', withCredentials: true });

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

    if (typeof window !== 'undefined' && status === 401 && !isAuthEndpoint) {
      window.location.replace('/login');
    }
    return Promise.reject(error);
  }
);

export const errMsg = (e, fallback = 'Something went wrong') => e?.response?.data?.error || fallback;
export default http;
