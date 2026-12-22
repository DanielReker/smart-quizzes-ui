import type {Extension} from '@codemirror/state';
import {StreamLanguage} from '@codemirror/language';
import {cpp} from '@codemirror/lang-cpp';
import {css} from '@codemirror/lang-css';
import {java} from '@codemirror/lang-java';
import {javascript} from '@codemirror/lang-javascript';
import {json} from '@codemirror/lang-json';
import {python} from '@codemirror/lang-python';
import {sql} from '@codemirror/lang-sql';
import {xml} from '@codemirror/lang-xml';
import {go} from '@codemirror/legacy-modes/mode/go';
import {shell} from '@codemirror/legacy-modes/mode/shell';

/**
 * The grammars CodeMirror can highlight with. `c` reuses the C++ grammar, which
 * is a superset of C, and TypeScript reuses the JavaScript one.
 */
const grammars: Record<string, () => Extension> = {
    bash: () => StreamLanguage.define(shell),
    c: () => cpp(),
    cpp: () => cpp(),
    css: () => css(),
    go: () => StreamLanguage.define(go),
    java: () => java(),
    javascript: () => javascript(),
    json: () => json(),
    python: () => python(),
    sql: () => sql(),
    typescript: () => javascript({typescript: true}),
    xml: () => xml()
};

/**
 * The grammar CodeMirror highlights a code block with while it is edited, or
 * null when the language has none. A block without a grammar still gets line
 * numbers and auto-indent, it just stays uncoloured. The rendered markdown uses
 * the same grammar, so a block looks the same either way.
 */
export function codeBlockGrammar(language: string): Extension | null {
    const load = grammars[language.toLowerCase()];

    return load ? load() : null;
}

/**
 * The languages the picker offers. A language missing from the grammars above
 * stays uncoloured, in the editor and in the rendered markdown alike.
 */
export const codeBlockLanguages: string[] = [
    'bash',
    'c',
    'cpp',
    'csharp',
    'css',
    'go',
    'java',
    'javascript',
    'json',
    'kotlin',
    'python',
    'sql',
    'typescript',
    'xml'
];
