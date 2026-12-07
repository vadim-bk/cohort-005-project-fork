import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraft = {
  length: number;
  limit: number;
  overLimit: boolean;
  blank: boolean;
  canSave: boolean;
  counter: string;
};

export function noteDraft(body: string, limit = MAX_NOTE_LENGTH): NoteDraft {
  const length = body.length;
  const blank = body.trim().length === 0;
  const overLimit = length > limit;

  return {
    length,
    limit,
    overLimit,
    blank,
    canSave: !blank && !overLimit,
    counter: `${length.toLocaleString("en")} / ${limit.toLocaleString("en")}`,
  };
}
