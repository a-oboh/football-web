import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  AtSign,
  Check,
  Circle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  UserPlus,
  X,
} from "lucide-react";
import {
  authMeQueryOptions,
  useLoginMutation,
  useRegisterMutation,
  usernameAvailabilityQueryOptions,
} from "../../queries";

interface AuthPageProps {
  mode: "login" | "register";
}

interface ValidationRule {
  id: string;
  label: string;
  met: boolean;
}

const USERNAME_CHARS_REGEX = /^[a-z0-9_-]+$/;
const USERNAME_FULL_REGEX = /^[a-z0-9](?:[a-z0-9_-]{1,28}[a-z0-9])$/;

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const { data: auth } = useQuery(authMeQueryOptions());
  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [debouncedUsername, setDebouncedUsername] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isRegister = mode === "register";
  const isSubmitting = loginMutation.isPending || registerMutation.isPending;
  const googleEnabled = auth?.google_auth_enabled ?? false;

  useEffect(() => {
    setLocalError(null);
    setConfirmPassword("");
    setPasswordTouched(false);
    setUsernameTouched(false);
  }, [mode]);

  const normalizedUsername = username.trim().toLowerCase();
  const usernameRules: ValidationRule[] = [
    {
      id: "length",
      label: "3–30 characters",
      met: normalizedUsername.length >= 3 && normalizedUsername.length <= 30,
    },
    {
      id: "chars",
      label: "Letters, numbers, underscores (_) or hyphens (-) only",
      met:
        normalizedUsername.length > 0 &&
        USERNAME_CHARS_REGEX.test(normalizedUsername),
    },
    {
      id: "edges",
      label: "Starts and ends with a letter or number",
      met:
        normalizedUsername.length >= 2 &&
        /^[a-z0-9]/.test(normalizedUsername) &&
        /[a-z0-9]$/.test(normalizedUsername),
    },
  ];
  const usernameRegexValid = USERNAME_FULL_REGEX.test(normalizedUsername);

  useEffect(() => {
    if (!isRegister || !usernameRegexValid) {
      setDebouncedUsername("");
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedUsername(normalizedUsername);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [isRegister, normalizedUsername, usernameRegexValid]);

  const {
    data: usernameCheck,
    isFetching: checkingUsername,
  } = useQuery(
    usernameAvailabilityQueryOptions(
      debouncedUsername,
      isRegister && usernameRegexValid && debouncedUsername === normalizedUsername
    )
  );

  const isUsernameSettled =
    usernameRegexValid &&
    debouncedUsername === normalizedUsername &&
    !checkingUsername &&
    usernameCheck?.username === normalizedUsername;
  const usernameAvailable = isUsernameSettled && Boolean(usernameCheck?.available);
  const usernameTaken = isUsernameSettled && usernameCheck?.available === false;

  const passwordRules: ValidationRule[] = [
    {
      id: "length",
      label: "At least 8 characters",
      met: password.length >= 8,
    },
    {
      id: "upper",
      label: "One uppercase letter (A–Z)",
      met: /[A-Z]/.test(password),
    },
    {
      id: "lower",
      label: "One lowercase letter (a–z)",
      met: /[a-z]/.test(password),
    },
    {
      id: "number",
      label: "One number (0–9)",
      met: /\d/.test(password),
    },
  ];

  const metCount = passwordRules.filter((r) => r.met).length;
  const allPasswordRulesMet = metCount === passwordRules.length;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const showMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const strengthLabel =
    password.length === 0
      ? null
      : metCount <= 1
        ? "Weak"
        : metCount <= 3
          ? "Getting there"
          : /[^A-Za-z0-9]/.test(password) && password.length >= 12
            ? "Strong"
            : "Good";

  const activeError =
    localError ||
    (isRegister
      ? registerMutation.error instanceof Error
        ? registerMutation.error.message
        : null
      : loginMutation.error instanceof Error
        ? loginMutation.error.message
        : null);

  if (auth?.authenticated && auth.user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center space-y-4">
        <div className="text-lg font-bold text-white">
          Signed in as {auth.user.name}
        </div>
        <p className="text-xs text-slate-400">{auth.user.email}</p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/predict"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition"
          >
            Match Predictor
          </Link>
          <Link
            to="/account"
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
          >
            Account &amp; Billing
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (isRegister && name.trim().length < 2) {
      setLocalError("Please enter your name (at least 2 characters).");
      return;
    }
    if (isRegister) {
      setUsernameTouched(true);
      if (!usernameRegexValid) {
        setLocalError("Please choose a valid username matching the rules above.");
        return;
      }
      if (checkingUsername || debouncedUsername !== normalizedUsername) {
        setLocalError("Checking username availability — try again in a second.");
        return;
      }
      if (usernameTaken) {
        setLocalError("That username is already taken. Please pick another one.");
        return;
      }
    }
    if (!email.trim() || !email.includes("@")) {
      setLocalError("Please enter a valid email address.");
      return;
    }
    if (isRegister) {
      setPasswordTouched(true);
      if (!allPasswordRulesMet) {
        setLocalError("Please meet all password requirements above.");
        return;
      }
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match.");
        return;
      }
    }

    try {
      if (isRegister) {
        await registerMutation.mutateAsync({
          username: normalizedUsername,
          name: name.trim(),
          email: email.trim(),
          password,
        });
      } else {
        await loginMutation.mutateAsync({
          email: email.trim(),
          password,
        });
      }
      navigate({ to: "/predict" });
    } catch {
      // Handled via mutation.error
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="space-y-1.5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
            {isRegister ? (
              <UserPlus className="h-5 w-5" />
            ) : (
              <Lock className="h-5 w-5" />
            )}
          </div>
          <h1 className="text-xl font-bold text-white">
            {isRegister ? "Create your account" : "Welcome back"}
          </h1>
          <p className="text-xs text-slate-400">
            {isRegister
              ? `Free accounts include ${auth?.free_daily_predictions_limit ?? 10} forecasts and ${auth?.free_daily_evaluations_limit ?? 2} season reviews a day.`
              : "Sign in to pick up where you left off with your forecasts and plan."}
          </p>
        </div>

        {/* Google OAuth button — disabled until GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET are set */}
        <div className="space-y-2">
          {googleEnabled ? (
            <a
              href="/api/v1/auth/google/start"
              className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs font-semibold text-slate-100 hover:bg-slate-800 transition"
            >
              <span>Continue with Google</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              title="Google sign-in is disabled until Google OAuth credentials are configured"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-xs font-medium text-slate-500 cursor-not-allowed"
            >
              <span>Continue with Google</span>
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-400">
                Coming Soon
              </span>
            </button>
          )}
        </div>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
            <span className="bg-slate-900 px-3 text-slate-500">
              or with email
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      maxLength={30}
                      value={username}
                      onFocus={() => setUsernameTouched(true)}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        setUsernameTouched(true);
                      }}
                      placeholder="alex_morgan"
                      className={`w-full rounded-lg border bg-slate-950 pl-9 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none ${
                        usernameTaken ||
                        (usernameTouched &&
                          normalizedUsername.length > 0 &&
                          !usernameRegexValid)
                          ? "border-rose-500/60 focus:border-rose-400"
                          : usernameAvailable
                            ? "border-emerald-500/60 focus:border-emerald-400"
                            : "border-slate-700 focus:border-emerald-500"
                      }`}
                    />
                    <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                      {usernameRegexValid &&
                        (checkingUsername ||
                          debouncedUsername !== normalizedUsername) && (
                          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                        )}
                      {usernameAvailable && (
                        <Check className="h-4 w-4 text-emerald-400" />
                      )}
                      {usernameTaken && (
                        <X className="h-4 w-4 text-rose-400" />
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3 space-y-1.5">
                  <ul className="space-y-1.5 text-xs">
                    {usernameRules.map((rule) => {
                      const failed =
                        usernameTouched &&
                        normalizedUsername.length > 0 &&
                        !rule.met;
                      return (
                        <li
                          key={rule.id}
                          className={`flex items-center gap-2 transition-colors ${
                            rule.met
                              ? "text-emerald-300"
                              : failed
                                ? "text-rose-300"
                                : "text-slate-500"
                          }`}
                        >
                          {rule.met ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          ) : failed ? (
                            <X className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                          ) : (
                            <Circle className="h-3 w-3 text-slate-600 shrink-0" />
                          )}
                          <span>{rule.label}</span>
                        </li>
                      );
                    })}

                    <li
                      className={`flex items-center gap-2 transition-colors ${
                        usernameAvailable
                          ? "text-emerald-300"
                          : usernameTaken
                            ? "text-rose-300"
                            : "text-slate-500"
                      }`}
                    >
                      {usernameRegexValid &&
                      (checkingUsername ||
                        debouncedUsername !== normalizedUsername) ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400 shrink-0" />
                          <span className="text-slate-400">
                            Checking availability...
                          </span>
                        </>
                      ) : usernameAvailable ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          <span>Username is available</span>
                        </>
                      ) : usernameTaken ? (
                        <>
                          <X className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                          <span>
                            {usernameCheck?.reason || "Username is already taken"}
                          </span>
                        </>
                      ) : (
                        <>
                          <Circle className="h-3 w-3 text-slate-600 shrink-0" />
                          <span>Available</span>
                        </>
                      )}
                    </li>
                  </ul>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="analyst@example.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={isRegister ? 8 : 1}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  value={password}
                  onFocus={() => {
                    if (isRegister) setPasswordTouched(true);
                  }}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (isRegister) setPasswordTouched(true);
                  }}
                  placeholder={isRegister ? "Create a password" : "••••••••"}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-3.5 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {isRegister && (
              <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-400">
                    Password checklist
                  </span>
                  {strengthLabel && (
                    <span
                      className={`font-semibold ${
                        metCount === passwordRules.length
                          ? "text-emerald-400"
                          : metCount >= 2
                            ? "text-amber-300"
                            : "text-rose-300"
                      }`}
                    >
                      {strengthLabel}
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                <div className="grid grid-cols-4 gap-1.5">
                  {passwordRules.map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-1 rounded-full transition-colors ${
                        idx < metCount
                          ? metCount === passwordRules.length
                            ? "bg-emerald-500"
                            : metCount >= 2
                              ? "bg-amber-400"
                              : "bg-rose-400"
                          : "bg-slate-800"
                      }`}
                    />
                  ))}
                </div>

                <ul className="space-y-1.5 text-xs">
                  {passwordRules.map((rule) => {
                    const failed = passwordTouched && password.length > 0 && !rule.met;
                    return (
                      <li
                        key={rule.id}
                        className={`flex items-center gap-2 transition-colors ${
                          rule.met
                            ? "text-emerald-300"
                            : failed
                              ? "text-slate-300"
                              : "text-slate-500"
                        }`}
                      >
                        {rule.met ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="h-3 w-3 text-slate-600 shrink-0" />
                        )}
                        <span>{rule.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Verify Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className={`w-full rounded-lg border bg-slate-950 pl-3.5 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none ${
                    showMismatch
                      ? "border-rose-500/60 focus:border-rose-400"
                      : passwordsMatch
                        ? "border-emerald-500/60 focus:border-emerald-400"
                        : "border-slate-700 focus:border-emerald-500"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? "Hide verify password"
                      : "Show verify password"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {showMismatch && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-300">
                  <X className="h-3.5 w-3.5 shrink-0" />
                  <span>Passwords don&apos;t match yet</span>
                </p>
              )}
              {passwordsMatch && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-300">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>Passwords match</span>
                </p>
              )}
            </div>
          )}

          {activeError && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{activeError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition cursor-pointer"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isRegister ? "Create Account" : "Sign In"}
          </button>
        </form>

        <div className="text-center text-xs text-slate-400">
          {isRegister ? (
            <>
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-emerald-400 hover:underline"
              >
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to Football Engine?{" "}
              <Link
                to="/register"
                className="font-semibold text-emerald-400 hover:underline"
              >
                Create a free account
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
