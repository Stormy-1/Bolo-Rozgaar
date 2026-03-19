/** 
 * f
 * Improved TSX → JSX / TS → JS conversion script v2
 * Much more careful handling of TypeScript patterns.
 */
import fs from 'fs';
import path from 'path';

const SRC = './src';
const DEST = './src';

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function destPath(srcFile) {
  const rel = path.relative(SRC, srcFile);
  const renamed = rel.replace(/\.tsx$/, '.jsx').replace(/\.ts$/, '.js');
  return path.join(DEST, renamed);
}

// ─── TypeScript stripping ────────────────────────────────────────────────────

function stripTS(code) {
  let c = code;

  // Step 1: Fix imports - `import * as X from 'y'` stays, fix `import * 'y'` broken ones
  // Update import extensions  .tsx→.jsx, .ts→.js
  c = c.replace(/(from\s+['"][^'"]+?)\.tsx(['"])/g, '$1.jsx$2');
  c = c.replace(/(from\s+['"][^'"]+?)\.ts(['"])/g, '$1.js$2');

  // Step 2: Remove import type statements entirely
  c = c.replace(/^import\s+type\s+\{[^}]*\}\s+from\s+['"][^'"]+['"]\s*;?\n?/gm, '');
  c = c.replace(/^import\s+type\s+\S+\s+from\s+['"][^'"]+['"]\s*;?\n?/gm, '');

  // Step 3: Remove `type` keyword from named imports: { type Foo, Bar } → { Bar }
  // Handle { type Foo } → {}
  c = c.replace(/\{\s*type\s+\w+\s*\}/g, '{}');
  // Handle { type Foo, Bar } → { Bar }
  c = c.replace(/,\s*type\s+\w+\b/g, '');
  c = c.replace(/\btype\s+\w+\s*,\s*/g, '');

  // Step 4: Remove interface declarations (multiline)
  c = removeBlockKeyword(c, /^(?:export\s+)?interface\s+\w+/m);

  // Step 5: Remove type alias declarations (multiline)
  c = removeBlockKeyword(c, /^(?:export\s+)?type\s+\w+(?:\s*<[^>]*>)?\s*=/m);

  // Step 6: Remove `as const` and `as SomeType` casts
  // But be careful with JSX: as= is a prop, not a cast
  // Patterns like `foo as Bar`, `(foo as Bar)`, `foo as Bar[]`
  c = c.replace(/\s+as\s+(?:const|[A-Z][A-Za-z0-9$.<>, [\]|&?*(){}]+?)(?=[\s,;)\]}\n])/g, '');

  // Step 7: Remove non-null assertions: word! not followed by = (to preserve !==)
  c = c.replace(/(\w)!(?=[^!=])/g, '$1');
  c = c.replace(/(\))!(?=[^!=])/g, '$1');
  c = c.replace(/(\])!(?=[^!=])/g, '$1');

  // Step 8: Remove generic type params from function calls
  // e.g. useState<string>(x) → useState(x)
  // e.g. createContext<Foo>({}) → createContext({})
  // e.g. useRef<HTMLDivElement>(null) → useRef(null)
  // Strategy: match identifier<TypeStuff>( where TypeStuff doesn't contain JSX-like stuff
  c = c.replace(/\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*<([^<>(){}[\];=!&|]+?)>\s*\(/g, (match, fn, typeArgs) => {
    // Keep if typeArgs looks like a JSX component comparison (unlikely but safe)
    if (typeArgs.includes('=>')) return match; // arrow function in generic = not a type
    return `${fn}(`;
  });

  // Step 9: Remove React.ComponentProps<typeof X> from function param type blocks
  // This is the main pattern for shadcn UI components: function Foo({ ...props }: React.ComponentProps<typeof X>)
  // Replace entire }: TypeAnnotation ) with })
  c = removeParamTypeBlocks(c);

  // Step 10: Remove return type annotations: ): Type { or ): Promise<Type> {
  c = c.replace(/\)\s*:\s*(?:Promise\s*<[^>]+>\s*)?(?:[A-Z][A-Za-z0-9_$.<>, [\]|&?]*)\s*(?=\{)/g, ') ');
  c = c.replace(/\)\s*:\s*(?:void|string|number|boolean|null|undefined|never|any|unknown)\s*(?=[{=,;\n])/g, ') ');
  // Arrow function return types: => : Type =>
  c = c.replace(/\)\s*:\s*[A-Za-z_$][A-Za-z0-9_$.<>, [\]|&?]*\s*(?==\s*>)/g, ') ');

  // Step 11: Remove variable type annotations: const x: Type = 
  // But be careful of object key: value and ternary a ? b : c
  c = c.replace(/\b(const|let|var)\s+(\w+)\s*:\s*[A-Za-z_$][A-Za-z0-9_$.<>, [\]|&?]*\s*(?==(?!=))/g, '$1 $2 ');

  // Step 12: Handle `import * as X from 'y'` (fix broken ones from step 1 that may have lost namespace)
  // The script broke `import * as React from 'react'` into `import * 'react'`
  // Fix by detecting the pattern and restoring it
  c = c.replace(/^import\s+\*\s+['"]([^'"]+)['"]/gm, (match, mod) => {
    // This broke - skip (shouldn't happen with proper handling)
    return match;
  });

  // Step 13: Remove `forwardRef<A, B>` generics
  c = c.replace(/\bforwardRef\s*<[^>]+>/g, 'forwardRef');

  // Step 14: Remove React.FC<Props> type annotations
  c = c.replace(/\s*:\s*React\.FC(?:<[^>]*>)?/g, '');
  c = c.replace(/\s*:\s*React\.(?:ReactNode|ReactElement(?:<[^>]*>)?|CSSProperties|Ref(?:<[^>]*>)?|MutableRefObject(?:<[^>]*>)?|RefObject(?:<[^>]*>)?|MouseEvent(?:<[^>]*>)?|ChangeEvent(?:<[^>]*>)?|KeyboardEvent(?:<[^>]*>)?|FormEvent(?:<[^>]*>)?|Dispatch(?:<[^>]*>)?|SetStateAction(?:<[^>]*>)?)/g, '');

  // Step 15: Fix broken `import * 'react'` → `import * as React from 'react'`
  // This shouldn't happen but clean up just in case
  c = c.replace(/^import\s*\*\s+from\s+/gm, 'import * as _unused from ');

  // Step 16: Remove `satisfies Type` operator
  c = c.replace(/\s+satisfies\s+[A-Za-z_$][\w$.[\]<>, |&?]*/g, '');

  // Step 17: Clean up empty lines (max 2 consecutive blank lines)
  c = c.replace(/\n{3,}/g, '\n\n');

  return c;
}

