/**
 * Post-process src files to fix broken TypeScript patterns left by the first script.
 * f
 * Known broken patterns:
 * 1. `import * 'react'` → `import * as React from 'react'`  
 * 2. `import * '@radix-ui/...'` → `import * as XPrimitive from '@radix-ui/...'`
 * 3. `}: React.ComponentProps)` → `)` (remove TS type from destructure)
 * 4. `}: React.ComponentProps & { extra?: bool })` → `)` 
 * 5. `function Foo({ a, b }: React.ComponentProps) {` → `function Foo({ a, b }) {`
 * 6. Dangling TS type lines from interface/type removal
 * 7. broken `VariantProps` import (non-type import should stay but remove type)  
 */
import fs from 'fs';
import path from 'path';

const DEST = './src';

function fixFile(filePath) {
  let c = fs.readFileSync(filePath, 'utf8');
  const original = c;
  
  // Fix 1: `import * 'module'` → proper namespace import
  // The script removed the `as X from` part, leaving `import * 'module'`
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-accordion)["']/m, "import * as AccordionPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-alert-dialog)["']/m, "import * as AlertDialogPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-avatar)["']/m, "import * as AvatarPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-checkbox)["']/m, "import * as CheckboxPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-collapsible)["']/m, "import * as CollapsiblePrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-context-menu)["']/m, "import * as ContextMenuPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-dialog)["']/m, "import * as DialogPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-dropdown-menu)["']/m, "import * as DropdownMenuPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-hover-card)["']/m, "import * as HoverCardPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-label)["']/m, "import * as LabelPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-menubar)["']/m, "import * as MenubarPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-navigation-menu)["']/m, "import * as NavigationMenuPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-popover)["']/m, "import * as PopoverPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-progress)["']/m, "import * as ProgressPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-radio-group)["']/m, "import * as RadioGroupPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-scroll-area)["']/m, "import * as ScrollAreaPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-select)["']/m, "import * as SelectPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-separator)["']/m, "import * as SeparatorPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-slider)["']/m, "import * as SliderPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-switch)["']/m, "import * as SwitchPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-tabs)["']/m, "import * as TabsPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-toggle)["']/m, "import * as TogglePrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-toggle-group)["']/m, "import * as ToggleGroupPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-tooltip)["']/m, "import * as TooltipPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-aspect-ratio)["']/m, "import * as AspectRatioPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](@radix-ui\/react-slot)["']/m, "import * as SlotPrimitive from '$1'");
  c = c.replace(/^import\s+\*\s+["'](react)["']/m, "import * as React from 'react'");
  c = c.replace(/^import\s+\*\s+["'](recharts)["']/m, "import * as RechartsPrimitive from 'recharts'");
  c = c.replace(/^import\s+\*\s+["'](react-resizable-panels)["']/m, "import * as ResizablePrimitive from 'react-resizable-panels'");
  c = c.replace(/^import\s+\*\s+["'](input-otp)["']/m, "import * as InputOTPPrimitive from 'input-otp'");
  c = c.replace(/^import\s+\*\s+["'](vaul)["']/m, "import * as DrawerPrimitive from 'vaul'");
  c = c.replace(/^import\s+\*\s+["'](cmdk)["']/m, "import * as CommandPrimitive from 'cmdk'");
  
  // Fix 2: Remove `: React.ComponentProps<...> & {...}` type blocks from function params
  // These appear as `}: React.ComponentProps) {` after our first pass incorrectly stripped generics
  // Pattern: `}: SomeType) {` on its own line or inline
  c = c.replace(/\s*}\s*:\s*React\.ComponentProps(?:\s*&\s*\{[^}]*\})?\s*\)/g, '\n}');
  c = c.replace(/\s*}\s*:\s*React\.ComponentProps(?:\s*&\s*\{[^}]*\})?\s*\)\s*\{/g, '\n) {');
  c = c.replace(/\s*}\s*:\s*React\.ComponentProps(?:\s*&\s*[A-Za-z$_][\w<>, |&?.*$[\]()]*)?\s*\)/g, '\n}');
  
  // Fix 3: Remove inline type annotations on single-line function signatures
  // `function Foo({ className, ...props }: React.ComponentProps<typeof X>) {`
  c = c.replace(/,?\s*\.\.\.props\s*\}\s*:\s*React\.ComponentProps(?:<[^>]*>)?\s*(?:&\s*\{[^}]*\})?\s*\)/g, ', ...props\n}');
  c = c.replace(/\{\s*className,?\s*\}\s*:\s*React\.ComponentProps(?:<[^>]*>)?\s*(?:&\s*\{[^}]*\})?\s*\)/g, '{ className\n}');
  
  // Fix 4: Remove remaining }: TypeAnnotation patterns
  // Simpler catch-all for `}: SomeType) {`
  c = c.replace(/}\s*:\s*[A-Z][A-Za-z0-9_$]*(?:\.[A-Za-z0-9_$]+)*(?:<[^>]*>)?\s*(?:&\s*\{[^}]*\})?\s*\)/g, '\n}');
  
  // Fix 5: Remove VariantProps import since we're not using it as a type
  c = c.replace(/,\s*VariantProps(?:\s*,)?/g, '');
  c = c.replace(/VariantProps,\s*/g, '');
  c = c.replace(/\{\s*VariantProps\s*\}/g, '{}');
  
  // Fix 6: Remove remaining type annotations from parameter lists
  // Parameter name: Type patterns inside function params
  // `param: string` → `param`
  // But be careful: don't touch JSX attributes or object literals
  
  // Fix 7: Remove stray lines that are just TS type blocks (open: boolean; etc.)
  c = c.replace(/^\s*\w+\s*\??\s*:\s*(?:boolean|string|number|null|undefined|void|any|unknown|never);\s*\n/gm, '');
  c = c.replace(/^\s*\w+\s*\??\s*:\s*\([^)]*\)\s*=>\s*\w+;\s*\n/gm, '');
  c = c.replace(/^\s*\w+\s*\??\s*:\s*\([^)]*\)\s*=>\s*void;\s*\n/gm, '');
  
  // Fix 8: Remove `& {` blocks left over from type intersections
  c = c.replace(/\s*&\s*\{\s*\n(?:\s*\w+\??\s*:\s*[^;]+;\s*\n)*\s*\}/g, '');
  
  // Fix 9: Fix broken button.jsx - was `import * 'react'` and has type annotation
  // Remove remaining React.ComponentProps patterns that may remain
  c = c.replace(/\s*:\s*React\.ComponentProps[^)]*\)/g, ')');
  c = c.replace(/\s*&\s*VariantProps[^)]*\)/g, ')');
  c = c.replace(/\s*&\s*\{\s*\n?\s*asChild\??: boolean;\s*\n?\s*\}/g, '');
  c = c.replace(/\s*&\s*\{\s*\n?\s*[a-zA-Z]+\??: [^}]+\}/g, '');
  
  // Fix 10: Remove remaining stray TS patterns
  // `asChild?: boolean;` on its own line
  c = c.replace(/^\s*\w+\??\s*:\s*(?:"[^"]*"\s*\|?\s*)+;\s*\n/gm, '');
  
  // Clean up: multiple blank lines
  c = c.replace(/\n{3,}/g, '\n\n');
  
  if (c !== original) {
    fs.writeFileSync(filePath, c, 'utf8');
    return true;
  }
  return false;
}

// Walk and fix all jsx/js files in src
function walkDir(dir, callback) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkDir(full, callback);
    else callback(full);
  }
}

let fixed = 0;
walkDir(DEST, (file) => {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.jsx' || ext === '.js') {
    const changed = fixFile(file);
    if (changed) {
      fixed++;
      console.log(`✓ fixed: ${path.relative(DEST, file)}`);
    }
  }
});

console.log(`\nFixed ${fixed} files.`);
