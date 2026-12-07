import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import {
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";

type QuizQuestion = {
  id: number;
  questionText: string;
  questionType: string;
  position: number;
  options: Array<{ id: number; optionText: string }>;
};

type Quiz = {
  id: number;
  title: string;
  passingScore: number;
  questions: QuizQuestion[];
};

type QuestionGrade = {
  questionId: number;
  correct: boolean;
  selectedOptionId: number | null;
  correctOptionId: number | null;
};

type QuizGrade = {
  attemptId: number;
  score: number;
  passed: boolean;
  grade: string;
  totalCorrect: number;
  totalQuestions: number;
  questionResults: QuestionGrade[];
};

type QuizSectionProps = {
  quiz: Quiz;
  bestAttempt: { score: number; passed: boolean } | null;
  quizResult: QuizGrade | null;
  quizFetcher: ReturnType<typeof useFetcher>;
  isSubmitting: boolean;
};

export function QuizSection({
  quiz,
  bestAttempt,
  quizResult,
  quizFetcher,
  isSubmitting,
}: QuizSectionProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, number>
  >({});
  const [showQuiz, setShowQuiz] = useState(!bestAttempt?.passed);
  const [retaking, setRetaking] = useState(false);
  useQuizResultToast(quizResult, retaking);

  if (quizResult && !retaking) {
    return (
      <QuizResultCard
        quiz={quiz}
        quizResult={quizResult}
        onRetake={() => {
          setSelectedAnswers({});
          setRetaking(true);
        }}
      />
    );
  }

  if (!showQuiz && bestAttempt?.passed) {
    return (
      <PassedQuizSummary
        title={quiz.title}
        score={bestAttempt.score}
        onRetake={() => setShowQuiz(true)}
      />
    );
  }

  return (
    <QuizInProgress
      quiz={quiz}
      quizFetcher={quizFetcher}
      isSubmitting={isSubmitting}
      selectedAnswers={selectedAnswers}
      setSelectedAnswers={setSelectedAnswers}
      onSubmit={() => setRetaking(false)}
    />
  );
}

type AnswerState = Record<number, number>;

function QuizInProgress({
  quiz,
  quizFetcher,
  isSubmitting,
  selectedAnswers,
  setSelectedAnswers,
  onSubmit,
}: {
  quiz: Quiz;
  quizFetcher: ReturnType<typeof useFetcher>;
  isSubmitting: boolean;
  selectedAnswers: AnswerState;
  setSelectedAnswers: Dispatch<SetStateAction<AnswerState>>;
  onSubmit: () => void;
}) {
  const allAnswered = quiz.questions.every(
    (question) => selectedAnswers[question.id] !== undefined
  );

  return (
    <QuizForm
      quiz={quiz}
      quizFetcher={quizFetcher}
      selectedAnswers={selectedAnswers}
      onSelect={(questionId, optionId) =>
        setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionId }))
      }
      allAnswered={allAnswered}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
    />
  );
}

function useQuizResultToast(quizResult: QuizGrade | null, retaking: boolean) {
  useEffect(() => {
    if (!quizResult || retaking) return;
    const percent = Math.round(quizResult.score * 100);
    if (quizResult.passed) toast.success(`Quiz passed! Score: ${percent}%`);
    else toast.error(`Quiz not passed. Score: ${percent}%`);
  }, [quizResult, retaking]);
}

