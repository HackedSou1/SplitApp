"use client"

import { useState } from "react"
import { CalendarClock, Loader2, Pencil, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import type { AppData, AppMeeting } from "@/lib/client-types"
import { api, displayName, fmtDate } from "@/lib/client-utils"
import { SPEAKER_ROLES, slotLabel } from "@/lib/constants"
import { LevelProjectForm } from "@/components/app/level-project"
import { UserAvatar } from "@/components/app/bits"
import { nextScheduledMeeting } from "@/components/app/home-view"

const MAX_LEN = 600

function IntroEditor({
  meeting,
  initial,
  hasRole,
  refresh,
}: {
  meeting: AppMeeting
  initial: string
  hasRole: boolean
  refresh: () => Promise<void>
}) {
  const { toast } = useToast()
  const [text, setText] = useState(initial)
  const [busy, setBusy] = useState(false)
  const dirty = text.trim() !== initial.trim()

  async function save() {
    setBusy(true)
    try {
      await api("/api/intros", "POST", { meetingId: meeting.id, text })
      await refresh()
      toast({ title: text.trim() ? "Intro saved" : "Intro removed" })
    } catch (e) {
      toast({ title: "Could not save intro", description: e instanceof Error ? e.message : undefined, variant: "destructive" })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="border-primary/30">
      <CardContent className="space-y-3 p-5">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <Pencil className="size-4 text-primary" /> Your intro for this meeting
          </h2>
          <p className="text-sm text-muted-foreground">
            {hasRole
              ? "You have a role — write a few lines about yourself so the club knows who's speaking."
              : "Optional — a few lines about yourself for the club."}
          </p>
        </div>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
          rows={5}
          placeholder="Who you are, what you do, why you joined Toastmasters, a fun fact…"
          aria-label="Your intro"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {text.length}/{MAX_LEN}
          </span>
          <Button onClick={save} disabled={busy || !dirty}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            Save intro
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function TeamView({ data, refresh }: { data: AppData; refresh: () => Promise<void> }) {
  const next = nextScheduledMeeting(data.meetings)

  if (!next) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Team Intro</h1>
        <p className="text-sm text-muted-foreground">No upcoming meeting is scheduled yet. Check back soon.</p>
      </div>
    )
  }

  const introByUser = new Map(next.intros.map((i) => [i.userId, i.text]))
  const rolesByUser = new Map<string, string[]>()
  for (const r of next.roles) {
    const list = rolesByUser.get(r.userId) ?? []
    list.push(slotLabel(r.role, r.slot))
    rolesByUser.set(r.userId, list)
  }

  const me = data.users.find((u) => u.id === data.user.id)
  const speakerIds = new Set(next.roles.filter((r) => SPEAKER_ROLES.includes(r.role)).map((r) => r.userId))
  const iAmSpeaker = speakerIds.has(data.user.id)
  const myIntro = introByUser.get(data.user.id) ?? ""
  const myHasRole = rolesByUser.has(data.user.id)

  // Everyone with a role or an intro, role-holders first, then alphabetical
  const people = data.users
    .filter((u) => u.active && (rolesByUser.has(u.id) || introByUser.has(u.id)))
    .sort((a, b) => {
      const ra = rolesByUser.has(a.id) ? 0 : 1
      const rb = rolesByUser.has(b.id) ? 0 : 1
      return ra - rb || a.name.localeCompare(b.name)
    })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Users className="size-6 text-primary" /> Team Intro
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarClock className="size-4" />
          {next.title} · {fmtDate(next.date)}
        </p>
      </div>

      {myHasRole && !myIntro && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          You have a role in this meeting but haven&apos;t added your intro yet.
        </div>
      )}

      {iAmSpeaker && (
      <Card>
        <CardContent className="space-y-3 p-5">
          <div>
            <h2 className="font-semibold">Your Level &amp; Project</h2>
            <p className="text-sm text-muted-foreground">You have a speaker role — shown next to your name in the role call and on this page.</p>
          </div>
          <LevelProjectForm
            key={`${me?.level}-${me?.project}`}
            initialLevel={me?.level ?? null}
            initialProject={me?.project ?? null}
            onSaved={refresh}
          />
        </CardContent>
      </Card>
      )}

      <IntroEditor key={myIntro} meeting={next} initial={myIntro} hasRole={myHasRole} refresh={refresh} />

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Meet the team ({people.length})
        </h2>
        {people.length === 0 ? (
          <p className="text-sm text-muted-foreground">No intros yet — be the first!</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {people.map((u) => {
              const intro = introByUser.get(u.id)
              const roles = rolesByUser.get(u.id) ?? []
              return (
                <Card key={u.id}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-center gap-3">
                      <UserAvatar user={u} className="size-10" />
                      <div className="min-w-0">
                        <p className="font-semibold">{speakerIds.has(u.id) ? displayName(u) : u.name}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {roles.map((r) => (
                            <Badge key={r} variant="secondary" className="font-medium">
                              {r}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    {intro ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{intro}</p>
                    ) : (
                      <p className="text-sm italic text-muted-foreground">Intro not added yet</p>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
