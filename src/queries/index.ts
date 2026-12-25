import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiPost } from "../lib/api-client";
import {
  AuthSessionResponseSchema,
  BillingPlansResponseSchema,
  BillingStatusResponseSchema,
  CheckoutSessionResponseSchema,
  CompetitionItemSchema,
  EvaluationResponseSchema,
  FeedbackResponseSchema,
  HealthResponseSchema,
  LiveSyncResponseSchema,
  LogoutResponseSchema,
  MatchDetailSchema,
  ModelMetadataSchema,
  OverviewResponseSchema,
  PaginatedMatchesSchema,
  PortalSessionResponseSchema,
  PredictionResponseSchema,
  ScheduledFixtureSchema,
  SyncStatusResponseSchema,
  TeamsResponseSchema,
  UsernameAvailabilityResponseSchema,
} from "../schemas/api";

export const healthQueryOptions = () =>
  queryOptions({
    queryKey: ["health"],
    queryFn: () => apiGet("/api/v1/health", HealthResponseSchema),
    staleTime: 30_000,
  });

export const overviewQueryOptions = () =>
  queryOptions({
    queryKey: ["overview"],
    queryFn: () => apiGet("/api/v1/overview", OverviewResponseSchema),
    staleTime: 30_000,
  });

export const modelsQueryOptions = () =>
  queryOptions({
    queryKey: ["models"],
    queryFn: () => apiGet("/api/v1/models", z.array(ModelMetadataSchema)),
    staleTime: 60_000 * 5,
  });

export const competitionsQueryOptions = () =>
  queryOptions({
    queryKey: ["competitions"],
    queryFn: () => apiGet("/api/v1/competitions", z.array(CompetitionItemSchema)),
    staleTime: 60_000,
  });

export const teamsQueryOptions = (competitionCode: string, seasons: string[]) =>
  queryOptions({
    queryKey: ["teams", competitionCode, [...seasons].sort().join(",")],
    queryFn: () =>
      apiGet("/api/v1/teams", TeamsResponseSchema, {
        competition_code: competitionCode,
        season: seasons,
      }),
    enabled: Boolean(competitionCode && seasons.length > 0),
    staleTime: 60_000,
  });

export interface MatchesFilterParams {
  competition_code?: string;
  season?: string;
  team?: string;
  result?: "H" | "D" | "A";
  page?: number;
  page_size?: number;
}

export const matchesQueryOptions = (filters: MatchesFilterParams) =>
  queryOptions({
    queryKey: ["matches", filters],
    queryFn: () =>
      apiGet("/api/v1/matches", PaginatedMatchesSchema, {
        competition_code: filters.competition_code,
        season: filters.season,
        team: filters.team,
        result: filters.result,
        page: filters.page ?? 1,
        page_size: filters.page_size ?? 25,
      }),
    staleTime: 30_000,
  });

export const matchDetailQueryOptions = (matchId: number | null) =>
  queryOptions({
    queryKey: ["match-detail", matchId],
    queryFn: () => apiGet(`/api/v1/matches/${matchId}`, MatchDetailSchema),
    enabled: matchId !== null && matchId > 0,
  });

export const upcomingFixturesQueryOptions = (competitionCode?: string, season?: string) =>
  queryOptions({
    queryKey: ["upcoming-fixtures", competitionCode ?? "all", season ?? "all"],
    queryFn: () =>
      apiGet("/api/v1/fixtures/upcoming", z.array(ScheduledFixtureSchema), {
        competition_code: competitionCode,
        season,
      }),
    staleTime: 30_000,
  });

export const savedPredictionQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: ["prediction", slug],
    queryFn: () => apiGet(`/api/v1/predictions/${slug}`, PredictionResponseSchema),
    enabled: Boolean(slug),
  });

export const savedEvaluationQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: ["evaluation", slug],
    queryFn: () => apiGet(`/api/v1/evaluations/${slug}`, EvaluationResponseSchema),
    enabled: Boolean(slug),
  });

export const syncStatusQueryOptions = (enabled = true) =>
  queryOptions({
    queryKey: ["sync-status"],
    queryFn: () => apiGet("/api/v1/sync/status", SyncStatusResponseSchema),
    enabled,
    staleTime: 15_000,
  });

export interface CreatePredictionInput {
  competition_code: string;
  season_names: string[];
  mode: "hypothetical" | "historical" | "upcoming";
  home_team?: string;
  away_team?: string;
  match_id?: number;
  fixture_id?: number;
  max_goals: number;
  save_snapshot?: boolean;
}

