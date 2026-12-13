"use server"

import { AdError } from "@/lib/partnerAds/model"
import { renewAd, saveAd, setAdStatus } from "@/lib/partnerAds/server"
import { SubmissionError } from "@/lib/submissions/validation"

function failed(error: unknown) {
  return {
    ok: false as const,
    error: error instanceof AdError || error instanceof SubmissionError
      ? error.message
      : "Izmena nije potvrđena. Osveži stranicu i proveri stanje kampanje.",
  }
}

export async function saveAdAction(input: unknown) {
  try { return { ok: true as const, ...await saveAd(input) } }
  catch (error) { return failed(error) }
}

export async function renewAdAction(input: unknown) {
  try { return { ok: true as const, ...await renewAd(input) } }
  catch (error) { return failed(error) }
}

export async function changeAdStatusAction(input: unknown, action: "activate" | "deactivate" | "archive") {
  try {
    if (action !== "activate" && action !== "deactivate" && action !== "archive") throw new AdError(400, "Nepoznata izmena.")
    await setAdStatus(input, action)
    return { ok: true as const }
  } catch (error) { return failed(error) }
}
