import {Compartment, EditorSelection, EditorState as CodeMirrorState} from '@codemirror/state';
import {defaultKeymap, indentWithTab} from '@codemirror/commands';
import {defaultHighlightStyle, syntaxHighlighting} from '@codemirror/language';
import {
    EditorView as CodeMirror,
    drawSelection,
    highlightActiveLine,
    keymap as cmKeymap,
    lineNumbers
} from '@codemirror/view';
import type {KeyBinding, ViewUpdate} from '@codemirror/view';
import {codeBlockSchema} from '@milkdown/kit/preset/commonmark';
import {exitCode} from '@milkdown/kit/prose/commands';
import {redo, undo} from '@milkdown/kit/prose/history';
import {TextSelection} from '@milkdown/kit/prose/state';
import type {EditorState, Transaction} from '@milkdown/kit/prose/state';
import type {Node as ProseMirrorNode} from '@milkdown/kit/prose/model';
import type {EditorView, NodeView} from '@milkdown/kit/prose/view';
import {$command, $view} from '@milkdown/kit/utils';

import {codeBlockGrammar} from './codeBlockGrammars.ts';

/** The depth of the code block the caret sits in, or 0 when it sits outside one. */
const codeBlockDepth = (state: EditorState): number => {
    const {$from} = state.selection;

    for (let level = $from.depth; level > 0; level -= 1) {
        if ($from.node(level).type.name === 'code_block') {
            return level;
        }
    }

    return 0;
};

/**
 * Opens an empty paragraph above the code block the caret is in. Without it a
 * code block that starts the document has nothing above it to type into.
 */
const insertParagraphAboveCodeBlock = (
    state: EditorState,
    dispatch?: (transaction: Transaction) => void
): boolean => {
    const {$from} = state.selection;
    const depth = codeBlockDepth(state);

    if (!depth) {
        return false;
    }

    const paragraphType = state.schema.nodes.paragraph;
    const parent = $from.node(depth - 1);
    const index = $from.indexAfter(depth - 1);

    if (!parent.canReplaceWith(index, index, paragraphType)) {
        return false;
    }

    if (dispatch) {
        const position = $from.before(depth);
        // The caret stays in the block, ProseMirror maps it past the new
        // paragraph by itself.
        dispatch(state.tr.insert(position, paragraphType.create()).scrollIntoView());
    }

    return true;
};

/**
 * Ctrl+Enter inside a code block, read as "press Enter just outside of it".
 * With the caret before the first non-whitespace character an empty paragraph
 * opens above the block while the caret stays where it was, after the last one
 * the caret leaves the block, and anywhere else the block splits in two at the
 * caret. The result says which of those happened, or null when the caret was
 * not in a code block at all.
 */
const smartCodeEnter = (
    state: EditorState,
    dispatch?: (transaction: Transaction) => void
): 'stayed' | 'split' | 'left' | null => {
    const {$from} = state.selection;
    const depth = codeBlockDepth(state);

    if (!depth) {
        return null;
    }

    const node = $from.node(depth);
    const text = node.textContent;
    const offset = $from.pos - $from.start(depth);

    if (!text.slice(0, offset).trim()) {
        return insertParagraphAboveCodeBlock(state, dispatch) ? 'stayed' : null;
    }

    if (!text.slice(offset).trim()) {
        return exitCode(state, dispatch) ? 'left' : null;
    }

    if (dispatch) {
        const position = $from.before(depth);
        const language = String(node.attrs.language ?? '');
        const head = text.slice(0, offset);
        const tail = text.slice(offset);
        const first = state.schema.nodes.code_block.create({language}, head ? state.schema.text(head) : null);
        const second = state.schema.nodes.code_block.create({language}, tail ? state.schema.text(tail) : null);
        const transaction = state.tr.replaceWith(position, position + node.nodeSize, [first, second]);
        transaction.setSelection(TextSelection.create(transaction.doc, position + first.nodeSize + 1));
        dispatch(transaction.scrollIntoView());
    }

    return 'split';
};

/**
 * Takes the code block the caret sits in away, content and all. Neither preset
 * ships a command for that, and turning the block into a paragraph would leave
 * its text as plain prose, which a code block is not meant to hold.
 */
