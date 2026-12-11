import { NextResponse } from "next/server"
import { createSubmission, submissionBody, submissionFailure, submissionUser } from "@/lib/submissions/server"
import { validateSongRequest, validateSubmission } from "@/lib/submissions/validation"

export async function POST(request: Request) {
  try {
    const body = await submissionBody(request)
    const user = await submissionUser()
    const isSongRequest = body && typeof body === "object" && "kind" in body && body.kind === "request"
    const input = isSongRequest ? validateSongRequest(body) : validateSubmission(body)
    const result = await createSubmission(user.id, input)
    return NextResponse.json(result, { status: 201 })
  } catch (error) { return submissionFailure(error) }
}