export function useCreatePredictionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePredictionInput) =>
      apiPost("/api/v1/predictions", payload, PredictionResponseSchema),
    onSuccess: (data) => {
      if (data.slug) {
        queryClient.setQueryData(["prediction", data.slug], data);
      }
      queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      queryClient.invalidateQueries({ queryKey: ["billing-status"] });
    },
  });
}

export interface CreateEvaluationInput {
  competition_code: string;
  warmup_seasons: string[];
  evaluation_seasons: string[];
  max_goals: number;
  save_snapshot?: boolean;
}

export function useCreateEvaluationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEvaluationInput) =>
      apiPost("/api/v1/evaluations", payload, EvaluationResponseSchema),
    onSuccess: (data) => {
      if (data.slug) {
        queryClient.setQueryData(["evaluation", data.slug], data);
      }
      queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      queryClient.invalidateQueries({ queryKey: ["billing-status"] });
    },
  });
}

export interface TriggerSyncInput {
  competition_code: string;
  season_name: string;
  provider?: "auto" | "football-data" | "api-football";
  include_odds: boolean;
  include_statistics_for_new: boolean;
  max_stats_requests?: number;
  max_odds_pages?: number;
}

export function useTriggerLiveSyncMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: TriggerSyncInput) =>
      apiPost("/api/v1/sync", payload, LiveSyncResponseSchema),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["overview"] });
      queryClient.invalidateQueries({ queryKey: ["competitions"] });
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["upcoming-fixtures"] });
      queryClient.invalidateQueries({ queryKey: ["sync-status"] });
    },
  });
}

export type FeedbackCategory =
  | "league_request"
  | "feature_request"
  | "beta_waitlist"
  | "bug_report";

export interface SubmitFeedbackInput {
  category: FeedbackCategory;
  message: string;
  email?: string;
  page_path?: string;
}

export function useSubmitFeedbackMutation() {
  return useMutation({
    mutationFn: (payload: SubmitFeedbackInput) =>
      apiPost("/api/v1/feedback", payload, FeedbackResponseSchema),
  });
}

export const authMeQueryOptions = () =>
  queryOptions({
    queryKey: ["auth-me"],
    queryFn: () => apiGet("/api/v1/auth/me", AuthSessionResponseSchema),
    staleTime: 15_000,
    retry: false,
  });

export const billingPlansQueryOptions = () =>
  queryOptions({
    queryKey: ["billing-plans"],
    queryFn: () => apiGet("/api/v1/billing/plans", BillingPlansResponseSchema),
    staleTime: 60_000,
  });

export const billingStatusQueryOptions = (enabled = true) =>
  queryOptions({
    queryKey: ["billing-status"],
    queryFn: () => apiGet("/api/v1/billing/status", BillingStatusResponseSchema),
    enabled,
    staleTime: 10_000,
    retry: false,
  });

export const usernameAvailabilityQueryOptions = (
  username: string,
  enabled: boolean
) =>
  queryOptions({
    queryKey: ["username-available", username],
    queryFn: () =>
      apiGet(
        "/api/v1/auth/username-available",
        UsernameAvailabilityResponseSchema,
        { username }
      ),
    enabled: enabled && username.length > 0,
    staleTime: 10_000,
    retry: false,
  });

export interface RegisterInput {
  username: string;
  email: string;
  name: string;
  password: string;
}

export function useRegisterMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RegisterInput) =>
      apiPost("/api/v1/auth/register", payload, AuthSessionResponseSchema),
    onSuccess: (data) => {
      queryClient.setQueryData(["auth-me"], data);
      queryClient.invalidateQueries({ queryKey: ["billing-status"] });
    },
  });
}

export interface LoginInput {
  email: string;
  password: string;
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: LoginInput) =>
      apiPost("/api/v1/auth/login", payload, AuthSessionResponseSchema),
    onSuccess: (data) => {
      queryClient.setQueryData(["auth-me"], data);
      queryClient.invalidateQueries({ queryKey: ["billing-status"] });
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost("/api/v1/auth/logout", {}, LogoutResponseSchema),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth-me"] });
      queryClient.removeQueries({ queryKey: ["billing-status"] });
    },
  });
}

export function useCreateCheckoutMutation() {
  return useMutation({
    mutationFn: (plan: "monthly" | "yearly") =>
      apiPost("/api/v1/billing/checkout", { plan }, CheckoutSessionResponseSchema),
  });
}

export function useCreatePortalMutation() {
  return useMutation({
    mutationFn: () =>
      apiPost("/api/v1/billing/portal", {}, PortalSessionResponseSchema),
  });
}
