import type { SubstitutionMatrix } from './matrices';

interface AlignmentResult {
  alignedA: string;
  alignedB: string;
  score: number;
}

export function performAlignment(
  seqA: string,
  seqB: string,
  type: 'global' | 'local',
  matrix: SubstitutionMatrix,
  gapOpen: number,
  gapExtend: number
): AlignmentResult {
  const n = seqA.length;
  const m = seqB.length;

  const M = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const X = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const Y = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));

  const NEG_INF = -1e9;

  if (type === 'global') {
    for (let i = 1; i <= n; i++) {
      M[i][0] = NEG_INF;
      X[i][0] = -(gapOpen + (i - 1) * gapExtend);
      Y[i][0] = NEG_INF;
    }
    for (let j = 1; j <= m; j++) {
      M[0][j] = NEG_INF;
      X[0][j] = NEG_INF;
      Y[0][j] = -(gapOpen + (j - 1) * gapExtend);
    }
    M[0][0] = 0;
  } else {
    for (let i = 0; i <= n; i++) { M[i][0] = 0; X[i][0] = 0; Y[i][0] = 0; }
    for (let j = 0; j <= m; j++) { M[0][j] = 0; X[0][j] = 0; Y[0][j] = 0; }
  }

  let maxScore = -Infinity;
  let maxI = 0, maxJ = 0;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const matchScore = matrix[seqA[i - 1]]?.[seqB[j - 1]] ?? -4;

      M[i][j] = Math.max(M[i - 1][j - 1], X[i - 1][j - 1], Y[i - 1][j - 1]) + matchScore;
      X[i][j] = Math.max(M[i - 1][j] - gapOpen, X[i - 1][j] - gapExtend);
      Y[i][j] = Math.max(M[i][j - 1] - gapOpen, Y[i][j - 1] - gapExtend);

      if (type === 'local') {
        M[i][j] = Math.max(0, M[i][j]);
        X[i][j] = Math.max(0, X[i][j]);
        Y[i][j] = Math.max(0, Y[i][j]);
        if (M[i][j] >= maxScore) {
          maxScore = M[i][j]; maxI = i; maxJ = j;
        }
      }
    }
  }

  let resA = '', resB = '';
  let currI = type === 'global' ? n : maxI;
  let currJ = type === 'global' ? m : maxJ;

  let state: 'M' | 'X' | 'Y';
  const sM = M[currI][currJ];
  const sX = X[currI][currJ];
  const sY = Y[currI][currJ];
  const totalScore = Math.max(sM, sX, sY);

  if (totalScore === sM) state = 'M';
  else if (totalScore === sX) state = 'X';
  else state = 'Y';

  while (currI > 0 || currJ > 0) {
    if (type === 'local' && Math.max(M[currI][currJ], X[currI][currJ], Y[currI][currJ]) <= 0) break;

    if (state === 'M') {
      resA = seqA[currI - 1] + resA;
      resB = seqB[currJ - 1] + resB;
      currI--; currJ--;
      if (currI === 0 && currJ === 0) break;
      const bestPrev = Math.max(M[currI][currJ], X[currI][currJ], Y[currI][currJ]);
      if (bestPrev === M[currI][currJ]) state = 'M';
      else if (bestPrev === X[currI][currJ]) state = 'X';
      else state = 'Y';
    } else if (state === 'X') {
      resA = seqA[currI - 1] + resA;
      resB = '-' + resB;
      currI--;
      if (currI > 0 && X[currI + 1][currJ] === M[currI][currJ] - gapOpen) state = 'M';
    } else {
      resA = '-' + resA;
      resB = seqB[currJ - 1] + resB;
      currJ--;
      if (currJ > 0 && Y[currI][currJ + 1] === M[currI][currJ] - gapOpen) state = 'M';
    }
  }

  return {
    alignedA: resA,
    alignedB: resB,
    score: type === 'global' ? totalScore : maxScore
  };
}