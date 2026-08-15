import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  Network,
  Server,
  Users,
  Flame,
  TerminalSquare,
  Power,
  RotateCcw,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/stores/toast";
import { openTerminal } from "@/services/system";
import { CommandError } from "@/services/tauri";
import { useCapabilities } from "@/hooks/useCapabilities";

interface QuickAction {
  id: string;
  label: string;
  icon: typeof Archive;
  path?: string;
  action?: () => void;
  disabledReason?: string;
}

export function QuickActions({
  onCheckUpdates,
  checkingUpdates,
}: {
  onCheckUpdates: () => void;
  checkingUpdates: boolean;
}) {
  const navigate = useNavigate();
  const { capabilities } = useCapabilities();
  const [powerAction, setPowerAction] = useState<"restart" | "shutdown" | null>(null);

  const launchTerminal = async () => {
    try {
      await openTerminal();
      toast.success("Terminal launched");
    } catch (err) {
      toast.fromCommandError(err as CommandError, "Could not launch terminal");
    }
  };

  const actions: QuickAction[] = [
    {
      id: "updates",
      label: "Check Updates",
      icon: Archive,
      action: onCheckUpdates,
    },
    { id: "network", label: "Open Network", icon: Network, path: "/network/interfaces" },
    { id: "services", label: "Services", icon: Server, path: "/services" },
    { id: "users", label: "Users", icon: Users, path: "/users" },
    { id: "firewall", label: "Firewall", icon: Flame, path: "/firewall" },
    { id: "terminal", label: "Terminal", icon: TerminalSquare, action: launchTerminal },
  ];

  return (
    <Card>
      <CardHeader title="Quick Actions" description="Common administration tasks" />
      <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {actions.map((action) => {
          const Icon = action.icon;
          const pending =
            action.id === "updates"
              ? checkingUpdates
              : false;
          return (
            <Button
              key={action.id}
              variant="secondary"
              className="justify-start px-3"
              loading={pending}
              onClick={() => {
                if (action.path) navigate(action.path);
                else if (action.action) action.action();
              }}
            >
              <Icon className="size-4 text-primary" aria-hidden />
              {action.label}
            </Button>
          );
        })}
        <Button
          variant="secondary"
          className="justify-start px-3 text-warning"
          onClick={() => setPowerAction("shutdown")}
        >
          <Power className="size-4" aria-hidden />
          Shutdown
        </Button>
        <Button
          variant="secondary"
          className="justify-start px-3 text-warning"
          onClick={() => setPowerAction("restart")}
        >
          <RotateCcw className="size-4" aria-hidden />
          Restart
        </Button>
      </CardContent>

      <Modal
        open={powerAction !== null}
        onClose={() => setPowerAction(null)}
        title={powerAction === "shutdown" ? "Shut Down Computer" : "Restart Computer"}
        description="Confirm this destructive action"
        destructive
        footer={
          <>
            <Button variant="ghost" onClick={() => setPowerAction(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                toast.info(
                  `${powerAction === "shutdown" ? "Shutdown" : "Restart"} scheduled`,
                  "Power actions become available with the Power module in a later development phase. Nothing will happen to this computer.",
                );
                setPowerAction(null);
              }}
            >
              {powerAction === "shutdown" ? "Shut Down" : "Restart"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-text-secondary">
          {powerAction === "shutdown"
            ? "You are about to shut down this computer. All running programs will be closed."
            : "You are about to restart this computer. All running programs will be closed."}{" "}
          This action will not be performed: power management is scheduled for a later development
          phase. It is shown here so the confirmation flow can be reviewed safely.
        </p>
        <p className="mt-3 text-xs text-muted">
          UFW: {capabilities?.ufw ? "available" : "not installed"} · systemd:{" "}
          {capabilities?.systemd ? "available" : "not available"}
        </p>
      </Modal>
    </Card>
  );
}
