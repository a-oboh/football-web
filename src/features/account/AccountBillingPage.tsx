import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CreditCard,
  Crown,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  User as UserIcon,
} from "lucide-react";
import {
  authMeQueryOptions,
  billingPlansQueryOptions,
  useCreateCheckoutMutation,
  useCreatePortalMutation,
  useLogoutMutation,
} from "../../queries";

export function AccountBillingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: auth, isLoading: loadingAuth, isFetching } = useQuery(
    authMeQueryOptions()
  );
  const { data: plansData } = useQuery(billingPlansQueryOptions());
  const logoutMutation = useLogoutMutation();
  const checkoutMutation = useCreateCheckoutMutation();
  const portalMutation = useCreatePortalMutation();

  const [billingError, setBillingError] = useState<string | null>(null);
  const [activePlanKey, setActivePlanKey] = useState<"monthly" | "yearly" | null>(
    null
  );

  // If the user returned from Bachs checkout with ?billing=success (or ?checkout=success),
  // poll database-backed /api/v1/auth/me briefly until the webhook updates access.
  const searchParams =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : null;
  const billingReturnStatus =
    searchParams?.get("billing") ?? searchParams?.get("checkout");
  const isReturningFromCheckout = billingReturnStatus === "success";
  const wasCheckoutCanceled = billingReturnStatus === "canceled";

  useEffect(() => {
    if (!isReturningFromCheckout || auth?.user?.has_pro_access) return;
    const interval = window.setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    }, 3000);
    const stopTimer = window.setTimeout(() => {
      window.clearInterval(interval);
    }, 30000);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(stopTimer);
    };
  }, [isReturningFromCheckout, auth?.user?.has_pro_access, queryClient]);

  const handleCheckout = async (planKey: "monthly" | "yearly") => {
    setBillingError(null);
    setActivePlanKey(planKey);
    try {
      const result = await checkoutMutation.mutateAsync(planKey);
      window.location.assign(result.url);
    } catch (err) {
      setBillingError(
        err instanceof Error ? err.message : "Could not start checkout."
      );
      setActivePlanKey(null);
    }
  };

  const handleOpenPortal = async () => {
    setBillingError(null);
    try {
      const result = await portalMutation.mutateAsync();
      window.location.assign(result.url);
    } catch (err) {
      setBillingError(
        err instanceof Error ? err.message : "Could not open billing portal."
      );
    }
  };

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    navigate({ to: "/" });
  };

  if (loadingAuth) {
    return (
      <div className="py-16 text-center text-sm text-slate-400">
        Loading account and billing status...
      </div>
    );
  }

  if (!auth?.authenticated || !auth.user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center space-y-4">
        <UserIcon className="mx-auto h-8 w-8 text-emerald-400" />
        <h1 className="text-xl font-bold text-white">Sign in to manage your account</h1>
        <p className="text-xs text-slate-400">
          Track your daily prediction and backtest allocation, upgrade to Football
          Engine Pro, or manage an existing subscription.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/login"
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition"
          >
            Create Free Account
          </Link>
        </div>
      </div>
    );
  }

  const { user, subscription, usage } = auth;
  const predLimit = usage?.predictions_limit ?? auth.free_daily_predictions_limit;
  const evalLimit = usage?.evaluations_limit ?? auth.free_daily_evaluations_limit;
  const predPct = usage?.unlimited
    ? 0
    : Math.min(100, Math.round(((usage?.predictions_used ?? 0) / predLimit) * 100));
  const evalPct = usage?.unlimited
    ? 0
    : Math.min(100, Math.round(((usage?.evaluations_used ?? 0) / evalLimit) * 100));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{user.name}</h1>
          <p className="text-xs text-slate-400">
            <span className="font-mono text-emerald-400">@{user.username}</span>{" "}
            · {user.email}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => queryClient.invalidateQueries({ queryKey: ["auth-me"] })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Refresh Status
          </button>
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Checkout return confirmation notice — waits for verified webhook */}
      {isReturningFromCheckout && !user.has_pro_access && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400 shrink-0" />
          <span>
            <strong>Confirming your upgrade...</strong> Your Pro plan unlocks
            automatically as soon as payment clears — usually a few seconds.
          </span>
        </div>
      )}

      {wasCheckoutCanceled && !user.has_pro_access && (
        <div className="rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-xs text-slate-300">
          Checkout was canceled — no charge was made. You can upgrade anytime below.
        </div>
      )}

      {/* Past-due / failed payment warning */}
      {auth.needs_payment_update && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-white">
                Your renewal payment didn&apos;t go through
              </div>
              <p className="text-amber-200/90">
                Free daily limits apply until your card is updated. Once payment
                succeeds, Pro access comes right back.
              </p>
            </div>
          </div>
          {auth.can_open_portal && (
            <button
              type="button"
              disabled={portalMutation.isPending}
              onClick={handleOpenPortal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition cursor-pointer"
            >
              {portalMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CreditCard className="h-3.5 w-3.5" />
              )}
              Update Payment Method
            </button>
          )}
        </div>
      )}

      {/* Current Plan + Daily Allocation Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Current Subscription Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Current Plan</h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                user.has_pro_access
                  ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border border-slate-700 bg-slate-800 text-slate-300"
              }`}
            >
              {user.has_pro_access && <Crown className="h-3 w-3" />}
              {user.has_pro_access ? "Pro" : "Free"}
            </span>
          </div>

          {subscription ? (
            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Status</span>
                <span className="font-mono uppercase text-white">
                  {subscription.status}
                </span>
              </div>
              {subscription.amount && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Price</span>
                  <span className="font-mono text-white">
                    {subscription.currency} {subscription.amount} /{" "}
                    {subscription.billing_interval ?? "period"}
                  </span>
                </div>
              )}
              {subscription.current_period_end && (
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {subscription.cancel_at_period_end
                      ? "Access ends"
                      : "Next renewal"}
                  </span>
                  <span className="font-mono text-slate-200">
                    {new Date(subscription.current_period_end).toLocaleDateString()}
                  </span>
                </div>
              )}
              {subscription.cancel_at_period_end && (
                <p className="rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-[11px] text-slate-300">
                  Scheduled to cancel at period end. Pro access remains active
                  until the end of your current billing cycle.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              You are on the Free tier ({auth.free_daily_predictions_limit} daily
              predictions, {auth.free_daily_evaluations_limit} daily backtests).
              Upgrade to Pro for unlimited daily usage.
            </p>
          )}

          {auth.can_open_portal && (
            <button
              type="button"
              disabled={portalMutation.isPending}
              onClick={handleOpenPortal}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50 transition cursor-pointer"
            >
              {portalMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ExternalLink className="h-3.5 w-3.5" />
              )}
              Manage Billing in Portal
            </button>
          )}
        </div>

        {/* Daily Usage Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Today&apos;s Usage
            </h2>
            <span className="text-[11px] text-slate-400">
              {usage?.unlimited ? "Unlimited" : "Resets daily at 00:00 UTC"}
            </span>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Match Forecasts</span>
                <span className="font-mono text-slate-200">
                  {usage?.unlimited
                    ? `${usage.predictions_used} today (Unlimited)`
                    : `${usage?.predictions_used ?? 0} / ${predLimit}`}
                </span>
              </div>
              {!usage?.unlimited && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all ${
                      predPct >= 100 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${predPct}%` }}
                  />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Season Reviews</span>
                <span className="font-mono text-slate-200">
                  {usage?.unlimited
                    ? `${usage.evaluations_used} today (Unlimited)`
                    : `${usage?.evaluations_used ?? 0} / ${evalLimit}`}
                </span>
              </div>
              {!usage?.unlimited && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all ${
                      evalPct >= 100 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${evalPct}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Upgrade Plans */}
      {!user.has_pro_access && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-white">
              Go Pro
            </h2>
            <p className="text-xs text-slate-400">
              Unlimited forecasts and season reviews. Switch plans or cancel
              anytime.
            </p>
          </div>

          {billingError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              {billingError}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {(plansData?.plans ?? []).map((plan) => {
              const isYearly = plan.plan_key === "yearly";
              const loadingThis =
                checkoutMutation.isPending && activePlanKey === plan.plan_key;
              return (
                <div
                  key={plan.plan_key}
                  className={`rounded-2xl border p-6 flex flex-col justify-between space-y-5 ${
                    isYearly
                      ? "border-emerald-500/40 bg-emerald-950/20"
                      : "border-slate-800 bg-slate-900/60"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">
                        {plan.name}
                      </h3>
                      {plan.savings_badge && (
                        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                          {plan.savings_badge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold font-mono text-white">
                        ${plan.amount}
                      </span>
                      <span className="text-xs text-slate-400">
                        {plan.currency} / {plan.interval}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{plan.description}</p>
                    <ul className="space-y-1.5 pt-2 text-xs text-slate-300">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Unlimited daily match predictions
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Unlimited walk-forward backtest evaluations
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Self-serve cancellation &amp; invoices in Customer Portal
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={checkoutMutation.isPending || !plansData?.billing_configured}
                    onClick={() => handleCheckout(plan.plan_key)}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                      isYearly
                        ? "bg-emerald-600 text-white hover:bg-emerald-500"
                        : "border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                    }`}
                  >
                    {loadingThis && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Subscribe {isYearly ? "Yearly" : "Monthly"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
