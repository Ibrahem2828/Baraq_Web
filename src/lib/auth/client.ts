"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, postJson } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/query/keys";
import type { User } from "@/types/domain";

/** Whether there is a session: a cookie check through /api/auth/session. */
export function useSession() {
  return useQuery({
    queryKey: queryKeys.auth.session(),
    queryFn: () =>
      fetch("/api/auth/session")
        .then((response) => response.json())
        .then((json) => json.data.authenticated as boolean),
    staleTime: 60_000,
  });
}

/** The authenticated user's profile — only fetched once a session cookie is present. */
export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: () => apiClient.get<User>(endpoints.users.me),
    enabled,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      postJson<{ user: User }>("/api/auth/login", input),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me(), data.user);
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.session() });
    },
  });
}

/** Verifies a registration email-OTP code. On success the backend logs the user in directly, same as `useLogin`. */
export function useVerifyEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; code: string }) =>
      postJson<{ user: User }>("/api/auth/verify-email", input),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me(), data.user);
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.session() });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => postJson("/api/auth/logout", {}),
    onSuccess: () => {
      queryClient.clear();
    },
  });
}
