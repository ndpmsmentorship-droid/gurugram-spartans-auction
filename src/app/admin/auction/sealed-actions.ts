"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/auth";
import { getAuctionSeasonId, AUCTION_DIVISIONS, onAuctionBoard } from "@/lib/auction/target";
import { readLiveLot } from "@/lib/auction/read";
import { DEV_FIXTURE } from "@/lib/dev/fake-supabase";
import * as devLot from "@/lib/dev/live-lot";
import { SEALED_MAX, SEALED_SECONDS, figureError, sealedMin } from "@/lib/auction/sealed-rules";
import { closeTender, extendTo, openTender, outcome, putUpId, readTender, reveal, saveDraw, saveFigure, teamMoney, type Tender } from "@/lib/auction/sealed";
import { hammerLot } from "./live-actions";

// The auctioneer's side of the secret tender (rule 12.3). Admins only, checked on every call. None of these
// returns a team's figure before the reveal.

type Result = { error?: string };
/* eslint-disable @typescript-eslint/no-explicit-any */

async function season(): Promise<{ id: string } | Result> {
  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") return { error: "Auctioneer access only." };
  const id = await getAuctionSeasonId();
  return id ? { id } : { error: "No active season." };
}

// Nudges auction_lot so phones and the big screen look at once, over the realtime they already follow.
async function nudge(seasonId: string) {
  if (DEV_FIXTURE) return;
  await (createAdminClient() as any).from("auction_lot").update({ updated_at: new Date().toISOString() }).eq("season_id", seasonId);
}

async function withTender(fn: (t: Tender, seasonId: string) => Promise<Result>): Promise<Result> {
  const s = await season();
  if (!("id" in s)) return s;
  try {
    const { tender } = await readTender(s.id);
    if (!tender) return { error: "No tender is open." };
    const r = await fn(tender, s.id);
    if (!r.error) await nudge(s.id);
    return r;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong. Try again." };
  }
}

/** Open the sealed round between the teams willing to pay the cap. */
export async function startSealed(teamIds: string[]): Promise<Result> {
  const s = await season();
  if (!("id" in s)) return s;
  try {
    const { live, tender } = await readTender(s.id);
    if (!live) return { error: "No lot is live." };
    if (tender) return { error: "A tender is already open." };
    const lot = await readLiveLot(s.id);
    const sb = createAdminClient() as any;
    const [{ data: p }, { data: rows }] = await Promise.all([
      sb.from("scout_players").select("id, full_name, auction_category").eq("id", lot.player_id).maybeSingle(),
      sb.from("teams").select("id, name, division").eq("season_id", s.id).in("division", AUCTION_DIVISIONS),
    ]);
    if (!p) return { error: "Player not found." };
    const min = sealedMin(p.auction_category);
    if ((lot.current_bid ?? 0) < min) return { error: `Bidding hasn't reached the cap yet (₹${min.toLocaleString("en-IN")}).` };
    const teams = ((rows ?? []) as { id: string; name: string }[]).filter((t) => onAuctionBoard(t) && teamIds.includes(t.id)).map(({ id, name }) => ({ id, name }));
    if (teams.length < 2) return { error: "Pick two or more teams. If only one is left, it gets the player at the cap." };
    for (const t of teams) {
      const { left } = await teamMoney(t.id);
      if (left < min) return { error: `${t.name} has only ₹${left.toLocaleString("en-IN")} left.` };
    }
    const putUp = await putUpId(s.id, p.id);
    if (putUp == null) return { error: "Put the player up again first." };
    await openTender(s.id, { player_id: p.id, putUp, player: p.full_name, category: p.auction_category, min, max: SEALED_MAX, teams, endsAt: Date.now() + SEALED_SECONDS * 1000 });
    await nudge(s.id);
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't open the tender." };
  }
}

export async function extendSealed(seconds = 30): Promise<Result> {
  return withTender(async (t) => {
    if (t.revealed) return { error: "The figures are already open." };
    await extendTo(t, Math.max(Date.now(), t.endsAt) + seconds * 1000);
    return {};
  });
}

/** A team whose phone failed hands over a paper slip. */
export async function paperFigure(teamId: string, amount: number): Promise<Result> {
  return withTender(async (t) => {
    if (t.revealed) return { error: "The figures are already open." };
    if (!t.teams.some((x) => x.id === teamId)) return { error: "That team isn't in this tender." };
    const why = figureError(amount, t.min, t.max, (await teamMoney(teamId)).left);
    if (why) return { error: why };
    const r = await saveFigure(t, teamId, { amount, by: "auctioneer", at: Date.now(), paper: true });
    return r === "exists" ? { error: "That team has already sent its figure." } : {};
  });
}

export async function revealSealed(): Promise<Result> {
  return withTender(async (t) => {
    if (t.revealed) return {};
    if (t.sent.size < t.teams.length && Date.now() < t.endsAt + 2500) return { error: "Wait for every team, or for the clock to finish." };
    if (!t.sent.size) return { error: "No team has sent a figure. Give more time or take paper slips." };
    await reveal(t);
    return {};
  });
}

/** The chit has been drawn in the hall: record who won the tie. */
export async function drawSealed(teamId: string): Promise<Result> {
  return withTender(async (t) => {
    const { tied } = outcome(t);
    if (!tied.some((x) => x.id === teamId)) return { error: "That team isn't in the tie." };
    if ((await saveDraw(t, teamId)) === "exists") return { error: "The draw is already recorded." };
    return {};
  });
}

export async function cancelSealed(): Promise<Result> {
  return withTender(async (t) => {
    await closeTender(t, "cancelled");
    return {};
  });
}

/** Sell to the tender's winner at his figure. Safe to press again if the connection drops half way. */
export async function sellSealed(): Promise<Result> {
  return withTender(async (t, seasonId) => {
    const { winner } = outcome(t);
    if (!winner) return { error: "No winner yet." };
    const { left } = await teamMoney(winner.team.id);
    if (winner.amount > left) return { error: `${winner.team.name} has only ₹${left.toLocaleString("en-IN")} left.` };
    const lot = await readLiveLot(seasonId);
    if (lot.leading_team_id !== winner.team.id || Number(lot.current_bid) !== winner.amount) {
      if (DEV_FIXTURE) devLot.tenderBid(winner.team.id, winner.amount);
      else {
        const sb = createAdminClient() as any;
        const { data, error } = await sb
          .from("auction_lot")
          .update({ current_bid: winner.amount, leading_team_id: winner.team.id, updated_at: new Date().toISOString() })
          .eq("season_id", seasonId)
          .eq("player_id", t.player_id)
          .eq("status", "live")
          .select("season_id");
        if (error) return { error: error.message };
        if (!data?.length) return { error: "The lot changed. Check the pad." };
        await sb.from("auction_event").insert({ season_id: seasonId, player_id: t.player_id, team_id: winner.team.id, kind: "raise", amount: winner.amount });
      }
    }
    const r = await hammerLot();
    if (r.error) return r;
    await closeTender(t, "sold", winner);
    return {};
  });
}
