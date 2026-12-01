import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requireUser, ApiError } from "@/lib/auth"

const MAX_INTRO_LENGTH = 600

// Save (or clear) the signed-in member's own intro for an upcoming meeting
export async function POST(request: Request) {
  try {
    const user = await requireUser()
    const body = await request.json()
    const meetingId = String(body?.meetingId ?? "")
    const text = String(body?.text ?? "").trim()

    if (text.length > MAX_INTRO_LENGTH) {
      throw new ApiError(`Intro is too long (max ${MAX_INTRO_LENGTH} characters)`)
    }
    const meeting = await db.meeting.findUnique({ where: { id: meetingId } })
    if (!meeting) throw new ApiError("Meeting not found", 404)
    if (meeting.status !== "scheduled") {
      throw new ApiError("This meeting already took place — intros can no longer be changed")
    }

    const where = { userId_meetingId: { userId: user.id, meetingId } }
    if (!text) {
      await db.memberIntro.deleteMany({ where: { userId: user.id, meetingId } })
    } else {
      await db.memberIntro.upsert({
        where,
        update: { text },
        create: { userId: user.id, meetingId, text },
      })
    }
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status })
    console.error("intro error", e)
    return NextResponse.json({ error: "Failed to save intro" }, { status: 500 })
  }
}
