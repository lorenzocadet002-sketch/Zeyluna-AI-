import type { RunActivityRow } from "@zeyluna/contracts";
import type { ActivityListFilters } from "@zeyluna/core/activity-filters";
import {
  filterActivityRuns as filterRuns,
  runMatchesActivityFilters as matchesFilters,
} from "@zeyluna/core/activity-filters";
import { activityPreview } from "@zeyluna/i18n/activity";

export type { ActivityListFilters, ActivityStatusFilter } from "@zeyluna/core/activity-filters";
export {
  activityFiltersActive,
  clearActivityFilterField,
  emptyActivityFilters,
} from "@zeyluna/core/activity-filters";

export function runMatchesActivityFilters(run: RunActivityRow, filters: ActivityListFilters) {
  return matchesFilters(run, filters, activityPreview);
}

export function filterActivityRuns(runs: RunActivityRow[], filters: ActivityListFilters) {
  return filterRuns(runs, filters, activityPreview);
}
