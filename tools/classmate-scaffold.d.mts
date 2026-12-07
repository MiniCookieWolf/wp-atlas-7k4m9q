export const SNAKE_CASE_ID: RegExp;

export interface ScaffoldOptions {
  id: string;
  displayName: string;
  species: string;
  personality?: string;
}

export function validateNewClassmateOpts(opts: Partial<ScaffoldOptions>): string[];

export function buildClassmateFiles(opts: ScaffoldOptions): {
  listEntry: unknown;
  config: unknown;
  anatomy: unknown;
  dialogue: unknown;
  minimapSvg: string;
};
