import { and, eq } from "drizzle-orm";
import { db } from "~/db";
import {
  quizAnswers,
  quizAttempts,
  quizOptions,
  quizQuestions,
  quizzes,
} from "~/db/schema";

export function calculateGrade(score: number): string {
  if (score >= 0.9) return "A";
  if (score >= 0.8) return "B";
  if (score >= 0.7) return "C";
  if (score >= 0.6) return "D";
  return "F";
}

export type QuestionResult = {
  questionId: number;
  correct: boolean;
  selectedOptionId: number | null;
  correctOptionId: number | null;
};

function correctOptionIdFor(
  questionId: number,
  questionType: string
): number | null {
  if (questionType === "multiple_choice") {
    const opts = db
      .select()
      .from(quizOptions)
      .where(eq(quizOptions.questionId, questionId))
      .all();
    const correctOpt = opts.find((option) => option.isCorrect === true);
    return correctOpt ? correctOpt.id : null;
  }

  if (questionType === "true_false") {
    const correctOpt = db
      .select()
      .from(quizOptions)
      .where(
        and(
          eq(quizOptions.questionId, questionId),
          eq(quizOptions.isCorrect, true)
        )
      )
      .get();
    return correctOpt ? correctOpt.id : null;
  }

  return null;
}

function gradeQuestion(
  question: { id: number; questionType: string },
  selected: number | undefined
): QuestionResult {
  if (!selected) {
    return {
      questionId: question.id,
      correct: false,
      selectedOptionId: null,
      correctOptionId: null,
    };
  }

  const correctOptionId = correctOptionIdFor(
    question.id,
    question.questionType
  );
  return {
    questionId: question.id,
    correct: selected === correctOptionId,
    selectedOptionId: selected,
    correctOptionId,
  };
}

function storeQuizAnswers(
  attemptId: number,
  questionResults: QuestionResult[]
) {
  for (const result of questionResults) {
    if (result.selectedOptionId === null) continue;
    db.insert(quizAnswers)
      .values({
        attemptId,
        questionId: result.questionId,
        selectedOptionId: result.selectedOptionId,
      })
      .run();
  }
}

function tallyAndStore(input: {
  userId: number;
  quizId: number;
  questions: { id: number; questionType: string }[];
  selectedAnswers: Record<number, number>;
}) {
  let correct = 0;
  const questionResults: QuestionResult[] = [];
  for (const question of input.questions) {
    const result = gradeQuestion(question, input.selectedAnswers[question.id]);
    if (result.correct) correct++;
    questionResults.push(result);
  }

  const total = input.questions.length;
  const scoreValue = total > 0 ? correct / total : 0;
  const passed = scoreValue > 0.7;
  const attempt = db
    .insert(quizAttempts)
    .values({
      userId: input.userId,
      quizId: input.quizId,
      score: scoreValue,
      passed,
    })
    .returning()
    .get();

  storeQuizAnswers(attempt.id, questionResults);
  return {
    attemptId: attempt.id,
    score: scoreValue,
    passed,
    grade: calculateGrade(scoreValue),
    totalCorrect: correct,
    totalQuestions: total,
    questionResults,
  };
}

export function computeResult(
  userId: number,
  quizId: number,
  selectedAnswers: Record<number, number>
) {
  try {
    const quiz = db.select().from(quizzes).where(eq(quizzes.id, quizId)).get();
    if (!quiz) {
      console.error("quiz not found");
      return null;
    }

    const questions = db
      .select()
      .from(quizQuestions)
      .where(eq(quizQuestions.quizId, quizId))
      .orderBy(quizQuestions.position)
      .all();

    return tallyAndStore({ userId, quizId, questions, selectedAnswers });
  } catch (error) {
    console.error(error);
    return null;
  }
}
