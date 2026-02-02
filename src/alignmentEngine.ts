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
  const X = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)); // Gaps en A
  const Y = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)); // Gaps en B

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
  }

  let maxScore = 0;
  let maxI = 0, maxJ = 0;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const charA = seqA[i - 1];
      const charB = seqB[j - 1];
      const matchScore = matrix[charA]?.[charB] ?? -4;

      M[i][j] = Math.max(M[i - 1][j - 1], X[i - 1][j - 1], Y[i - 1][j - 1]) + matchScore;
      X[i][j] = Math.max(M[i - 1][j] - gapOpen, X[i - 1][j] - gapExtend);
      Y[i][j] = Math.max(M[i][j - 1] - gapOpen, Y[i][j - 1] - gapExtend);

      if (type === 'local') {
        M[i][j] = Math.max(0, M[i][j]);
        X[i][j] = Math.max(0, X[i][j]);
        Y[i][j] = Math.max(0, Y[i][j]);
        if (M[i][j] >= maxScore) {
          maxScore = M[i][j];
          maxI = i; maxJ = j;
        }
      }
    }
  }

  let resA = '', resB = '';
  let currI = type === 'global' ? n : maxI;
  let currJ = type === 'global' ? m : maxJ;

  while (currI > 0 || currJ > 0) {
    if (type === 'local' && M[currI][currJ] <= 0) break;

    const score = Math.max(M[currI][currJ], X[currI][currJ], Y[currI][currJ]);

    if (currI > 0 && currJ > 0 && score === M[currI][currJ]) {
      resA = seqA[currI - 1] + resA;
      resB = seqB[currJ - 1] + resB;
      currI--; currJ--;
    } else if (currI > 0 && score === X[currI][currJ]) {
      resA = seqA[currI - 1] + resA;
      resB = '-' + resB;
      currI--;
    } else {
      resA = '-' + resA;
      resB = seqB[currJ - 1] + resB;
      currJ--;
    }
  }

  return {
    alignedA: resA,
    alignedB: resB,
    score: type === 'global' ? Math.max(M[n][m], X[n][m], Y[n][m]) : maxScore
  };
}