"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "./preferences";

/** Per-message reply form on the /admin dashboard; posts to /api/messages/[id]/replies. */
export function AdminReplyForm({ messageId }: { messageId: string }) {
  const t = useTranslation();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    // Read the form element synchronously; event.currentTarget is null after await.
    const formElement = event.currentTarget;
    const body = String(new FormData(formElement).get("body") ?? "");
    setPending(true); setError(""); setSaved(false);
    try {
      const response = await fetch(`/api/messages/${messageId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok === true) {
        setSaved(true);
        formElement.reset();
        router.refresh();
      } else {
        setError(result?.errors?.body === "reply_length" ? t("admin_reply_length") : t("admin_reply_error"));
      }
    } catch {
      setError(t("admin_reply_error"));
    } finally {
      setPending(false);
    }
  };

  return <form className="admin-reply-form" onSubmit={submit}>
    <div className="form-row">
      <textarea id={`reply-${messageId}`} name="body" rows={2} minLength={2} maxLength={2000} required
        aria-label={t("admin_reply_button")} placeholder={t("admin_reply_placeholder")} aria-invalid={!!error} aria-describedby={error ? `reply-${messageId}-error` : undefined} />
    </div>
    {error && <p className="field-error" id={`reply-${messageId}-error`} role="alert">{error}</p>}
    <button type="submit" className="btn btn--plain" disabled={pending}>{pending ? t("admin_reply_sending") : t("admin_reply_button")}</button>
    <div aria-live="polite" aria-atomic="true">{saved && <p className="form-status form-status--success" role="status">{t("admin_reply_saved")}</p>}</div>
  </form>;
}