function QuizResultCard({
  quiz,
  quizResult,
  onRetake,
}: {
  quiz: Quiz;
  quizResult: QuizGrade;
  onRetake: () => void;
}) {
  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <QuizHeading title={quiz.title} />
        <GradeBanner quizResult={quizResult} />
        <div className="space-y-4">
          {quiz.questions.map((question, index) => (
            <GradedQuestion
              key={question.id}
              index={index}
              question={question}
              result={quizResult.questionResults.find(
                (grade) => grade.questionId === question.id
              )}
            />
          ))}
        </div>
        {!quizResult.passed && (
          <div className="mt-6">
            <Button variant="outline" onClick={onRetake}>
              <RotateCcw className="mr-2 size-4" />
              Retake Quiz
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function QuizHeading({ title }: { title: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <HelpCircle className="size-5 text-primary" />
      <h2 className="text-xl font-semibold">{title}</h2>
    </div>
  );
}

function GradeBanner({ quizResult }: { quizResult: QuizGrade }) {
  const passed = quizResult.passed;
  return (
    <div
      className={`mb-6 rounded-lg p-4 ${passed ? "bg-green-50 dark:bg-green-950" : "bg-red-50 dark:bg-red-950"}`}
    >
      <div className="flex items-center gap-3">
        {passed ? (
          <Trophy className="size-8 text-green-600" />
        ) : (
          <XCircle className="size-8 text-red-600" />
        )}
        <div>
          <p
            className={`text-lg font-semibold ${passed ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}
          >
            {passed ? "You passed!" : "Not quite — try again!"}
          </p>
          <p className="text-sm text-muted-foreground">
            Score: {quizResult.totalCorrect}/{quizResult.totalQuestions} (
            {Math.round(quizResult.score * 100)}%) — Grade: {quizResult.grade}
          </p>
        </div>
      </div>
    </div>
  );
}

function GradedQuestion({
  index,
  question,
  result,
}: {
  index: number;
  question: QuizQuestion;
  result: QuestionGrade | undefined;
}) {
  return (
    <div className="rounded-lg border p-4">
      <div className="mb-2 flex items-start gap-2">
        {result?.correct ? (
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-green-600" />
        ) : (
          <XCircle className="mt-0.5 size-5 shrink-0 text-red-600" />
        )}
        <p className="font-medium">
          {index + 1}. {question.questionText}
        </p>
      </div>
      <div className="ml-7 space-y-1">
        {question.options.map((option) => (
          <GradedOption key={option.id} option={option} result={result} />
        ))}
      </div>
    </div>
  );
}

function GradedOption({
  option,
  result,
}: {
  option: { id: number; optionText: string };
  result: QuestionGrade | undefined;
}) {
  const isSelected = result?.selectedOptionId === option.id;
  const isCorrect = result?.correctOptionId === option.id;
  let className = "text-sm";
  if (isCorrect) {
    className += " font-medium text-green-700 dark:text-green-400";
  } else if (isSelected && !result?.correct) {
    className += " text-red-600 dark:text-red-400 line-through";
  }

  return (
    <p className={className}>
      {isCorrect ? "✓ " : isSelected ? "✗ " : "  "}
      {option.optionText}
    </p>
  );
}

function PassedQuizSummary({
  title,
  score,
  onRetake,
}: {
  title: string;
  score: number;
  onRetake: () => void;
}) {
  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="size-5 text-green-600" />
            <span className="font-medium">{title}</span>
            <span className="text-sm text-muted-foreground">
              — Best score: {Math.round(score * 100)}%
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={onRetake}>
            <RotateCcw className="mr-2 size-4" />
            Retake
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function QuizForm({
  quiz,
  quizFetcher,
  selectedAnswers,
  onSelect,
  allAnswered,
  isSubmitting,
  onSubmit,
}: {
  quiz: Quiz;
  quizFetcher: ReturnType<typeof useFetcher>;
  selectedAnswers: Record<number, number>;
  onSelect: (questionId: number, optionId: number) => void;
  allAnswered: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
}) {
  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <QuizHeading title={quiz.title} />
        <p className="mb-6 text-sm text-muted-foreground">
          Answer all questions and submit. Passing score:{" "}
          {Math.round(quiz.passingScore * 100)}%.
        </p>
        <quizFetcher.Form method="post" onSubmit={onSubmit}>
          <input type="hidden" name="intent" value="submit-quiz" />
          <input type="hidden" name="quizId" value={quiz.id} />
          <div className="space-y-6">
            {quiz.questions.map((question, index) => (
              <QuizQuestionFields
                key={question.id}
                index={index}
                question={question}
                selectedOptionId={selectedAnswers[question.id]}
                onSelect={onSelect}
              />
            ))}
          </div>
          <QuizSubmit allAnswered={allAnswered} isSubmitting={isSubmitting} />
        </quizFetcher.Form>
      </CardContent>
    </Card>
  );
}

function QuizSubmit({
  allAnswered,
  isSubmitting,
}: {
  allAnswered: boolean;
  isSubmitting: boolean;
}) {
  return (
    <div className="mt-6">
      <Button type="submit" disabled={!allAnswered || isSubmitting}>
        {isSubmitting ? "Submitting..." : "Submit Quiz"}
      </Button>
      {!allAnswered && (
        <p className="mt-2 text-sm text-muted-foreground">
          Please answer all questions before submitting.
        </p>
      )}
    </div>
  );
}

function QuizQuestionFields({
  index,
  question,
  selectedOptionId,
  onSelect,
}: {
  index: number;
  question: QuizQuestion;
  selectedOptionId: number | undefined;
  onSelect: (questionId: number, optionId: number) => void;
}) {
  return (
    <div className="rounded-lg border p-4">
      <p className="mb-3 font-medium">
        {index + 1}. {question.questionText}
      </p>
      <div className="space-y-2">
        {question.options.map((option) => (
          <label
            key={option.id}
            className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 hover:bg-muted"
          >
            <input
              type="radio"
              name={`question-${question.id}`}
              value={option.id}
              checked={selectedOptionId === option.id}
              onChange={() => onSelect(question.id, option.id)}
              className="size-4 accent-primary"
            />
            <span className="text-sm">{option.optionText}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