/**
 * Remove multiline blocks starting with `keyword Name` (interface, type alias)
 */
function removeBlockKeyword(code, pattern) {
  const lines = code.split('\n');
  const result = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (pattern.test(line)) {
      // Check if it contains { - if so, count braces to find end
      if (line.includes('{')) {
        let depth = 0;
        let j = i;
        while (j < lines.length) {
          for (const ch of lines[j]) {
            if (ch === '{') depth++;
            if (ch === '}') depth--;
          }
          j++;
          if (depth <= 0) break;
        }
        i = j;
      } else if (line.includes('=')) {
        // type alias without brace - ends at semicolon
        while (i < lines.length && !lines[i].trimEnd().endsWith(';')) {
          i++;
        }
        i++; // skip the line with semicolon
      } else {
        i++;
      }
    } else {
      result.push(line);
      i++;
    }
  }
  return result.join('\n');
}

/**
 * Remove TypeScript type blocks from function parameters.
 * Handles patterns like:
 *   function Foo({ a, b, ...props }: SomeType & { extra: boolean }) {
 * →  function Foo({ a, b, ...props }) {
 */
function removeParamTypeBlocks(code) {
  // Pattern: }: TypeAnnotation at end of function param list
  // This occurs as `}: React.ComponentProps<...> & { ... }` or just `}: SomeType`
  // We look for `}: ` followed by type then `)` or `{`
  
  // Handle single-line param blocks: ({ ...props }: Type) →  ({ ...props })
  // Also: ({ a, b }: Type & { c?: boolean }) → ({ a, b })
  
  let c = code;
  
  // Remove inline type annotations in destructured params
  // Pattern: `}: TypeName` where TypeName goes until ) on same line or next }
  // Simple cases first: `}: React.ComponentProps<typeof X>)` → `)`
  
  // Multi-pass approach: use a state machine on the text
  c = removeTypeAnnotationsInParams(c);
  
  return c;
}

