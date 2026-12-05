import { useCallback, useSyncExternalStore } from "react";
import { createEmptyPlan, type PlanForm, type PlanSources, type SavedPlan } from "./plan-model";

/*
 * Investment plans are kept in this browser's localStorage, one per brokerage
 * account, until the API has an endpoint for them. Everything that reads or
 * writes a plan goes through this module, so moving to the API means changing
 * only `readPlan` / `writePlan` / `removePlan` (or swapping this hook for an
 * RTK Query endpoint with the same shape).
 */

const storageKey = (accountId: string) => `ws-monday-investment-plan:${accountId}`;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

// Parsed plans by raw JSON, so useSyncExternalStore gets a stable snapshot.
const cache = new Map<string, { raw: string | null; plan: SavedPlan | undefined }>();

const parse = (raw: string | null): SavedPlan | undefined => {
  if (!raw) return undefined;
  try {
    const stored = JSON.parse(raw) as Partial<SavedPlan>;
    if (stored.version !== 1 || !stored.form) return undefined;
    return {
      version: 1,
      // Fill in fields added since the plan was saved.
      form: { ...createEmptyPlan(), ...stored.form },
      sources: stored.sources ?? {},
      createdAt: stored.createdAt ?? new Date().toISOString(),
      updatedAt: stored.updatedAt ?? new Date().toISOString(),
      reviewedAt: stored.reviewedAt ?? stored.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return undefined;
  }
};

const readPlan = (accountId: string) => {
  const key = storageKey(accountId);
  const raw = localStorage.getItem(key);
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.plan;
  const plan = parse(raw);
  cache.set(key, { raw, plan });
  return plan;
};

const writePlan = (accountId: string, plan: SavedPlan) => {
  localStorage.setItem(storageKey(accountId), JSON.stringify(plan));
  emit();
};

const removePlan = (accountId: string) => {
  localStorage.removeItem(storageKey(accountId));
  emit();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Keep other tabs in step.
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith("ws-monday-investment-plan:")) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
};

/** The saved investment plan for an account, and functions to change it. */
export const useInvestmentPlan = (accountId: string | undefined) => {
  const plan = useSyncExternalStore(subscribe, () => (accountId ? readPlan(accountId) : undefined));

  const save = useCallback(
    (form: PlanForm, sources: PlanSources, { reviewed = true }: { reviewed?: boolean } = {}) => {
      if (!accountId) return;
      const now = new Date().toISOString();
      const current = readPlan(accountId);
      writePlan(accountId, {
        version: 1,
        form,
        sources,
        createdAt: current?.createdAt ?? now,
        updatedAt: now,
        reviewedAt: reviewed || !current ? now : current.reviewedAt,
      });
    },
    [accountId],
  );

  /** Confirms the plan still fits without changing it, resetting the review clock. */
  const markReviewed = useCallback(() => {
    if (!accountId) return;
    const current = readPlan(accountId);
    if (current) writePlan(accountId, { ...current, reviewedAt: new Date().toISOString() });
  }, [accountId]);

  const clear = useCallback(() => {
    if (accountId) removePlan(accountId);
  }, [accountId]);

  return { plan, save, markReviewed, clear };
};
