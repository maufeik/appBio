export type SubstitutionMatrix = {
  [key: string]: { [key: string]: number };
};


function parseNCBIMatrix(text: string): SubstitutionMatrix {
  const lines = text.split('\n');
  const matrix: SubstitutionMatrix = {};

  const dataLines = lines.filter(line => line.trim() !== '' && !line.startsWith('#'));
  
  if (dataLines.length === 0) return {};

  const aminoAcids = dataLines[0].trim().split(/\s+/);

  for (let i = 1; i < dataLines.length; i++) {
    const parts = dataLines[i].trim().split(/\s+/);
    const rowChar = parts[0];
    const scores = parts.slice(1);
    
    matrix[rowChar] = {};
    aminoAcids.forEach((colChar, index) => {
      matrix[rowChar][colChar] = parseInt(scores[index], 10);
    });
  }
  return matrix;
}

const BLOSUM62_TEXT = `
   A  R  N  D  C  Q  E  G  H  I  L  K  M  F  P  S  T  W  Y  V  B  Z  X  *
A  4 -1 -2 -2  0 -1 -1  0 -2 -1 -1 -1 -1 -2 -1  1  0 -3 -2  0 -2 -1  0 -4
R -1  5  0 -2 -3  1  0 -2  0 -3 -2  2 -1 -3 -2 -1 -1 -3 -2 -3 -1  0 -1 -4
N -2  0  6  1 -3  0  0  0  1 -3 -3  0 -2 -3 -2  1  0 -4 -2 -3  3  0 -1 -4
D -2 -2  1  6 -4  0  2 -1 -1 -3 -4 -1 -3 -3 -1  0 -1 -4 -3 -3  4  1 -1 -4
C  0 -3 -3 -4  9 -3 -4 -3 -3 -1 -1 -3 -1 -2 -3 -1 -1 -2 -2 -1 -3 -3 -2 -4
Q -1  1  0  0 -3  5  2 -2  1 -3 -2  1  0 -3 -1  0 -1 -2 -1 -2  0  3 -1 -4
E -1  0  0  2 -4  2  5 -2  0 -3 -3  1 -2 -3 -1  0 -1 -3 -2 -2  1  4 -1 -4
G  0 -2  0 -1 -3 -2 -2  6 -2 -4 -4 -2 -3 -3 -2  0 -2 -2 -3 -3 -1 -2 -1 -4
H -2  0  1 -1 -3  1  0 -2  8 -3 -3 -1 -2 -1 -2 -1 -2 -2  2 -3  0  0 -1 -4
I -1 -3 -3 -3 -1 -3 -3 -4 -3  4  2 -3  1  0 -3 -2 -1 -3 -1  3 -3 -3 -1 -4
L -1 -2 -3 -4 -1 -2 -3 -4 -3  2  4 -2  2  0 -3 -2 -1 -2 -1  1 -4 -3 -1 -4
K -1  2  0 -1 -3  1  1 -2 -1 -3 -2  5 -1 -3 -1  0 -1 -3 -2 -2  0  1 -1 -4
M -1 -1 -2 -3 -1  0 -2 -3 -2  1  2 -1  5  0 -2 -1 -1 -1 -1  1 -3 -1 -1 -4
F -2 -3 -3 -3 -2 -3 -3 -3 -1  0  0 -3  0  6 -4 -2 -2  1  3 -1 -3 -3 -1 -4
P -1 -2 -2 -1 -3 -1 -1 -2 -2 -3 -3 -1 -2 -4  7 -1 -1 -4 -3 -2 -2 -1 -2 -4
S  1 -1  1  0 -1  0  0  0 -1 -2 -2  0 -1 -2 -1  4  1 -3 -2 -2  0  0  0 -4
T  0 -1  0 -1 -1 -1 -1 -2 -2 -1 -1 -1 -1 -2 -1  1  5 -2 -2  0 -1 -1  0 -4
W -3 -3 -4 -4 -2 -2 -3 -2 -2 -2 -2 -3 -1  1 -4 -3 -2 11  2 -3 -4 -3 -2 -4
Y -2 -2 -2 -3 -2 -1 -2 -3  2 -1 -1 -2 -1  3 -3 -2 -2  2  7 -1 -3 -2 -1 -4
V  0 -3 -3 -3 -1 -2 -2 -3 -3  3  1 -2  1 -1 -2 -2  0 -3 -1  4 -3 -2 -1 -4
B -2 -1  3  4 -3  0  1 -1  0 -3 -4  0 -3 -3 -2  0 -1 -4 -3 -3  4  1 -1 -4
Z -1  0  0  1 -3  3  4 -2  0 -3 -3  1 -1 -3 -1  0 -1 -3 -2 -2  1  4 -1 -4
X  0 -1 -1 -1 -2 -1 -1 -1 -1 -1 -1 -1 -1 -1 -2  0  0 -2 -1 -1 -1 -1 -1 -4
* -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4 -4  1
`;

const rawMatricesFiles = import.meta.glob('../assets/matricesNcbi/*', {
  query: '?raw', 
  import: 'default', 
  eager: true 
});

export const matrices: { [key: string]: SubstitutionMatrix } = {
  "BLOSUM62": parseNCBIMatrix(BLOSUM62_TEXT),
};

for (const path in rawMatricesFiles) {
  const fileName = path.split('/').pop() || path;
  const content = rawMatricesFiles[path] as string;
  
  matrices[fileName] = parseNCBIMatrix(content);
}

export const defaultGapValues: { [key: string]: { open: number; extend: number } } = {
  "BLOSUM62": { open: 11, extend: 1 },
  "BLOSUM45": { open: 15, extend: 2 },
  "BLOSUM50": { open: 13, extend: 2 },
  "BLOSUM80": { open: 10, extend: 1 },
  "PAM250": { open: 14, extend: 2 },
  "PAM70": { open: 10, extend: 1 },
  "PAM30": { open: 9, extend: 1 },
  "default": { open: 11, extend: 1 }
};