import { useRef, useState } from "react";
import { readPlanningData, type PlanningData } from "./planning.ts";

/** Persist before reflecting the choice; a failed write leaves the old budget intact. */
export function useBudgetExtras(value: PlanningData | undefined, onSave: (value: PlanningData) => void | Promise<void>, locale: "de" | "en") {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef(false);
  const included = value?.includeRecurringExtrasInBudget === true;
  async function toggle() {
    if (saving.current) return;
    saving.current = true; setBusy(true); setError("");
    try {
      await onSave({ ...readPlanningData(value), includeRecurringExtrasInBudget: !included });
    } catch {
      setError(locale === "de" ? "Speichern fehlgeschlagen. Die bisherige Auswahl bleibt erhalten." : "Could not save. Your previous choice has been kept.");
    } finally { saving.current = false; setBusy(false); }
  }
  return { included, busy, error, toggle };
}