export const deleteCodeBlockCommand = $command('DeleteCodeBlock', () => () => (state, dispatch) => {
    const {$from} = state.selection;
    const depth = codeBlockDepth(state);

    if (!depth) {
        return false;
    }

    if (dispatch) {
        const position = $from.before(depth);
        const node = $from.node(depth);
        // A node has to hold something, so a block that stands alone leaves an
        // empty paragraph behind instead of emptying its parent.
        const standsAlone = $from.node(depth - 1).childCount === 1;
        const transaction = standsAlone
            ? state.tr.replaceWith(position, position + node.nodeSize, state.schema.nodes.paragraph.create())
            : state.tr.delete(position, position + node.nodeSize);

        transaction.setSelection(TextSelection.near(transaction.doc.resolve(position)));
        dispatch(transaction.scrollIntoView());
    }

    return true;
});

/**
 * Ctrl+D. The first press marks the word under the caret, or the current
 * selection, and every next press adds the following occurrence of it to the
 * selection.
 */
const selectNextOccurrence = (view: CodeMirror): boolean => {
    const {state} = view;
    const {ranges} = state.selection;
    const last = ranges[ranges.length - 1];

    if (!last) {
        return false;
    }

    let needle = state.sliceDoc(last.from, last.to);
    let from = last.from;
    let to = last.to;

    if (!needle) {
        // Nothing is selected, so the word around the caret is the candidate.
        const line = state.doc.lineAt(last.head);
        const offset = last.head - line.from;
        const before = /[\w$]*$/.exec(line.text.slice(0, offset));
        const after = /^[\w$]*/.exec(line.text.slice(offset));
        const left = before ? before[0] : '';
        const right = after ? after[0] : '';

        if (!left && !right) {
            return false;
        }

        needle = left + right;
        from = last.head - left.length;
        to = last.head + right.length;
    }

    // The first press marks the candidate itself, later ones the copies after it.
    const marked = ranges.some((range) => range.from === from && range.to === to);
    const found = marked ? state.doc.sliceString(to).indexOf(needle) : -1;

    if (marked && found < 0) {
        return false;
    }

    const start = marked ? to + found : from;
    const added = EditorSelection.range(start, start + needle.length);
    // A caret stands for nothing yet, so the selection takes its place.
    const next = [...(last.empty ? ranges.slice(0, -1) : ranges), added];

    view.dispatch({selection: EditorSelection.create(next, next.length - 1), scrollIntoView: true, userEvent: 'select'});

    return true;
};

/**
 * A code block edited with CodeMirror instead of as a plain text run. CodeMirror
 * owns the caret and the text inside the block, ProseMirror keeps the document
 * and the markdown, and the two are kept in step by the listeners below.
 */
class CodeBlockNodeView implements NodeView {
    dom: HTMLElement;

    private node: ProseMirrorNode;
    private readonly view: EditorView;
    private readonly getPos: () => number | undefined;
    private readonly codeMirror: CodeMirror;
    private readonly languageConf = new Compartment();
    private language = '';
    private updating = false;
    private destroyed = false;

    constructor(node: ProseMirrorNode, view: EditorView, getPos: () => number | undefined) {
        this.node = node;
        this.view = view;
        this.getPos = getPos;

        this.dom = document.createElement('div');
        this.dom.className = 'markdown-code-block';

        this.codeMirror = new CodeMirror({
            doc: node.textContent,
            root: view.root,
            extensions: [
                lineNumbers(),
                highlightActiveLine(),
                drawSelection(),
                CodeMirrorState.allowMultipleSelections.of(true),
                syntaxHighlighting(defaultHighlightStyle, {fallback: true}),
                // The block bindings come first so that they win over the ones
                // CodeMirror binds by default, Ctrl+Enter in particular.
                cmKeymap.of([...this.keyBindings(), ...defaultKeymap, indentWithTab]),
                this.languageConf.of([]),
                CodeMirrorState.readOnly.of(!view.editable),
                // A change synced from ProseMirror always passes, a user change
                // only passes while the block is editable.
                CodeMirrorState.changeFilter.of(() => view.editable || this.updating),
                CodeMirror.updateListener.of(this.forwardUpdate)
            ]
        });

        this.dom.appendChild(this.codeMirror.dom);
        // `language` starts empty so that a block created already carrying a
        // language still picks its grammar up.
        this.applyLanguage();
    }

    /**
     * CodeMirror owns everything inside the block, so ProseMirror must not try
     * to reconcile the DOM in there.
     */
    ignoreMutation(): boolean {
        return true;
    }

    stopEvent(): boolean {
        return true;
    }

