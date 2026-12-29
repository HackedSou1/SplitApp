import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requireUser, ApiError } from "@/lib/auth"

// Save the signed-in member's own Pathways level and project
export async function POST(request: Request) {
  try {
    const user = await requireUser()
    const body = await request.json()
    const level = Number(body?.level)
    const project = Number(body?.project)
    if (!Number.isInteger(level) || level < 1 || level > 5) throw new ApiError("Level must be between 1 and 5")
    if (!Number.isInteger(project) || project < 1 || project > 10) throw new ApiError("Project must be between 1 and 10")
    // When confirming for a meeting (speaker pop-up), remember which one so we don't ask again for it
    const meetingId = body?.meetingId ? String(body.meetingId) : null
    if (meetingId && !(await db.meeting.findUnique({ where: { id: meetingId } }))) {
      throw new ApiError("Meeting not found", 404)
    }
    await db.user.update({
      where: { id: user.id },
      data: { level, project, ...(meetingId ? { levelConfirmedFor: meetingId } : {}) },
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status })
    console.error("profile error", e)
    return NextResponse.json({ error: "Failed to save" }, { status: 500 })
  }
}
