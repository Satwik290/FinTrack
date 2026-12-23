'use client';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export function useAuth() {
  const router = useRouter();
  const setUser = useAppStore((s) => s.setUser);

  function loggedIn({ token }: { token: string }) {
    localStorage.setItem('fintrack_token', token);
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setUser({ id: payload.sub, email: payload.email || '' });
    } catch {
      setUser({ id: 'user', email: '' });
    }
    toast.success('Welcome back! 👋');
    router.push('/dashboard');
  }

  const loginMutation = useMutation({
    mutationFn: async (body: { email: string; password: string; code?: string }) => {
      const res = await api.post('/auth/login', body);
      return res.data.data as { token?: string; otpRequired?: boolean };
    },
    onSuccess: (data) => {
      // Two-factor is on: the form now asks for the code and submits again.
      if (data.token) loggedIn({ token: data.token });
    },
    onError: (err: { response?: { status?: number; data?: { message?: string } } }) => {
      const { status, data } = err.response ?? {};
      toast.error(status === 400 || status === 429 ? data?.message ?? 'Could not log in' : 'Invalid email or password');
    },
  });

  const googleMutation = useMutation({
    mutationFn: async (credential: string) => {
      const res = await api.post('/auth/google', { credential });
      return res.data.data as { token: string };
    },
    onSuccess: loggedIn,
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err.response?.data?.message ?? 'Google sign-in failed');
    },
  });

  const signupMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const res = await api.post('/auth/signup', { email, password });
      return res.data.data as { id: string; email: string };
    },
    onSuccess: (data) => {
      toast.success('Account created! Please log in.');
      setUser({ id: data.id, email: data.email });
    },
    onError: () => {
      toast.error('Could not create account. Email may already be in use.');
    },
  });

  const logout = () => {
    localStorage.removeItem('fintrack_token');
    setUser(null);
    router.push('/auth');
  };

  return { loginMutation, signupMutation, googleMutation, logout };
}