    update(node: ProseMirrorNode): boolean {
        if (node.type !== this.node.type) {
            return false;
        }

        this.node = node;

        if (this.updating) {
            return true;
        }

        this.applyLanguage();

        const change = computeChange(this.codeMirror.state.doc.toString(), node.textContent);

        if (change) {
            this.updating = true;
            try {
                this.codeMirror.dispatch({
                    changes: {from: change.from, to: change.to, insert: change.text},
                    // Only follow the change when the user can actually be
                    // editing here, so a programmatic update does not scroll
                    // the block around.
                    scrollIntoView: this.view.editable
                });
            } finally {
                this.updating = false;
            }
        }

        return true;
    }

    selectNode(): void {
        this.codeMirror.focus();
    }

    deselectNode(): void {
        this.codeMirror.dom.blur();
    }

    setSelection(anchor: number, head: number): void {
        if (!this.codeMirror.dom.isConnected) {
            return;
        }

        // ProseMirror only ever tracks one caret, so while Ctrl+D has put
        // several in the block the selection it sends back is just the main
        // one. Applying it would throw the extra carets away.
        const {ranges, main} = this.codeMirror.state.selection;
        if (ranges.length > 1 && main.from === anchor && main.to === head) {
            return;
        }

        this.codeMirror.focus();
        this.updating = true;
        try {
            this.codeMirror.dispatch({selection: {anchor, head}});
        } finally {
            this.updating = false;
        }
    }

    destroy(): void {
        this.destroyed = true;
        this.codeMirror.destroy();
    }

    /** Carries what CodeMirror typed into the ProseMirror document. */
    private readonly forwardUpdate = (update: ViewUpdate) => {
        if (this.updating || !this.codeMirror.hasFocus) {
            return;
        }

        let offset = (this.getPos() ?? 0) + 1;
        const {main} = update.state.selection;
        const selectionFrom = offset + main.from;
        const selectionTo = offset + main.to;
        const proseSelection = this.view.state.selection;

        if (!update.docChanged && proseSelection.from === selectionFrom && proseSelection.to === selectionTo) {
            return;
        }

        const transaction = this.view.state.tr;
        update.changes.iterChanges((fromA, toA, fromB, toB, text) => {
            if (text.length) {
                transaction.replaceWith(
                    offset + fromA,
                    offset + toA,
                    this.view.state.schema.text(text.toString())
                );
            } else {
                transaction.delete(offset + fromA, offset + toA);
            }
            offset += toB - fromB - (toA - fromA);
        });
        transaction.setSelection(TextSelection.create(transaction.doc, selectionFrom, selectionTo));
        this.view.dispatch(transaction);
    };

    private readonly keyBindings = (): KeyBinding[] => [
        {key: 'ArrowUp', run: () => this.escapeBlock('line', -1)},
        {key: 'ArrowLeft', run: () => this.escapeBlock('char', -1)},
        {key: 'ArrowDown', run: () => this.escapeBlock('line', 1)},
        {key: 'ArrowRight', run: () => this.escapeBlock('char', 1)},
        {
            key: 'Mod-Enter',
            run: () => {
                const result = smartCodeEnter(this.view.state, (transaction) => this.view.dispatch(transaction));

                // A caret that stayed in the block CodeMirror already had keeps
                // its focus, every other case hands it to the ProseMirror view.
                if (result && result !== 'stayed') {
                    this.view.focus();
                }

                return result !== null;
            }
        },
        {key: 'Mod-d', run: selectNextOccurrence},
        {key: 'Mod-x', run: this.cutLine},
        // Undo stays on ProseMirror's stack, so one Ctrl+Z walks back through
        // the whole description instead of only the block.
        {key: 'Mod-z', run: () => undo(this.view.state, this.view.dispatch)},
        {key: 'Shift-Mod-z', run: () => redo(this.view.state, this.view.dispatch)},
        {key: 'Mod-y', run: () => redo(this.view.state, this.view.dispatch)},
        {
            key: 'Backspace',
            run: () => {
                const ranges = this.codeMirror.state.selection.ranges;
                const selection = ranges[0];

                // Only a lone caret at the very start of the block is ours to
                // handle. A selection, or a caret anywhere else, is left to the
                // Backspace CodeMirror binds by default, which deletes the
                // character in front of it.
                if (ranges.length > 1 || !selection || !selection.empty || selection.anchor > 0) {
                    return false;
                }

                const position = this.getPos() ?? 0;

                // At the very start the block joins the code block above it,
                // which undoes the Ctrl+Enter that split them.
                if (this.joinWithPreviousBlock(position)) {
                    return true;
                }

                // Anything else sends the caret left, the way ArrowLeft does.
                // Turning the block into a paragraph would leave its text as
                // plain prose, which is not what a code block holds.
                return this.escapeBlock('char', -1);
            }
        }
    ];

