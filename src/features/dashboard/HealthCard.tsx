import { CheckCircle2, AlertTriangle, XCircle, HelpCircle, ShieldCheck, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import type { HealthItem, HealthSummary } from "@/types/system";

function HealthIcon({ status }: { status: HealthItem["status"] }) {
  switch (status) {
    case "ok":
      return <CheckCircle2 className="size-4 text-success" aria-hidden />;
    case "warning":
      return <AlertTriangle className="size-4 text-warning" aria-hidden />;
    case "critical":
      return <XCircle className="size-4 text-danger" aria-hidden />;
    default:
      return <HelpCircle className="size-4 text-muted" aria-hidden />;
  }
}

const statusBadge: Record<HealthItem["status"], BadgeVariant> = {
  ok: "success",
  warning: "warning",
  critical: "danger",
  unknown: "default",
};

export function HealthCard({
  health,
  loading,
  onRefresh,
  refreshing,
}: {
  health: HealthSummary | null;
  loading: boolean;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  return (
    <Card>
      <CardHeader
        title="System Health"
        description="Status of core system components"
        icon={<ShieldCheck className="size-4" aria-hidden />}
        action={
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw className={refreshing ? "size-3.5 animate-spin" : "size-3.5"} />}
            onClick={onRefresh}
          >
            Check
          </Button>
        }
      />
      <CardContent className="space-y-1.5">
        {loading && !health ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </div>
        ) : health ? (
          <>
            {health.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-surface-2/60"
                title={item.detail}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <HealthIcon status={item.status} />
                  <span className="truncate text-sm text-text">{item.message}</span>
                </div>
                <Badge variant={statusBadge[item.status]}>
                  {item.status === "unknown" ? "?" : item.status}
                </Badge>
              </div>
            ))}
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
