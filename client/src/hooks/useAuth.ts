import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
    refetchInterval: false, // Never auto-refetch
    refetchOnMount: false, // Don't refetch on mount
    refetchOnWindowFocus: false, // Don't refetch on window focus
    refetchOnReconnect: false, // Don't refetch on reconnect
    staleTime: Infinity, // Data never becomes stale
    // Suppress errors for 401 - it's expected for unauthenticated users
    throwOnError: false,
    // Prevent query from running on every render
    enabled: true,
    // Use cached data if available to prevent unnecessary requests
    placeholderData: (previousData) => previousData,
  });

  // Memoize the return value to prevent unnecessary re-renders
  return {
    user: user ?? null,
    isLoading,
    isAuthenticated: !!user,
  };
}
