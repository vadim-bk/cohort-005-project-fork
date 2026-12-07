import type { ReactNode } from "react";
import { Link, useFetcher } from "react-router";
import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

type LessonStepTarget = { id: number; title: string };

export function LessonCompletion({
  courseSlug,
  nextLesson,
  isCompleted,
  isMarking,
  fetcher,
}: {
  courseSlug: string;
  nextLesson: LessonStepTarget | null;
  isCompleted: boolean;
  isMarking: boolean;
  fetcher: ReturnType<typeof useFetcher>;
}) {
  if (isCompleted) {
    return <CompletedLesson courseSlug={courseSlug} nextLesson={nextLesson} />;
  }
  if (nextLesson) {
    return (
      <CompleteForm
        isMarking={isMarking}
        fetcher={fetcher}
        label={
          <>
            Up next: {nextLesson.title}
            <ChevronRight className="ml-1 size-4" />
          </>
        }
        pending="Completing..."
      />
    );
  }
  return (
    <CompleteForm
      isMarking={isMarking}
      fetcher={fetcher}
      label={
        <>
          <CheckCircle2 className="mr-2 size-4" />
          Mark as Complete
        </>
      }
      pending="Marking..."
    />
  );
}

function CompletedLesson({
  courseSlug,
  nextLesson,
}: {
  courseSlug: string;
  nextLesson: LessonStepTarget | null;
}) {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-green-600">
          <CheckCircle2 className="size-5" />
          <span className="font-medium">Lesson completed</span>
        </div>
        {nextLesson && (
          <Link to={`/courses/${courseSlug}/lessons/${nextLesson.id}`}>
            <Button variant="outline" size="sm">
              Up next: {nextLesson.title}
              <ChevronRight className="ml-1 size-4" />
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}

function CompleteForm({
  isMarking,
  fetcher,
  label,
  pending,
}: {
  isMarking: boolean;
  fetcher: ReturnType<typeof useFetcher>;
  label: ReactNode;
  pending: string;
}) {
  return (
    <div className="mb-8">
      <fetcher.Form method="post">
        <input type="hidden" name="intent" value="mark-complete" />
        <Button disabled={isMarking}>{isMarking ? pending : label}</Button>
      </fetcher.Form>
    </div>
  );
}

export function LessonPager({
  course,
  prevLesson,
  nextLesson,
}: {
  course: { slug: string; title: string };
  prevLesson: LessonStepTarget | null;
  nextLesson: LessonStepTarget | null;
}) {
  return (
    <div className="flex items-center justify-between border-t pt-6">
      {prevLesson ? (
        <LessonStep
          href={`/courses/${course.slug}/lessons/${prevLesson.id}`}
          label="Previous"
          title={prevLesson.title}
          align="start"
        />
      ) : (
        <div />
      )}
      {nextLesson ? (
        <LessonStep
          href={`/courses/${course.slug}/lessons/${nextLesson.id}`}
          label="Next"
          title={nextLesson.title}
          align="end"
        />
      ) : (
        <LessonStep
          href={`/courses/${course.slug}`}
          label="Back to"
          title={course.title}
          align="end"
        />
      )}
    </div>
  );
}

function LessonStep({
  href,
  label,
  title,
  align,
}: {
  href: string;
  label: string;
  title: string;
  align: "start" | "end";
}) {
  const text = (
    <div className={align === "end" ? "text-right" : undefined}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium text-foreground">{title}</div>
    </div>
  );
  const icon =
    align === "start" ? (
      <ChevronLeft className="size-4" />
    ) : (
      <ChevronRight className="size-4" />
    );

  return (
    <Link
      to={href}
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground",
        align === "end" && "text-right"
      )}
    >
      {align === "start" ? icon : text}
      {align === "start" ? text : icon}
    </Link>
  );
}
