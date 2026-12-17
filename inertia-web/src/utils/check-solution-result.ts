import { CheckSolutionResult } from 'inertia-core';

export const CHECK_SOLUTION_RESULTS = {
  NotASolution: 'NotASolution',
  InferiorSolution: 'InferiorSolution',
  ComparableSolution: 'ComparableSolution',
  SuperiorSolution: 'SuperiorSolution',
} as const satisfies { [K in CheckSolutionResult]: K };
