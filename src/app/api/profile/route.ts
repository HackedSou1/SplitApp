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
    await db.user.update({ where: { id: user.id }, data: { level, project } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status })
    console.error("profile error", e)
    return NextResponse.json({ error: "Failed to save" }, { status: 500 })
  }
}