function removeTypeAnnotationsInParams(code) {
  // We process line by line looking for function/arrow function definitions
  // The key pattern is: a closing } from destructuring followed by `: TypeAnnotation`
  // which should be removed up to the next matching ) or {
  
  let result = code;
  
  // Pattern 1: single line - ({ destructured }: TypeAnnotation) {
  // Replace }: SomeComplex<Type> & { optional?: type } with just )
  // This is complex - we'll do it character by character for robustness
  
  result = processTypeAnnotations(result);
  return result;
}

function processTypeAnnotations(code) {
  let out = '';
  let i = 0;
  const len = code.length;
  
  while (i < len) {
    // Look for pattern `}: ` (closing destructure brace followed by colon space)
    if (code[i] === '}' && i + 1 < len && code[i+1] === ':' && i + 2 < len && code[i+2] === ' ' ||
        code[i] === '}' && i + 1 < len && code[i+1] === ':' && i + 2 < len && code[i+2] === '\n') {
      // Check what comes before - is this inside a function parameter?
      // We'll emit `}` and skip the `: TypeAnnotation`
      out += '}';
      i += 2; // skip }: 
      // Now skip the type annotation until we reach ) or { that's at the same paren depth
      i = skipTypeAnnotation(code, i);
    } else {
      out += code[i];
      i++;
    }
  }
  return out;
}

function skipTypeAnnotation(code, i) {
  // Skip over a TypeScript type annotation
  // Stop at: ) followed by space/newline/{, or at start of { that's a function body
  // We need to track generic <> depth and () depth
  const len = code.length;
  let angleBracketDepth = 0;
  let parenDepth = 0;
  let braceDepth = 0;
  
  while (i < len) {
    const ch = code[i];
    
    if (ch === '<') { angleBracketDepth++; i++; continue; }
    if (ch === '>') { angleBracketDepth--; i++; continue; }
    if (ch === '(') { parenDepth++; i++; continue; }
    if (ch === '[') { i++; continue; }
    if (ch === ']') { i++; continue; }
    
    if (ch === '{') {
      if (angleBracketDepth <= 0 && parenDepth <= 0) {
        // This might be the start of an inline type object or function body
        // Count brace depth
        braceDepth++;
        i++;
        while (i < len && braceDepth > 0) {
          if (code[i] === '{') braceDepth++;
          else if (code[i] === '}') {
            braceDepth--;
            if (braceDepth === 0) { i++; break; }
          }
          i++;
        }
        continue;
      }
      i++;
      continue;
    }
    
    if (ch === ')') {
      if (parenDepth > 0) { parenDepth--; i++; continue; }
      // This ) ends the function params - stop here
      break;
    }
    
    if (ch === '\n') {
      // Check if next non-space char is { (function body start)
      let j = i + 1;
      while (j < len && (code[j] === ' ' || code[j] === '\t')) j++;
      if (code[j] === '{' || code[j] === '=') { // = for arrow functions
        break;
      }
    }
    
    i++;
  }
  
  return i;
}

// ─── Walk src ────────────────────────────────────────────────────────────────
function walkDir(dir, callback) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '.DS_Store') walkDir(full, callback);
    } else {
      callback(full);
    }
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────
if (fs.existsSync(DEST)) {
  fs.rmSync(DEST, { recursive: true });
}
mkdirp(DEST);

let converted = 0, copied = 0, errors = [];

walkDir(SRC, (srcFile) => {
  if (srcFile.includes('.DS_Store')) return;

  const dest = destPath(srcFile);
  mkdirp(path.dirname(dest));

  const ext = path.extname(srcFile).toLowerCase();

  if (ext === '.tsx' || ext === '.ts') {
    try {
      const src = fs.readFileSync(srcFile, 'utf8');
      const result = stripTS(src);
      fs.writeFileSync(dest, result, 'utf8');
      converted++;
      console.log(`✓ ${path.relative('.', srcFile)} → ${path.relative('.', dest)}`);
    } catch (e) {
      errors.push({ file: srcFile, error: e.message });
      console.error(`✗ ERROR: ${srcFile}: ${e.message}`);
    }
  } else {
    fs.copyFileSync(srcFile, dest);
    copied++;
  }
});

console.log(`\nDone! Converted: ${converted}, Copied: ${copied}, Errors: ${errors.length}`);
if (errors.length) console.error('Errors:', errors);