    /**
     * Ctrl+X. The browser cuts a selection as usual; a lone caret cuts the whole
     * line it stands on, the way a code editor does.
     */
    private readonly cutLine = (): boolean => {
        const {state} = this.codeMirror;
        const {ranges} = state.selection;

        if (ranges.length !== 1 || !ranges[0].empty) {
            return false;
        }

        const line = state.doc.lineAt(ranges[0].head);
        // A last line without a newline of its own takes the one before it, so
        // cutting never leaves an empty line behind.
        const from = line.from > 0 && line.to === state.doc.length ? line.from - 1 : line.from;
        const to = line.to < state.doc.length ? line.to + 1 : line.to;

        if (from === to) {
            return false;
        }

        const text = state.sliceDoc(from, to);

        this.codeMirror.dispatch({changes: {from, to, insert: ''}, selection: {anchor: from}, scrollIntoView: true});

        // A clipboard that refuses the text would otherwise lose the line for good.
        void navigator.clipboard.writeText(text).catch(() => {
            if (!this.destroyed) {
                this.codeMirror.dispatch({changes: {from, to, insert: text}, selection: {anchor: from + text.length}});
            }
        });

        return true;
    };

    /**
     * Joins the block with the code block right above it, so that Backspace at
     * the very start undoes the Ctrl+Enter that split them.
     */
    private readonly joinWithPreviousBlock = (position: number): boolean => {
        const state = this.view.state;
        const previous = state.doc.resolve(position).nodeBefore;

        if (!previous || previous.type.name !== 'code_block') {
            return false;
        }

        if (String(previous.attrs.language ?? '') !== String(this.node.attrs.language ?? '')) {
            return false;
        }

        const start = position - previous.nodeSize;
        const transaction = state.tr.replaceWith(
            start,
            position + this.node.nodeSize,
            state.schema.nodes.code_block.create(
                {language: previous.attrs.language},
                state.schema.text(previous.textContent + this.node.textContent)
            )
        );
        // The caret lands where the two halves meet.
        transaction.setSelection(TextSelection.create(transaction.doc, start + 1 + previous.textContent.length));
        this.view.dispatch(transaction);
        this.view.focus();

        return true;
    };

    /**
     * Moves the caret out of the block once it reaches an edge, so that the
     * arrow keys behave as if the block were an ordinary part of the document.
     */
    private readonly escapeBlock = (unit: 'line' | 'char', direction: -1 | 1): boolean => {
        const {state} = this.codeMirror;
        const {main} = state.selection;

        if (!main.empty) {
            return false;
        }

        const line = state.doc.lineAt(main.head);
        const atEdge = unit === 'line'
            ? (direction < 0 ? line.from === 0 : line.to === state.doc.length)
            : (direction < 0 ? main.from === 0 : main.to === state.doc.length);

        if (!atEdge) {
            return false;
        }

        const target = (this.getPos() ?? 0) + (direction < 0 ? 0 : this.node.nodeSize);
        const selection = TextSelection.near(this.view.state.doc.resolve(target), direction);
        this.view.dispatch(this.view.state.tr.setSelection(selection).scrollIntoView());
        this.view.focus();

        return true;
    };

    private applyLanguage(): void {
        const language = String(this.node.attrs.language ?? '');

        if (language === this.language) {
            return;
        }

        this.language = language;
        this.codeMirror.dispatch({effects: this.languageConf.reconfigure(codeBlockGrammar(language) ?? [])});
    }
}

/** The smallest edit that turns one text into the other, null when they match. */
function computeChange(
    previous: string,
    next: string
): {from: number; to: number; text: string} | null {
    if (previous === next) {
        return null;
    }

    let start = 0;
    let previousEnd = previous.length;
    let nextEnd = next.length;

    while (start < previousEnd && previous.charCodeAt(start) === next.charCodeAt(start)) {
        start += 1;
    }

    while (previousEnd > start && nextEnd > start && previous.charCodeAt(previousEnd - 1) === next.charCodeAt(nextEnd - 1)) {
        previousEnd -= 1;
        nextEnd -= 1;
    }

    return {from: start, to: previousEnd, text: next.slice(start, nextEnd)};
}

export const codeBlockNodeView = $view(
    codeBlockSchema.node,
    () => (node: ProseMirrorNode, view: EditorView, getPos: () => number | undefined) =>
        new CodeBlockNodeView(node, view, getPos)
);
