import { and, eq, inArray } from "drizzle-orm";
import { data } from "react-router";
import { db } from "~/db";
import {
  QuestionType,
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

function correctOptionIds(questionIds: number[]): Map<number, number> {
  if (questionIds.length === 0) return new Map();

  const rows = db
    .select({
      id: quizOptions.id,
      questionId: quizOptions.questionId,
    })
    .from(quizOptions)
    .where(
      and(
        inArray(quizOptions.questionId, questionIds),
        eq(quizOptions.isCorrect, true)
      )
    )
    .all();

  const correctByQuestion = new Map<number, number>();
  for (const row of rows) {
    if (!correctByQuestion.has(row.questionId)) {
      correctByQuestion.set(row.questionId, row.id);
    }
  }
  return correctByQuestion;
}

function gradeQuestion(
  questionId: number,
  selected: number | undefined,
  correctOptionId: number | null
): QuestionResult {
  if (!selected) {
    return {
      questionId,
      correct: false,
      selectedOptionId: null,
      correctOptionId: null,
    };
  }

  return {
    questionId,
    correct: selected === correctOptionId,
    selectedOptionId: selected,
    correctOptionId,
  };
}

type GradedQuestion = { id: number; questionType: QuestionType };

function isGraded(questionType: QuestionType): boolean {
  return (
    questionType === QuestionType.MultipleChoice ||
    questionType === QuestionType.TrueFalse
  );
}

function scoreQuestions(
  questions: GradedQuestion[],
  selectedAnswers: Record<number, number>
): { correct: number; questionResults: QuestionResult[] } {
  const correctByQuestion = correctOptionIds(
    questions
      .filter((question) => isGraded(question.questionType))
      .map((question) => question.id)
  );

  let correct = 0;
  const questionResults: QuestionResult[] = [];
  for (const question of questions) {
    const result = gradeQuestion(
      question.id,
      selectedAnswers[question.id],
      correctByQuestion.get(question.id) ?? null
    );
    if (result.correct) correct++;
    questionResults.push(result);
  }
  return { correct, questionResults };
}

function storeAttempt(input: {
  userId: number;
  quizId: number;
  score: number;
  passed: boolean;
  questionResults: QuestionResult[];
}) {
  return db.transaction((tx) => {
    const inserted = tx
      .insert(quizAttempts)
      .values({
        userId: input.userId,
        quizId: input.quizId,
        score: input.score,
        passed: input.passed,
      })
      .returning()
      .get();

    const answers = input.questionResults.flatMap((result) =>
      result.selectedOptionId === null
        ? []
        : [
            {
              attemptId: inserted.id,
              questionId: result.questionId,
              selectedOptionId: result.selectedOptionId,
            },
          ]
    );
    if (answers.length > 0) {
      tx.insert(quizAnswers).values(answers).run();
    }
    return inserted;
  });
}

function tallyAndStore(input: {
  userId: number;
  quizId: number;
  passingScore: number;
  questions: GradedQuestion[];
  selectedAnswers: Record<number, number>;
}) {
  const { correct, questionResults } = scoreQuestions(
    input.questions,
    input.selectedAnswers
  );
  const total = input.questions.length;
  const scoreValue = total > 0 ? correct / total : 0;
  const passed = scoreValue >= input.passingScore;
  const attempt = storeAttempt({
    userId: input.userId,
    quizId: input.quizId,
    score: scoreValue,
    passed,
    questionResults,
  });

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
  const quiz = db.select().from(quizzes).where(eq(quizzes.id, quizId)).get();
  if (!quiz) {
    throw data("Quiz not found", { status: 404 });
  }

  const questions = db
    .select()
    .from(quizQuestions)
    .where(eq(quizQuestions.quizId, quizId))
    .orderBy(quizQuestions.position)
    .all();

  return tallyAndStore({
    userId,
    quizId,
    passingScore: quiz.passingScore,
    questions,
    selectedAnswers,
  });
}
