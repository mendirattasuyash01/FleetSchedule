import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, isError, isFetching } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    staleTime: 0, // Always check fresh authentication status
    refetchOnWindowFocus: true,
  });

  // If there's an error (401), user is not authenticated
  // Consider loading complete if we have an error (failed auth check)
  const isAuthenticated = !isError && !!user;
  const actuallyLoading = isLoading && !isError;

  return {
    user,
    isLoading: actuallyLoading,
    isAuthenticated,
    isOwner: user?.role === "owner",
  };
}
