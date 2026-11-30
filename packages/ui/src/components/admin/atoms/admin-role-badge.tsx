import { Badge } from "#components/ui/badge";

export function AdminRoleBadge({ isAdmin }: { isAdmin: boolean }) {
  return (
    <Badge variant={isAdmin ? "default" : "outline"}>
      {isAdmin ? "Admin" : "Member"}
    </Badge>
  );
}
