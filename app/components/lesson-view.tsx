import { useCallback, useEffect, useState, type ComponentProps } from "react";
import { Link, useFetcher, useNavigate } from "react-router";
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  Github,
  MapPin,
  ShieldAlert,
} from "lucide-react";
import { CommentThread } from "~/components/comment-thread";
import { LessonDesk } from "~/components/lesson-desk";
import { LessonCompletion, LessonPager } from "~/components/lesson-nav";
import { CurriculumSidebar } from "~/components/lesson-sidebar";
import { QuizSection } from "~/components/lesson-quiz";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { YouTubePlayer } from "~/components/youtube-player";
import { LessonProgressStatus } from "~/db/schema";
import { countryName } from "~/lib/ppp";
import { formatDuration } from "~/lib/utils";

const AUTOPLAY_KEY = "cadence-autoplay";

function useAutoplay() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    try {
      setEnabled(localStorage.getItem(AUTOPLAY_KEY) === "true");
    } catch {
      /* silently fail */
    }
  }, []);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTOPLAY_KEY, String(next));
      } catch {
        /* silently fail */
      }
      return next;
    });
  }, []);

  return [enabled, toggle] as const;
}

type LockedReason =
  | { kind: "signed-out" }
  | { kind: "not-enrolled" }
  | { kind: "country-lock"; purchaseCountry: string; currentCountry: string }
  | { kind: "not-owning-instructor-or-platform-admin" };

type LockedLessonData = {
  course: { id: number; title: string; slug: string };
  curriculum: ComponentProps<typeof CurriculumSidebar>["curriculum"];
  module: { id: number; title: string };
  lesson: { id: number; title: string };
  enrolled: boolean;
  lockedReason: LockedReason;
};

