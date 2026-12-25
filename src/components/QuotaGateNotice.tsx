import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  Crown,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { ApiError } from "../lib/api-client";
import {
  useCreateCheckoutMutation,
  useCreatePortalMutation,
} from "../queries";
import type { AuthSessionResponse } from "../schemas/api";

interface AllocationBannerProps {
  auth: AuthSessionResponse | undefined;
  resource: "prediction" | "evaluation";
}

export function AllocationBanner({ auth, resource }: AllocationBannerProps) {
  if (!auth) return null;

  if (!auth.authenticated) {
    if (!auth.auth_enforced) return null;
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-300">
          <Lock className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            Sign in for free to run up to{" "}
            <strong className="text-white">
              {auth.free_daily_predictions_limit} forecasts
            </strong>{" "}
            and{" "}
            <strong className="text-white">
              {auth.free_daily_evaluations_limit} season reviews
            </strong>{" "}
            each day.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition"
          >
            Create Free Account
          </Link>
        </div>
      </div>
    );
  }

  const usage = auth.usage;
  if (!usage) return null;

  if (usage.unlimited) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-emerald-200">
          <Crown className="h-4 w-4 text-emerald-400" />
          <span>
            <strong className="text-white">Pro</strong> · Unlimited daily
            forecasts and season reviews
          </span>
        </div>
        <Link
          to="/account"
          className="font-medium text-emerald-300 hover:underline"
        >
          Manage plan →
        </Link>
      </div>
    );
  }

  const used =
    resource === "prediction" ? usage.predictions_used : usage.evaluations_used;
  const limit =
    resource === "prediction"
      ? (usage.predictions_limit ?? auth.free_daily_predictions_limit)
      : (usage.evaluations_limit ?? auth.free_daily_evaluations_limit);
  const remaining = Math.max(0, limit - used);
  const label = resource === "prediction" ? "forecasts" : "season reviews";
  const exhausted = remaining === 0;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
        exhausted || auth.needs_payment_update
          ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
          : "border-slate-800 bg-slate-900/60 text-slate-300"
      }`}
    >
      <div className="flex items-center gap-2">
        {exhausted || auth.needs_payment_update ? (
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
        ) : (
          <Sparkles className="h-4 w-4 text-emerald-400 shrink-0" />
        )}
        <span>
          {auth.needs_payment_update ? (
            <>
              <strong className="text-white">Payment needs attention</strong> —
              free daily limits apply ({used}/{limit} {label} used today) until
              your card is updated.
            </>
          ) : (
            <>
              <strong className="text-white">
                {remaining} {label} left today
              </strong>{" "}
              ({used} of {limit} used on the free plan)
            </>
          )}
        </span>
      </div>
      <Link
        to="/account"
        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/90 px-3 py-1 font-semibold text-white hover:bg-emerald-500 transition"
      >
        <Crown className="h-3.5 w-3.5" />
        {auth.needs_payment_update ? "Update Card" : "Upgrade to Pro"}
      </Link>
    </div>
  );
}

interface QuotaGateNoticeProps {
  error: unknown;
  fallbackMessage: string;
  auth?: AuthSessionResponse;
}

export function QuotaGateNotice({
  error,
  fallbackMessage,
  auth,
}: QuotaGateNoticeProps) {
  const checkoutMutation = useCreateCheckoutMutation();
  const portalMutation = useCreatePortalMutation();

  const handleCheckout = async (plan: "monthly" | "yearly") => {
    const res = await checkoutMutation.mutateAsync(plan);
    window.location.assign(res.url);
  };

  const handleOpenPortal = async () => {
    const res = await portalMutation.mutateAsync();
    window.location.assign(res.url);
  };

  if (error instanceof ApiError && error.status === 401) {
    return (
      <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-white">Sign in to keep going</div>
            <p className="text-slate-300">{error.message}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 font-medium text-slate-100 hover:bg-slate-700 transition"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500 transition"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (error instanceof ApiError && error.status === 402) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100 space-y-3">
        <div className="flex items-start gap-2.5">
          <Crown className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-white">
              You&apos;ve reached today&apos;s free limit
            </div>
            <p className="text-amber-200/90">{error.message}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {auth?.needs_payment_update && auth.can_open_portal ? (
            <button
              type="button"
              disabled={portalMutation.isPending}
              onClick={handleOpenPortal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition cursor-pointer"
            >
              {portalMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Update Payment Method
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={checkoutMutation.isPending}
                onClick={() => handleCheckout("monthly")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition cursor-pointer"
              >
                {checkoutMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Upgrade Monthly ($10/mo)
              </button>
              <button
                type="button"
                disabled={checkoutMutation.isPending}
                onClick={() => handleCheckout("yearly")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50 transition cursor-pointer"
              >
                Upgrade Yearly ($100/yr • 2 months free)
              </button>
            </>
          )}
          <Link
            to="/account"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:bg-slate-800 transition"
          >
            View Plans &amp; Usage
          </Link>
        </div>
        {(checkoutMutation.isError || portalMutation.isError) && (
          <p className="text-rose-300">
            {checkoutMutation.error instanceof Error
              ? checkoutMutation.error.message
              : portalMutation.error instanceof Error
                ? portalMutation.error.message
                : "Could not start billing session."}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 flex items-center gap-2">
      <AlertCircle className="h-4 w-4 shrink-0" />
      <span>{error instanceof Error ? error.message : fallbackMessage}</span>
    </div>
  );
}
