import { describe, expect, it } from "bun:test";

import {
  diffRecipeTokens,
  diffRecipeTokenScopes,
  normalizeRecipeToken,
  recipeAuditExitCode,
  recipeClassTokens,
  recipeClassTokenGroups,
  templateClassTokens,
  vueClassTokens,
} from "./recipe-audit";

describe("recipe audit helpers", () => {
  it("normalizes equivalent Tailwind spelling without hiding real drift", () => {
    expect(normalizeRecipeToken("mb-0")).toBe("mb-0");
    expect(normalizeRecipeToken("sm:mx-0")).toBe("sm:mx-0");
    expect(normalizeRecipeToken("-ml-[5px]")).toBe("ml-[-5px]");
    expect(normalizeRecipeToken("ml-[-5px]")).toBe("ml-[-5px]");
    expect(normalizeRecipeToken("mb-2")).toBe("mb-2");
  });

  it("collects recipe, helper and cn classes without semantic identifiers", () => {
    const source = `
      type Tone = "primary" | "danger";
      const fill = (tone: Tone) => \`bg-\${tone} text-foreground\`;
      const preset = { compact: ["gap-1", "px-2"] };
      const recipe = tv({
        slots: { root: ["flex", "gap-2"] },
        variants: {
          tone: {
            primary: { root: [fill("primary"), preset.compact] },
          },
        },
        defaultVariants: { tone: "primary" },
      });
      const extra = cn("items-center", condition ? "text-sm" : "text-base");
    `;

    expect(recipeClassTokens(source)).toEqual([
      "flex",
      "gap-2",
      "text-foreground",
      "gap-1",
      "px-2",
      "items-center",
      "text-sm",
      "text-base",
    ]);
    expect(recipeClassTokens(source)).not.toContain("primary");
    expect(recipeClassTokens(source)).not.toContain("danger");
  });

  it("ignores selector and media-query constants passed beside class helpers", () => {
    const source = `
      const interactive = "a[href], [tabindex], [role='button']";
      const body = "[data-slot=message-item-body]";
      const query = "(hover: hover) and (pointer: fine)";
      const classes = cn(
        interactive,
        body,
        query,
        "inline-end",
        "[&_svg]:size-4",
        "[--status-color:var(--presence-offline)]",
        "data-[state=open]:bg-layer-popover",
      );
    `;

    expect(recipeClassTokens(source)).toEqual([
      "[&_svg]:size-4",
      "[--status-color:var(--presence-offline)]",
      "data-[open]:bg-layer-popover",
    ]);
  });

  it("collects static and bound classes from Vue templates only", () => {
    const source = `
      <template>
        <div class="flex mb-0" title="not-a-class" :class="active ? 'text-sm' : 'text-base'" />
      </template>
      <script setup lang="ts">
        const title = "also-not-a-class";
        const root = cn("items-center");
      </script>
    `;

    expect(templateClassTokens(source)).toEqual(["flex", "mb-0", "text-sm", "text-base"]);
    expect(vueClassTokens(source)).toEqual([
      "flex",
      "mb-0",
      "text-sm",
      "text-base",
      "items-center",
    ]);
  });

  it("can inspect explicitly imported class tables without treating every object as styles", () => {
    const source = `
      export const STATUS_VARIANT_COLORS = {
        default: "[--status-color:var(--presence-offline)]",
      };
      export const UNRELATED = { value: "p-4" };
    `;

    expect(recipeClassTokens(source, "status-props.ts")).toEqual([]);
    expect(
      recipeClassTokens(source, "status-props.ts", new Set(["STATUS_VARIANT_COLORS"])),
    ).toEqual(["[--status-color:var(--presence-offline)]"]);
  });

  it("keeps non-equivalent margin shorthand distinct", () => {
    expect(diffRecipeTokens(["m-0", "flex"], ["mb-0", "grid"])).toEqual({
      missing: ["m-0", "flex"],
      extra: ["mb-0", "grid"],
    });
  });

  it("keeps tv classes scoped to their slot and variant path", () => {
    const upstream = recipeClassTokenGroups(`
      const recipe = tv({
        slots: { root: "flex", item: "grid" },
        variants: { size: { sm: { root: "m-0" } } },
      });
    `);
    const local = recipeClassTokenGroups(`
      const recipe = tv({
        slots: { root: "grid", item: "flex" },
        variants: { size: { sm: { root: "m-0" } } },
      });
    `);
    expect(diffRecipeTokenScopes(upstream, local)).toEqual({
      missing: ["tv:recipe.slots.root: flex", "tv:recipe.slots.item: grid"],
      extra: ["tv:recipe.slots.root: grid", "tv:recipe.slots.item: flex"],
    });
  });

  it("falls back to component-wide checks when a local recipe was replaced by parts", () => {
    const upstream = recipeClassTokenGroups(`
      const recipe = tv({ slots: { root: "flex" } });
    `);
    expect(diffRecipeTokenScopes(upstream, [])).toEqual({ missing: [], extra: [] });
  });

  it("collects static and dynamic TSX className attributes", () => {
    expect(
      recipeClassTokens(
        `
          const view = () => (
            <section>
              <button className="flex text-sm" />
              <div className={cn("grid", extraClass)} />
            </section>
          );
        `,
        "component.tsx",
      ),
    ).toEqual(["flex", "text-sm", "grid"]);
  });

  it("fails check mode only when upstream recipe tokens are missing", () => {
    expect(recipeAuditExitCode(true, 0)).toBe(0);
    expect(recipeAuditExitCode(true, 1)).toBe(1);
    expect(recipeAuditExitCode(false, 1)).toBe(0);
  });
});
