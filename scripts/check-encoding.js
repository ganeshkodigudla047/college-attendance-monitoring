const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const skippedDirectories = new Set(['.git', 'node_modules', '.firebase', '.next', 'dist', 'build']);
const textExtensions = new Set([
  '.css', '.csv', '.html', '.js', '.json', '.md', '.rules', '.svg', '.toml', '.txt', '.xml', '.yaml', '.yml'
]);
const suspiciousPatterns = [
  /\u00f0\u0178/g, // Common emoji bytes decoded as Windows-1252
  /\u00e2\u0153/g, // Common checkmark bytes decoded as Windows-1252
  /\u00e2\u20ac/g, // Common punctuation bytes decoded as Windows-1252
  /\u00ef\u00bf\u00bd/g, // Replacement-character mojibake
  /\u00c3[\u0080-\u00bf]/g, // Ã followed by a UTF-8 continuation byte
  /\u00c2[\u0080-\u00bf]/g, // Â followed by a UTF-8 continuation byte
  /\ufffd/g // Unicode replacement character
];

let checkedFiles = 0;
let errors = 0;

function report(file, line, message) {
  errors += 1;
  console.error(`${path.relative(root, file)}:${line}: ${message}`);
}

function inspect(file) {
  const bytes = fs.readFileSync(file);
  let source;
  try {
    source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    report(file, 1, 'file is not valid UTF-8');
    return;
  }

  checkedFiles += 1;
  const lines = source.split(/\r\n|\r|\n/);
  lines.forEach((line, index) => {
    for (const pattern of suspiciousPatterns) {
      pattern.lastIndex = 0;
      const match = pattern.exec(line);
      if (match) {
        report(file, index + 1, `possible encoding corruption: ${JSON.stringify(match[0])}`);
        break;
      }
    }
  });

  if (path.extname(file).toLowerCase() === '.html' && !/<meta\s+charset\s*=\s*["']?utf-8\b/i.test(source)) {
    report(file, 1, 'HTML document is missing a UTF-8 charset declaration');
  }
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!skippedDirectories.has(entry.name)) walk(file);
      continue;
    }
    if (textExtensions.has(path.extname(entry.name).toLowerCase())) inspect(file);
  }
}

walk(root);

if (errors) {
  console.error(`Encoding check failed: ${errors} issue(s) across ${checkedFiles} text file(s).`);
  process.exitCode = 1;
} else {
  console.log(`Encoding check passed for ${checkedFiles} UTF-8 text file(s); no mojibake markers found.`);
}
