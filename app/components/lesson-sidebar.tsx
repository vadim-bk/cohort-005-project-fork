import { useState } from "react";
import { Link } from "react-router";
import { CheckCircle2, ChevronDown, Circle, PlayCircle } from "lucide-react";
import { LessonProgressStatus } from "~/db/schema";
import { cn } from "~/lib/utils";

type CurriculumModule = {
  id: number;
  title: string;
  lessons: Array<{ id: number; title: string }>;
};

type SidebarCourse = { id: number; title: string; slug: string };

function useExpandedModules(
  curriculum: CurriculumModule[],
  currentLessonId: number
) {
  const currentModuleId = curriculum.find((mod) =>
    mod.lessons.some((lesson) => lesson.id === currentLessonId)
  )?.id;
  const [expandedModules, setExpandedModules] = useState<Set<number>>(() =>
    currentModuleId ? new Set([currentModuleId]) : new Set()
  );

  function toggleModule(moduleId: number) {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  }

  return { expandedModules, toggleModule };
}

export function CurriculumSidebar({
  course,
  curriculum,
  currentLessonId,
  lessonProgressMap,
  enrolled,
}: {
  course: SidebarCourse;
  curriculum: CurriculumModule[];
  currentLessonId: number;
  lessonProgressMap: Record<number, string>;
  enrolled: boolean;
}) {
  const { expandedModules, toggleModule } = useExpandedModules(
    curriculum,
    currentLessonId
  );

  return (
    <aside className="hidden w-72 shrink-0 border-r border-border lg:block">
      <div className="sticky top-0 flex h-screen flex-col overflow-y-auto">
        <div className="border-b border-border p-4">
          <Link
            to={`/courses/${course.slug}`}
            className="text-sm font-semibold hover:text-primary"
          >
            {course.title}
          </Link>
        </div>
        <nav className="flex-1 p-2">
          {curriculum.map((mod) => (
            <ModuleGroup
              key={mod.id}
              course={course}
              mod={mod}
              expanded={expandedModules.has(mod.id)}
              onToggle={() => toggleModule(mod.id)}
              currentLessonId={currentLessonId}
              lessonProgressMap={lessonProgressMap}
              enrolled={enrolled}
            />
          ))}
        </nav>
      </div>
    </aside>
  );
}

function ModuleGroup({
  course,
  mod,
  expanded,
  onToggle,
  currentLessonId,
  lessonProgressMap,
  enrolled,
}: {
  course: SidebarCourse;
  mod: CurriculumModule;
  expanded: boolean;
  onToggle: () => void;
  currentLessonId: number;
  lessonProgressMap: Record<number, string>;
  enrolled: boolean;
}) {
  return (
    <div className="mb-1">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-muted"
      >
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition-transform",
            !expanded && "-rotate-90"
          )}
        />
        <span className="flex-1 text-left">{mod.title}</span>
      </button>
      {expanded && (
        <ul className="ml-4 space-y-0.5 py-1">
          {mod.lessons.map((lesson) => (
            <LessonLink
              key={lesson.id}
              courseSlug={course.slug}
              lesson={lesson}
              current={lesson.id === currentLessonId}
              status={lessonProgressMap[lesson.id]}
              enrolled={enrolled}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function LessonLink({
  courseSlug,
  lesson,
  current,
  status,
  enrolled,
}: {
  courseSlug: string;
  lesson: { id: number; title: string };
  current: boolean;
  status: string | undefined;
  enrolled: boolean;
}) {
  return (
    <li>
      <Link
        to={`/courses/${courseSlug}/lessons/${lesson.id}`}
        className={cn(
          "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
          current
            ? "bg-primary/10 font-medium text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <LessonStatusIcon enrolled={enrolled} status={status} />
        <span className="truncate">{lesson.title}</span>
      </Link>
    </li>
  );
}

function LessonStatusIcon({
  enrolled,
  status,
}: {
  enrolled: boolean;
  status: string | undefined;
}) {
  if (!enrolled) return <Circle className="size-3.5 shrink-0" />;
  if (status === LessonProgressStatus.Completed) {
    return <CheckCircle2 className="size-3.5 shrink-0 text-green-500" />;
  }
  if (status === LessonProgressStatus.InProgress) {
    return <PlayCircle className="size-3.5 shrink-0 text-blue-500" />;
  }
  return <Circle className="size-3.5 shrink-0" />;
}
