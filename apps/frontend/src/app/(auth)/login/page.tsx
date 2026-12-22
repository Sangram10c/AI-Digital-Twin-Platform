'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { useAuthStore } from '@/store/auth.store';
import { useWorkspaceStore } from '@/store/workspace.store';
import { useAuthReadiness } from '@/hooks/use-auth-readiness';
import { authService } from '@/services/auth.service';
import { workspaceService } from '@/services/workspace.service';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import type { AuthResponse } from '@/types/auth.types';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || searchParams.get('from');

  const { login } = useAuthStore();
  const { setWorkspaces, resolveActiveWorkspace } = useWorkspaceStore();

  const [isLoading, setIsLoading] = React.useState(false);
  const { waiting, waitForApi } = useAuthReadiness();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setServerError(null);

    try {
      if (!(await waitForApi())) {
        setServerError('The server is still starting or unavailable. Please try again shortly.');
        return;
      }
      const response = await authService.login(data);
      // Support both direct AuthResponse and nested { data: AuthResponse }
      const payload: AuthResponse =
        response && typeof response === 'object' && 'data' in response
          ? (response as { data: AuthResponse }).data
          : response;

      if (payload && payload.user && payload.tokens) {
        login(payload.user, payload.tokens);

        // Fetch workspaces to route intelligently
        try {
          const workspaces = await workspaceService.getWorkspaces();
          setWorkspaces(workspaces);
          const active = resolveActiveWorkspace();

          if (redirectTarget && redirectTarget.startsWith('/')) {
            router.push(redirectTarget);
          } else if (active) {
            router.push(`/${active.slug}/dashboard`);
          } else {
            router.push('/workspaces');
          }
        } catch {
          router.push(redirectTarget || '/workspaces');
        }
      } else {
        setServerError('Invalid response format received from server.');
      }
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { status?: number; data?: { message?: string | string[] } };
      };
      if (apiErr.response?.status === 401) {
        setServerError('Email or password is incorrect. Please verify your credentials.');
      } else if (apiErr.response?.status === 429) {
        setServerError('Too many attempts. Please wait a moment and try again.');
      } else {
        const msg =
          apiErr.response?.data?.message ||
          'Unable to sign in. Please check your connection and try again.';
        setServerError(Array.isArray(msg) ? msg.join(', ') : msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border border-slate-800/80 bg-[#0b101f] shadow-2xl rounded-2xl">
      <CardHeader className="space-y-1.5 p-6">
        <CardTitle className="text-xl font-bold text-white">Sign in to your account</CardTitle>
        <CardDescription className="text-xs text-slate-400">
          Enter your email and password to access your project workspace.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-6 pt-0 space-y-4">
        {waiting && (
          <p role="status" className="text-sm text-slate-300">
            Connecting to the server. The first visit can take about a minute.
          </p>
        )}
        {serverError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-300">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-semibold text-slate-300">
              Email Address
            </label>
            <Input
              type="email"
              placeholder="developer@company.com"
              autoComplete="email"
              id="email"
              {...register('email')}
              className="bg-slate-900/60 border-slate-800 focus:border-blue-500 text-white text-xs"
            />
            {errors.email && <p className="text-[11px] text-rose-400">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-xs font-semibold text-slate-300">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] text-blue-400 hover:text-blue-300 transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              id="password"
              {...register('password')}
              className="bg-slate-900/60 border-slate-800 focus:border-blue-500 text-white text-xs"
            />
            {errors.password && (
              <p className="text-[11px] text-rose-400">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" variant="ai" className="w-full" isLoading={isLoading}>
            Sign In
          </Button>
        </form>

        <p className="text-xs text-slate-400">
          Sign in with email, then connect GitHub in workspace settings.
        </p>
      </CardContent>

      <CardFooter className="flex justify-center border-t border-slate-800 p-6 pt-4 text-xs text-slate-400">
        <span>Don&apos;t have an account? </span>
        <Link href="/register" className="ml-1 font-semibold text-blue-400 hover:text-blue-300">
          Sign up
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <Card className="border border-slate-800/80 bg-[#0b101f] shadow-2xl rounded-2xl text-center p-8 space-y-4">
          <LoadingSpinner size="lg" />
          <span className="text-xs text-slate-400 font-mono">Loading sign in...</span>
        </Card>
      }
    >
      <LoginFormContent />
    </React.Suspense>
  );
}
