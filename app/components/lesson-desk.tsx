import { useState } from "react";
import { useFetcher } from "react-router";
import { NotebookPen } from "lucide-react";
import {
  CommentThread,
  type RenderedComment,
} from "~/components/comment-thread";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { noteDraft } from "~/modules/lesson-notes";
import { cn, formatRelativeTime } from "~/lib/utils";

type SavedNote = { body: string; updatedAt: string };

export function LessonDesk({
  note,
  comments,
  currentUserId,
  canModerate,
  instructorName,
}: {
  note: SavedNote | null;
  comments: RenderedComment[];
  currentUserId: number;
  canModerate: boolean;
  instructorName: string;
}) {
  return (
    <Card className="mb-8 gap-0 overflow-hidden py-0 shadow-sm">
      <LessonNote note={note} />
      <div className="border-t border-border">
        <CommentThread
          embedded
          comments={comments}
          currentUserId={currentUserId}
          canModerate={canModerate}
          canPost
          instructorName={instructorName}
        />
      </div>
    </Card>
  );
}

function LessonNote({ note }: { note: SavedNote | null }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [body, setBody] = useState(note?.body ?? "");
  const draft = noteDraft(body);
  const isSaving = fetcher.state !== "idle";
  const error = fetcher.data?.error;

  return (
    <section aria-labelledby="lesson-note-heading" className="px-6 py-6">
      <div className="mb-3 flex items-center gap-2">
        <NotebookPen className="size-5 text-primary" />
        <h2 id="lesson-note-heading" className="text-xl font-semibold">
          Your notes
        </h2>
        <p className="ml-auto text-xs text-muted-foreground">
          Only you can read this
        </p>
      </div>

      <fetcher.Form method="post" className="space-y-3">
        <input type="hidden" name="intent" value="save-note" />
        <Textarea
          id="lesson-note"
          name="body"
          rows={4}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="What do you want to remember?"
          aria-labelledby="lesson-note-heading"
          aria-invalid={draft.overLimit || undefined}
          aria-describedby="lesson-note-count"
          className="resize-y bg-muted/40"
        />
        <NoteSaveRow
          isSaving={isSaving}
          canSave={draft.canSave}
          error={error}
          note={note}
          counter={draft.counter}
          overLimit={draft.overLimit}
        />
      </fetcher.Form>
    </section>
  );
}

function NoteSaveRow({
  isSaving,
  canSave,
  error,
  note,
  counter,
  overLimit,
}: {
  isSaving: boolean;
  canSave: boolean;
  error: string | undefined;
  note: SavedNote | null;
  counter: string;
  overLimit: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" size="sm" disabled={isSaving || !canSave}>
        {isSaving ? "Saving..." : "Save"}
      </Button>
      {error ? (
        <span className="text-sm text-destructive">{error}</span>
      ) : note ? (
        <span
          suppressHydrationWarning
          className="text-xs text-muted-foreground"
        >
          Last edited {formatRelativeTime(note.updatedAt)}
        </span>
      ) : null}
      <span
        id="lesson-note-count"
        className={cn(
          "ml-auto text-xs tabular-nums",
          overLimit ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {counter}
      </span>
    </div>
  );
}
