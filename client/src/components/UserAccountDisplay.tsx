import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { User } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

export function UserAccountDisplay() {
  const { user, isOwner } = useAuth();
  const isMobile = useIsMobile();

  if (!user) return null;

  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U";
  const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || "User";

  return (
    <div className="flex items-center gap-2" data-testid="user-account-display">
      <Avatar className="h-7 w-7 sm:h-8 sm:w-8">
        <AvatarFallback className="text-xs sm:text-sm">
          {initials || <User className="h-3 w-3 sm:h-4 sm:w-4" />}
        </AvatarFallback>
      </Avatar>
      
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-1.5">
          <span 
            className="text-xs sm:text-sm font-medium truncate" 
            data-testid="text-user-name"
          >
            {isMobile && fullName.length > 15 ? `${fullName.substring(0, 15)}...` : fullName}
          </span>
          {isOwner && (
            <Badge 
              variant="default" 
              className="text-[10px] sm:text-xs px-1 py-0 h-4 sm:h-5"
              data-testid="badge-owner"
            >
              Owner
            </Badge>
          )}
        </div>
        {!isMobile && (
          <span 
            className="text-[10px] sm:text-xs text-muted-foreground truncate max-w-[180px]"
            data-testid="text-user-email"
          >
            {user.email}
          </span>
        )}
      </div>
    </div>
  );
}
