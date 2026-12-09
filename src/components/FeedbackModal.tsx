import { useState } from "react";
import { CheckCircle2, Loader2, MessageSquarePlus, Send, X } from "lucide-react";
import {
  type FeedbackCategory,
  useSubmitFeedbackMutation,
} from "../queries";

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  defaultCategory?: FeedbackCategory;
}

const CATEGORIES: { id: FeedbackCategory; label: string; placeholder: string }[] = [
  {
    id: "league_request",
    label: "Request a League",
    placeholder: "e.g. Eredivisie, Liga Portugal, Champions League, MLS...",
  },
  {
    id: "feature_request",
    label: "Model / Feature Idea",
    placeholder: "e.g. Team form weighting, injury indicators, custom score alerts...",
  },
  {
    id: "beta_waitlist",
    label: "Join Beta Updates",
    placeholder: "Tell us what leagues or analytics you'd love to see next...",
  },
  {
    id: "bug_report",
    label: "Report Issue",
    placeholder: "Describe what went wrong or what looked unexpected...",
  },
];

export function FeedbackModal({
  open,
  onClose,
  defaultCategory = "league_request",
}: FeedbackModalProps) {
  const [category, setCategory] = useState<FeedbackCategory>(defaultCategory);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const submitFeedback = useSubmitFeedbackMutation();

  if (!open) return null;

  const activeCategory =
    CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  const handleClose = () => {
    setLocalError(null);
    if (submitFeedback.isSuccess) {
      setMessage("");
      setEmail("");
      submitFeedback.reset();
    }
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const trimmed = message.trim();
    if (trimmed.length < 3) {
      setLocalError("Please enter a short note (at least 3 characters).");
      return;
    }
    await submitFeedback.mutateAsync({
      category,
      message: trimmed,
      email: email.trim() || undefined,
      page_path: window.location.pathname,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
              <MessageSquarePlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">
                Request a League or Feature
              </h3>
              <p className="text-xs text-slate-400">
                Help shape the free Beta roadmap — or leave your email for early
                access to new models.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close feedback modal"
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitFeedback.isSuccess ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center space-y-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
            <div className="text-sm font-semibold text-emerald-200">
              {submitFeedback.data.message}
            </div>
            <p className="text-xs text-slate-400">
              Thanks for trying the Football Engine beta. We read every request.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium text-left transition cursor-pointer ${
                    category === item.id
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                What would you like to see?
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={activeCategory.placeholder}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email{" "}
                <span className="text-slate-500 font-normal">
                  (optional — for beta updates &amp; early feature access)
                </span>
              </label>
              <input
                type="email"
                maxLength={255}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {(localError || submitFeedback.isError) && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {localError ||
                  (submitFeedback.error instanceof Error
                    ? submitFeedback.error.message
                    : "Unable to submit right now. Please try again.")}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitFeedback.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition cursor-pointer"
              >
                {submitFeedback.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Send Request
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
