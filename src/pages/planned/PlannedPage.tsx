import { Construction } from "lucide-react";
import { useParams } from "react-router-dom";
import { findNavItem } from "@/routes/nav";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { useCapabilities } from "@/hooks/useCapabilities";
import { Badge } from "@/components/ui/Badge";

/**
 * Placeholder shown for modules that are scheduled for a later development
 * phase. It never pretends the feature works — it clearly marks the module as
 * not yet implemented.
 */
export function PlannedPage() {
  const params = useParams();
  const wildcard = params["*"] ?? "";
  const path = `/${wildcard}`;
  const item = findNavItem(path);
  const { capabilities } = useCapabilities();

  const capabilityMissing =
    item?.capability && capabilities && !capabilities[item.capability];

  return (
    <div>
      <PageHeader
        title={item?.label ?? "Module"}
        description={item?.description ?? "This module is part of Angkor Ubuntu Admin Center."}
        icon={item ? <item.icon className="size-5" aria-hidden /> : undefined}
        actions={
          item?.capability ? (
            <Badge variant={capabilityMissing ? "warning" : "success"} dot>
              {capabilityMissing
                ? `${item.capability} not detected`
                : `${item.capability} available`}
            </Badge>
          ) : undefined
        }
      />
      <EmptyState
        icon={<Construction className="size-5" aria-hidden />}
        title={capabilityMissing ? "Component not installed" : "Module in development"}
        description={
          capabilityMissing
            ? `The component this module relies on (${item?.capability}) is not installed on this system, so it cannot be used. Install it from the Software section, or continue using the modules that are available.`
            : "This module is scheduled for a later development phase and is not implemented yet. Modules that are not yet available are clearly marked so the application never misleads you about its capabilities."
        }
      />
    </div>
  );
}
