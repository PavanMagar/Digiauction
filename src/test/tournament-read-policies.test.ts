import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  resolve(process.cwd(), "drizzle/migrations/0000_scope_tournament_reads.sql"),
  "utf8",
);

function getPolicy(policyName: string) {
  const escapedName = policyName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return migration.match(
    new RegExp(`CREATE POLICY "${escapedName}"[\\s\\S]*?;`, "i"),
  )?.[0] ?? "";
}

function expectRestrictedReadPolicy(policyName: string, ...requiredRules: string[]) {
  const policy = getPolicy(policyName);
  expect(policy, `${policyName} must be present`).not.toBe("");
  expect(policy).toContain("TO authenticated");
  expect(policy).not.toMatch(/USING\s*\(\s*true\s*\)/i);
  for (const rule of requiredRules) {
    expect(policy).toContain(rule);
  }
}

describe("tournament read access", () => {
  it("limits profile reads to relevant tournament profiles", () => {
    expectRestrictedReadPolicy(
      "Users can read relevant profiles",
      "public.can_view_tournament_profile(user_id)",
    );
  });

  it("limits tournament reads to registration, ownership, or participation", () => {
    expectRestrictedReadPolicy(
      "Relevant users can read tournaments",
      "organizer_id = auth.uid()",
      "status = 'registration'",
      "public.can_view_tournament_data(id)",
    );
  });

  it("limits team reads to owners, organizers, or approved tournament teams", () => {
    expectRestrictedReadPolicy(
      "Tournament participants can read teams",
      "owner_id = auth.uid()",
      "public.is_tournament_organizer(tournament_id)",
      "status = 'approved'",
      "public.can_view_tournament_data(tournament_id)",
    );
  });

  it("limits player registration reads to the player, organizer, or approved participants", () => {
    expectRestrictedReadPolicy(
      "Tournament participants can read players",
      "player_id = auth.uid()",
      "public.is_tournament_organizer(tournament_id)",
      "status = 'approved'",
      "public.can_view_tournament_data(tournament_id)",
    );
  });

  it("limits bid reads to tournament participants", () => {
    expectRestrictedReadPolicy(
      "Tournament participants can read bids",
      "public.can_view_tournament_data(tournament_id)",
    );
  });

  it("limits auction-state reads to tournament participants", () => {
    expectRestrictedReadPolicy(
      "Tournament participants can read auction state",
      "public.can_view_tournament_data(tournament_id)",
    );
  });
});