import {useEffect, useRef} from 'react';
import {EditorState as CodeMirrorState} from '@codemirror/state';
import {EditorView as CodeMirror, lineNumbers} from '@codemirror/view';
import {defaultHighlightStyle, syntaxHighlighting} from '@codemirror/language';
import {codeBlockGrammar} from './codeBlockGrammars.ts';

interface ReadOnlyCodeBlockProps {
    value: string;
    language: string | null;
}

/**
 * A code block shown the way the editor shows it, line numbers and highlighting
 * included, with nothing that can be typed into.
 */
export const ReadOnlyCodeBlock = ({value, language}: ReadOnlyCodeBlockProps) => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }

        const view = new CodeMirror({
            doc: value,
            extensions: [
                lineNumbers(),
                syntaxHighlighting(defaultHighlightStyle, {fallback: true}),
                // A language without a grammar still gets the line numbers, it
                // just stays uncoloured, the same way it does while edited.
                codeBlockGrammar(language ?? '') ?? [],
                // Read only stops the state from changing, and the editable
                // facet keeps the browser from putting a caret in the block.
                CodeMirrorState.readOnly.of(true),
                CodeMirror.editable.of(false)
            ]
        });
        container.appendChild(view.dom);

        return () => view.destroy();
    }, [value, language]);

    return <div ref={containerRef} className="markdown-code-block"/>;
};
