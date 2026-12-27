import { computed } from "vue";

/** Preserve compatible invalid markers while exposing one accessible state. */
export function useInvalidAttributes(invalid: () => boolean, attrs: Record<string, unknown>) {
  const active = computed(
    () => invalid() || attrs["data-invalid"] !== undefined || attrs["aria-invalid"] === "true",
  );
  const data = computed(() => {
    if (!active.value) return undefined;
    const raw = attrs["data-invalid"];
    return typeof raw === "string" ? raw : invalid() ? "true" : "";
  });
  return { active, data };
}
