import type { ProjectListItem } from "@/types/content";

export const BAR_GROUP_SLUGS = new Set(["bar", "sky-bar", "lounge", "pub", "karaoke"]);
export const BEER_GARDEN_GROUP_SLUGS = new Set(["beer-garden", "bar-beer", "hoi-truong-tiec-cuoi"]);

const BEER_GARDEN_TEXT_PATTERN =
  /beer\s*garden|bar\s*beer|beer\s*club|vườn\s*bia|quán\s*bia|hội\s*trường\s*tiệc|tiệc\s*cưới|party\s*hall/i;

const BAR_TEXT_PATTERN = /sky\s*bar|\bbar\b|\blounge\b|\bpub\b|\bkaraoke\b|\bclub\b/i;

export type HomeProjectGroupKey = "bar" | "beer-garden" | "other";

export function classifyProjectGroup(project: ProjectListItem): HomeProjectGroupKey {
  const slug = project.projectType?.slug?.trim().toLowerCase();
  if (slug) {
    if (BEER_GARDEN_GROUP_SLUGS.has(slug)) return "beer-garden";
    if (BAR_GROUP_SLUGS.has(slug)) return "bar";
  }

  const haystack = `${project.projectType?.name ?? ""} ${project.title} ${project.excerpt ?? ""}`;
  if (BEER_GARDEN_TEXT_PATTERN.test(haystack)) return "beer-garden";
  if (BAR_TEXT_PATTERN.test(haystack)) return "bar";

  return "other";
}

/**
 * Splits homepage projects into two horizontal showcase groups:
 * 1) Bar & Nightlife (bar, sky-bar, lounge, pub, karaoke)
 * 2) Beer Garden & Party Venues (beer-garden, bar-beer, hoi-truong-tiec-cuoi)
 *
 * Deduplicates by project ID and balances untyped/legacy items without mislabeling explicit group projects.
 */
export function splitHomeProjects(projects: ProjectListItem[]): {
  bar: ProjectListItem[];
  beerGarden: ProjectListItem[];
} {
  const seen = new Set<string>();
  const bar: ProjectListItem[] = [];
  const beerGarden: ProjectListItem[] = [];
  const other: ProjectListItem[] = [];

  for (const project of projects) {
    if (!project?.id || seen.has(project.id)) continue;
    seen.add(project.id);

    const group = classifyProjectGroup(project);
    if (group === "bar") bar.push(project);
    else if (group === "beer-garden") beerGarden.push(project);
    else other.push(project);
  }

  // Distribute uncategorized items gently to whichever row has fewer items
  for (const item of other) {
    if (bar.length <= beerGarden.length) bar.push(item);
    else beerGarden.push(item);
  }

  return { bar, beerGarden };
}
