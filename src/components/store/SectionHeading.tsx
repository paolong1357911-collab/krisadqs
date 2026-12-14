import type { ReactNode } from "react";

export function SectionHeading({
  title,
  icon,
  action,
}: {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-3 text-2xl font-semibold sm:text-3xl">
        {icon && (
          <span className="grid size-10 place-items-center rounded-lg bg-primary/15 text-primary [&_svg]:size-5">
            {icon}
          </span>
        )}
        {title}
      </h2>
      {action}
    </div>
  );
}