export function LockedLesson({
  data: { course, curriculum, module: mod, lesson, enrolled, lockedReason },
}: {
  data: LockedLessonData;
}) {
  const purchasePath = `/courses/${course.slug}/purchase`;

  return (
    <div className="flex">
      <CurriculumSidebar
        course={course}
        curriculum={curriculum}
        currentLessonId={lesson.id}
        lessonProgressMap={{}}
        enrolled={enrolled}
      />

      <div className="flex-1 p-6 lg:p-8">
        <LessonBreadcrumb
          course={course}
          mod={mod}
          lessonTitle={lesson.title}
        />

        <div className="mx-auto max-w-4xl">
          <h1 className="mb-6 text-3xl font-bold">{lesson.title}</h1>
          <Card className="mb-8">
            <CardContent className="py-10 text-center">
              {lockedReason.kind === "country-lock" ? (
                <CountryLockNotice
                  courseSlug={course.slug}
                  purchaseCountry={lockedReason.purchaseCountry}
                  currentCountry={lockedReason.currentCountry}
                />
              ) : (
                <BuyLessonNotice
                  courseTitle={course.title}
                  href={
                    lockedReason.kind === "signed-out"
                      ? `/signup?redirectTo=${encodeURIComponent(purchasePath)}`
                      : purchasePath
                  }
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CountryLockNotice({
  courseSlug,
  purchaseCountry,
  currentCountry,
}: {
  courseSlug: string;
  purchaseCountry: string;
  currentCountry: string;
}) {
  return (
    <>
      <ShieldAlert className="mx-auto mb-4 size-12 text-amber-500" />
      <h2 className="mb-3 text-xl font-semibold">Country Lock</h2>
      <p className="mb-4 text-muted-foreground">
        You bought this course at a Purchasing-Power Price in{" "}
        <strong>{countryName(purchaseCountry)}</strong>, but you're currently in{" "}
        <strong>{countryName(currentCountry)}</strong>.
      </p>
      <p className="mb-6 text-sm text-muted-foreground">
        A course bought at a Purchasing-Power Price only works from the country
        it was bought in. This helps keep courses affordable for students in
        lower-income regions.
      </p>
      <Link to={`/courses/${courseSlug}`}>
        <Button variant="outline">
          <MapPin className="mr-2 size-4" />
          Back to Course
        </Button>
      </Link>
    </>
  );
}

function BuyLessonNotice({
  courseTitle,
  href,
}: {
  courseTitle: string;
  href: string;
}) {
  return (
    <>
      <h2 className="mb-3 text-xl font-semibold">
        Buy this course to watch this lesson
      </h2>
      <p className="mb-6 text-muted-foreground">
        This lesson is part of <strong>{courseTitle}</strong>. Enroll to get the
        full lesson, its video and every other lesson in the course.
      </p>
      <Link to={href}>
        <Button size="lg">Buy the course</Button>
      </Link>
    </>
  );
}

function LessonBreadcrumb({
  course,
  mod,
  lessonTitle,
}: {
  course: { title: string; slug: string };
  mod: { id: number; title: string };
  lessonTitle: string;
}) {
  return (
    <nav className="mb-6 text-sm text-muted-foreground">
      <Link to="/courses" className="hover:text-foreground">
        Courses
      </Link>
      <span className="mx-2">/</span>
      <Link to={`/courses/${course.slug}`} className="hover:text-foreground">
        {course.title}
      </Link>
      <span className="mx-2">/</span>
      <Link
        to={`/courses/${course.slug}/${mod.id}`}
        className="hover:text-foreground"
      >
        {mod.title}
      </Link>
      <span className="mx-2">/</span>
      <span className="text-foreground">{lessonTitle}</span>
    </nav>
  );
}

type FullLessonData = {
  course: { id: number; title: string; slug: string };
  curriculum: ComponentProps<typeof CurriculumSidebar>["curriculum"];
  module: { id: number; title: string };
  lesson: {
    id: number;
    title: string;
    videoUrl: string | null;
    durationMinutes: number | null;
    githubRepoUrl: string | null;
  };
  contentHtml: string | null;
  lessonStatus: string | null;
  enrolled: boolean;
  currentUserId: number | null;
  prevLesson: { id: number; title: string } | null;
  nextLesson: { id: number; title: string } | null;
  quiz: ComponentProps<typeof QuizSection>["quiz"] | null;
  bestAttempt: { score: number; passed: boolean } | null;
  lastWatchPosition: number;
  watchProgress: number;
  lessonProgressMap: Record<number, string>;
  comments: ComponentProps<typeof CommentThread>["comments"];
  canModerate: boolean;
  instructorName: string;
  bookmarked: boolean;
  note: { body: string; updatedAt: string } | null;
};

export function FullLesson({ data }: { data: FullLessonData }) {
  const session = useLessonSession(data);

  return (
    <div className="flex">
      <CurriculumSidebar
        course={data.course}
        curriculum={data.curriculum}
        currentLessonId={data.lesson.id}
        lessonProgressMap={data.lessonProgressMap}
        enrolled={data.enrolled}
      />
      <div className="flex-1 p-6 lg:p-8">
        <LessonBreadcrumb
          course={data.course}
          mod={data.module}
          lessonTitle={data.lesson.title}
        />
        <LessonColumn data={data} session={session} />
      </div>
    </div>
  );
}

function useLessonSession(data: FullLessonData) {
  const { lesson, lessonStatus, nextLesson, course } = data;
  const [autoplay, toggleAutoplay] = useAutoplay();
  const fetcher = useFetcher({ key: `mark-complete-${lesson.id}` });
  const quizFetcher = useFetcher({ key: `quiz-${lesson.id}` });
  const navigate = useNavigate();
  const isMarking =
    fetcher.state !== "idle" &&
    fetcher.formData?.get("intent") === "mark-complete";
  const justCompleted = fetcher.data?.success;
  const isCompleted =
    lessonStatus === LessonProgressStatus.Completed || justCompleted;

  useEffect(() => {
    if (justCompleted && nextLesson) {
      navigate(`/courses/${course.slug}/lessons/${nextLesson.id}`);
    }
  }, [justCompleted, nextLesson, course.slug, navigate]);

  return {
    autoplay,
    toggleAutoplay,
    fetcher,
    quizFetcher,
    isMarking,
    isCompleted,
    quizResult: quizFetcher.data?.quizResult ?? null,
    isSubmittingQuiz: quizFetcher.state !== "idle",
  };
}

type LessonSession = ReturnType<typeof useLessonSession>;

function LessonColumn({
  data,
  session,
}: {
  data: FullLessonData;
  session: LessonSession;
}) {
  const { course, lesson, enrolled, currentUserId, quiz, bestAttempt } = data;

  return (
    <div className="mx-auto max-w-4xl">
      <LessonHeading data={data} />
      <LessonVideo data={data} session={session} />
      <LessonProse
        contentHtml={data.contentHtml}
        hasVideo={!!lesson.videoUrl}
      />
      {quiz && enrolled && currentUserId && (
        <QuizSection
          quiz={quiz}
          bestAttempt={bestAttempt}
          quizResult={session.quizResult}
          quizFetcher={session.quizFetcher}
          isSubmitting={session.isSubmittingQuiz}
        />
      )}
      {enrolled && currentUserId && (
        <LessonCompletion
          courseSlug={course.slug}
          nextLesson={data.nextLesson}
          isCompleted={session.isCompleted}
          isMarking={session.isMarking}
          fetcher={session.fetcher}
        />
      )}
      <LessonConversation data={data} />
      <LessonPager
        course={course}
        prevLesson={data.prevLesson}
        nextLesson={data.nextLesson}
      />
    </div>
  );
}

function LessonHeading({ data }: { data: FullLessonData }) {
  const { lesson, currentUserId, bookmarked } = data;

  return (
    <>
      <div className="mb-2 flex items-start justify-between gap-3">
        <h1 className="text-3xl font-bold">{lesson.title}</h1>
        {currentUserId && <BookmarkToggle bookmarked={bookmarked} />}
      </div>
      <div className="mb-6 flex items-center gap-3">
        {lesson.durationMinutes && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="size-4" />
            {formatDuration(lesson.durationMinutes, true, false, false)}
          </div>
        )}
        {lesson.githubRepoUrl && (
          <a
            href={lesson.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="sm">
              <Github className="mr-1.5 size-4" />
              Open Code
            </Button>
          </a>
        )}
      </div>
    </>
  );
}

function LessonVideo({
  data,
  session,
}: {
  data: FullLessonData;
  session: LessonSession;
}) {
  const { lesson, enrolled, currentUserId, lastWatchPosition, watchProgress } =
    data;
  if (!lesson.videoUrl) return null;

  return (
    <YouTubePlayer
      videoUrl={lesson.videoUrl}
      lessonId={lesson.id}
      title={lesson.title}
      startPosition={lastWatchPosition}
      durationMinutes={lesson.durationMinutes}
      watchProgress={watchProgress}
      trackingEnabled={enrolled && !!currentUserId}
      autoplay={session.autoplay}
      onToggleAutoplay={session.toggleAutoplay}
    />
  );
}

function LessonProse({
  contentHtml,
  hasVideo,
}: {
  contentHtml: string | null;
  hasVideo: boolean;
}) {
  if (contentHtml) {
    return (
      <div
        className="prose prose-neutral dark:prose-invert mb-8 max-w-none"
        // oxlint-disable-next-line react/no-danger -- the instructor wrote this Markdown
        dangerouslySetInnerHTML={{ __html: contentHtml }}
      />
    );
  }
  if (hasVideo) return null;

  return (
    <Card className="mb-8">
      <CardContent className="py-12 text-center text-muted-foreground">
        No content has been added to this lesson yet.
      </CardContent>
    </Card>
  );
}

function LessonConversation({ data }: { data: FullLessonData }) {
  if (data.currentUserId) {
    return (
      <LessonDesk
        key={data.lesson.id}
        note={data.note}
        comments={data.comments}
        currentUserId={data.currentUserId}
        canModerate={data.canModerate}
        instructorName={data.instructorName}
      />
    );
  }

  return (
    <CommentThread
      comments={data.comments}
      currentUserId={data.currentUserId}
      canModerate={data.canModerate}
      canPost
      instructorName={data.instructorName}
    />
  );
}

function BookmarkToggle({ bookmarked }: { bookmarked: boolean }) {
  const fetcher = useFetcher<{ ok: boolean }>();
  const isSaving = fetcher.state !== "idle";

  return (
    <fetcher.Form method="post">
      <input type="hidden" name="intent" value="toggle-bookmark" />
      <Button type="submit" variant="outline" size="sm" disabled={isSaving}>
        {bookmarked ? (
          <BookmarkCheck className="mr-1.5 size-4" />
        ) : (
          <Bookmark className="mr-1.5 size-4" />
        )}
        {bookmarked ? "Bookmarked" : "Bookmark"}
      </Button>
    </fetcher.Form>
  );
}
