"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface EmailConfirmationProps {
  to: string;
  from_address: string;
  subject: string;
  body: string;
  sport_title: string;
  status: "inProgress" | "executing" | "complete";
  respond?: (response: {
    approved: boolean;
    to: string;
    from_address: string;
    subject: string;
    body: string;
  }) => void;
}

export function EmailConfirmation({
  to,
  from_address,
  subject,
  body: initialBody,
  sport_title,
  status,
  respond,
}: EmailConfirmationProps) {
  const [body, setBody] = useState(initialBody);
  const done = status === "complete";

  const handleApprove = () => {
    respond?.({ approved: true, to, from_address, subject, body });
  };

  const handleReject = () => {
    respond?.({ approved: false, to, from_address, subject, body });
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4 max-w-xl">
      <div className="flex items-center gap-2">
        <span className="text-lg">📧</span>
        <span className="font-semibold text-[var(--card-foreground)]">
          Sports Registration Email
        </span>
        <Badge variant="outline" className="ml-auto text-xs">
          {sport_title}
        </Badge>
      </div>

      <div className="space-y-1 text-sm text-[var(--muted-foreground)]">
        <div>
          <span className="font-medium text-[var(--card-foreground)]">To: </span>
          {to}
        </div>
        <div>
          <span className="font-medium text-[var(--card-foreground)]">From: </span>
          {from_address}
        </div>
        <div>
          <span className="font-medium text-[var(--card-foreground)]">Subject: </span>
          {subject}
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide">
          Message (editable)
        </label>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          disabled={done}
          rows={8}
          className="text-sm font-mono resize-none"
        />
      </div>

      {!done && (
        <div className="flex gap-2 pt-1">
          <Button onClick={handleApprove} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
            Send Email ✓
          </Button>
          <Button onClick={handleReject} variant="outline" className="flex-1">
            Cancel
          </Button>
        </div>
      )}

      {done && (
        <p className="text-sm text-[var(--muted-foreground)] text-center pt-1">
          Response submitted.
        </p>
      )}
    </div>
  );
}
