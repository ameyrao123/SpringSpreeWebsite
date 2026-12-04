export function csvCell(input) {
  let value = String(input ?? '');
  // Prefix before quoting, including leading whitespace/control characters.
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value)) value = `'${value}`;
  return `"${value.replaceAll('"', '""')}"`;
}
export const csvRows = rows => '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
