import type { ReactNode } from "react";

export interface NoticeProps {
  tone?: "info" | "bad";
  /** `alert` speaks at once: for what stops the shopper. */
  role?: "status" | "alert";
  title?: string | undefined;
  children?: ReactNode;
}

export function Notice({ tone = "info", role = "status", title, children }: NoticeProps) {
  return (
    <div className={`bsc-notice bsc-${tone}`} role={role}>
      {title && <strong>{title}</strong>}
      {children}
    </div>
  );
}
