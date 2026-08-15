import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function PageHeader({
  title,
  description,
  actions,
  icon,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {icon ? (
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
            {icon}
          </span>
        ) : null}
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text">{title}</h1>
          {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
        </div>
      </div>
      {actions ? <div className={cn("flex items-center gap-2")}>{actions}</div> : null}
    </div>
  );
}
