import * as fc from 'fast-check';

export const GRAINE = 20270101;

fc.configureGlobal({ seed: GRAINE, numRuns: 200 });
