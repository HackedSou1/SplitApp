"use client"

import { useState } from "react"
import { Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/client-utils"

const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

/** Level + project pickers with a save button. Used by the first-visit pop-up and the Team tab. */
export function LevelProjectForm({
  initialLevel,
  initialProject,
  onSaved,
  submitLabel = "Save",
  meetingId,
}: {
  initialLevel: number | null
  initialProject: number | null
  onSaved: () => Promise<void> | void
  submitLabel?: string
  /** set when confirming for a meeting: allows saving unchanged values */
  meetingId?: string
}) {
  const { toast } = useToast()
  const [level, setLevel] = useState(initialLevel ? String(initialLevel) : "")
  const [project, setProject] = useState(initialProject ? String(initialProject) : "")
  const [busy, setBusy] = useState(false)
  const unchanged = !meetingId && Number(level) === initialLevel && Number(project) === initialProject

  async function save() {
    setBusy(true)
    try {
      await api("/api/profile", "POST", { level: Number(level), project: Number(project), meetingId })
      await onSaved()
      toast({ title: "Saved", description: `Level ${level}; Project ${project}` })
    } catch (e) {
      toast({ title: "Could not save", description: e instanceof Error ? e.message : undefined, variant: "destructive" })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="lp-level">Level</Label>
          <select id="lp-level" className={selectClass} value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="" disabled>
              Select
            </option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                Level {n}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="lp-project">Project</Label>
          <select id="lp-project" className={selectClass} value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="" disabled>
              Select
            </option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                Project {n}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Button onClick={save} disabled={busy || !level || !project || unchanged} className="w-full sm:w-auto">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {submitLabel}
      </Button>
    </div>
  )
}

/** Shown to speakers for each meeting until they confirm (or update) their level and project. */
export function LevelProjectPrompt({
  level,
  project,
  meetingId,
  confirmedFor,
  refresh,
}: {
  level: number | null
  project: number | null
  meetingId: string
  confirmedFor: string | null
  refresh: () => Promise<void>
}) {
  const [dismissed, setDismissed] = useState(false)
  // Ask every time a speaker slot is filled for a meeting, until they confirm for that meeting
  const open = confirmedFor !== meetingId && !dismissed
  return (
    <Dialog open={open} onOpenChange={(o) => !o && setDismissed(true)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Confirm your Level &amp; Project</DialogTitle>
          <DialogDescription>
            You have a speaker (or backup speaker) role in the next meeting — please confirm or update your Pathways level and project. It shows next to your name in the
            role call and Team tab. You can edit it later in the Team tab.
          </DialogDescription>
        </DialogHeader>
        <LevelProjectForm initialLevel={level} initialProject={project} onSaved={refresh} submitLabel="Confirm" meetingId={meetingId} />
      </DialogContent>
    </Dialog>
  )
}
