/* Zeyluna AI contributors, 2026.
   Approval / tool-call card pattern adapted in Zeyluna's own design,
   inspired by the free MIT components of affectUI
   (github.com/flohoeller/affectui, MIT License, Copyright (c) 2026
   Florian Höller). No Pro component is used. Additive only: the real
   approval flow and its callbacks stay exactly as they were. */
import { motion } from "motion/react";
import type { ReactNode } from "react";

export type ApprovalCardProps = {
  title: string;
  detail?: string;
  status: "pending" | "approved" | "denied" | "running" | "done";
  onApprove?: () => void;
  onDeny?: () => void;
  disabled?: boolean;
  approveLabel?: string;
  denyLabel?: string;
  error?: string;
  children?: ReactNode;
};

const STATUS_LABEL: Record<ApprovalCardProps["status"], string> = {
  pending: "Waiting for your approval",
  approved: "Approved",
  denied: "Denied",
  running: "Working…",
  done: "Done",
};

export function ApprovalCard({
  title,
  detail,
  status,
  onApprove,
  onDeny,
  disabled,
  approveLabel = "Approve",
  denyLabel = "Deny",
  error,
  children,
}: ApprovalCardProps) {
  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      aria-label={title}
      style={{
        borderRadius: 16,
        border: "1px solid rgba(255,255,255,0.14)",
        background: "rgba(255,255,255,0.06)",
        backdropFilter: "blur(14px)",
        padding: "14px 16px",
        color: "inherit",
        maxWidth: 520,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "baseline",
        }}
      >
        <strong style={{ fontSize: 15 }}>{title}</strong>
        <span style={{ fontSize: 12, opacity: 0.75 }}>{STATUS_LABEL[status]}</span>
      </div>
      {detail ? <p style={{ margin: "8px 0 0", fontSize: 13, opacity: 0.85 }}>{detail}</p> : null}
      {children}
      {error ? <p style={{ margin: "8px 0 0", fontSize: 13, color: "#f87171" }}>{error}</p> : null}
      {status === "pending" ? (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={disabled}
            onClick={onApprove}
            style={{
              borderRadius: 999,
              padding: "7px 16px",
              border: 0,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            {approveLabel}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={disabled}
            onClick={onDeny}
            style={{
              borderRadius: 999,
              padding: "7px 16px",
              cursor: "pointer",
              background: "transparent",
              color: "inherit",
              border: "1px solid rgba(255,255,255,0.25)",
            }}
          >
            {denyLabel}
          </motion.button>
        </div>
      ) : null}
    </motion.section>
  );
}
