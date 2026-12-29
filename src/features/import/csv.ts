/**
 * Reads comma-separated text as described in RFC 4180: fields may be in double
 * quotes, and then contain commas, line breaks and doubled quotes. Returns null
 * if a quote is never closed, because the rows after it cannot be trusted.
 */
export function parseCsv(text: string): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let isQuoted = false;

  const endRow = () => {
    row.push(field);
    // An empty line is not a row.
    if (row.length > 1 || field !== "") rows.push(row);
    row = [];
    field = "";
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (isQuoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else isQuoted = false;
    } else if (char === '"' && field === "") isQuoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") endRow();
    else if (char !== "\r" || text[i + 1] !== "\n") field += char;
  }
  if (isQuoted) return null;
  endRow();
  return rows;
}
