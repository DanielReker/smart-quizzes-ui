import {Box, Button, Divider, IconButton, Menu, MenuItem, Popover, TextField, Tooltip} from '@mui/material';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import StrikethroughSIcon from '@mui/icons-material/StrikethroughS';
import CodeIcon from '@mui/icons-material/Code';
import LinkIcon from '@mui/icons-material/Link';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import DataObjectIcon from '@mui/icons-material/DataObject';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import TableChartIcon from '@mui/icons-material/TableChart';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import {useEffect, useRef, useState} from 'react';
import {defaultValueCtx, editorViewCtx, Editor, rootCtx} from '@milkdown/kit/core';
import type {CmdKey} from '@milkdown/kit/core';
import {
    commonmark,
    createCodeBlockCommand,
    removeLinkCommand,
    setLinkCommand,
    toggleBlockquoteCommand,
    toggleBulletListCommand,
    toggleEmphasisCommand,
    toggleInlineCodeCommand,
    toggleOrderedListCommand,
    toggleStrongCommand,
    updateCodeBlockLanguageCommand
} from '@milkdown/kit/preset/commonmark';
import {
    addColAfterCommand,
    addColBeforeCommand,
    addRowAfterCommand,
    addRowBeforeCommand,
    gfm,
    insertTableCommand,
    toggleStrikethroughCommand
} from '@milkdown/kit/preset/gfm';
import {clipboard} from '@milkdown/kit/plugin/clipboard';
import {cursor} from '@milkdown/kit/plugin/cursor';
import {history, redoCommand, undoCommand} from '@milkdown/kit/plugin/history';
import {indent} from '@milkdown/kit/plugin/indent';
import {listener, listenerConfigCtx, listenerCtx} from '@milkdown/kit/plugin/listener';
import {Plugin, PluginKey} from '@milkdown/kit/prose/state';
import type {EditorState} from '@milkdown/kit/prose/state';
import {Decoration, DecorationSet} from '@milkdown/kit/prose/view';
import {$prose, callCommand, setMarkdown} from '@milkdown/kit/utils';
import type {ReactNode} from 'react';
import {MONO_FONT, codeBlockStyles} from './codeBlockStyles.ts';
import {codeBlockLanguages} from './codeBlockGrammars.ts';
import {codeBlockNodeView, deleteCodeBlockCommand} from './codeBlockNodeView.ts';
import {
    canDeleteTableColumn,
    canDeleteTableRow,
    deleteColumnCommand,
    deleteRowCommand,
    deleteTableCommand
} from './tableCommands.ts';

import '@milkdown/kit/prose/view/style/prosemirror.css';
import '@milkdown/kit/prose/tables/style/tables.css';
import '@milkdown/kit/prose/gapcursor/style/gapcursor.css';

type RunCommand = <T,>(command: CmdKey<T>, payload?: T) => void;

/** The markdown the preset writes for an empty paragraph. */
const emptyParagraphPattern = /<br\s*\/?>/gi;

/** The markdown with every empty-paragraph placeholder taken out. */
const withoutPlaceholders = (markdown: string) => markdown.replace(emptyParagraphPattern, '');

/** Class ProseMirror puts on the code block the caret sits in. */
const ACTIVE_CODE_BLOCK_CLASS = 'markdown-editor-active-code-block';

/** Class ProseMirror puts on the table the caret sits in. */
const ACTIVE_TABLE_CLASS = 'markdown-editor-active-table';

/** Height of the picker drawn over a block. */
const BLOCK_PICKER_HEIGHT = 28;

/**
 * Colour shared by every picker control. MUI paints an `IconButton` with
 * `palette.action.active`, so the text buttons borrow the same token and sit
 * next to the delete icon without a shade difference.
 */
const PICKER_CONTROL_COLOR = 'action.active';

/** Why the row and the column removals are sometimes unavailable. */
const ROW_REMOVAL_HINT = 'Заголовочную строку и единственную строку удалить нельзя';
const COLUMN_REMOVAL_HINT = 'Единственный столбец удалить нельзя';

/** Why the table button waits until the caret leaves a table. */
const TABLE_IN_TABLE_HINT = 'Сначала выйдите из таблицы';

/** Why the code block button waits until the caret leaves one. */
const CODE_BLOCK_IN_BLOCK_HINT = 'Курсор уже в блоке кода';

interface ToolbarAction {
    title: string;
    icon: ReactNode;
    /** Applies the toolbar command. The link button opens a popover instead of running one. */
    run: (invoke: RunCommand, openLink: () => void) => void;
    /** Says why the command cannot run where the caret sits, or null when it can. */
    unavailable?: (block: ActiveBlock | null) => string | null;
}

const toolbarActions: ToolbarAction[] = [
    {title: 'Жирный', icon: <FormatBoldIcon fontSize="small"/>, run: (invoke) => invoke(toggleStrongCommand.key)},
    {title: 'Курсив', icon: <FormatItalicIcon fontSize="small"/>, run: (invoke) => invoke(toggleEmphasisCommand.key)},
    {title: 'Зачёркнутый', icon: <StrikethroughSIcon fontSize="small"/>, run: (invoke) => invoke(toggleStrikethroughCommand.key)},
    {title: 'Код', icon: <CodeIcon fontSize="small"/>, run: (invoke) => invoke(toggleInlineCodeCommand.key)},
    {title: 'Ссылка', icon: <LinkIcon fontSize="small"/>, run: (_invoke, openLink) => openLink()},
    {title: 'Маркированный список', icon: <FormatListBulletedIcon fontSize="small"/>, run: (invoke) => invoke(toggleBulletListCommand.key)},
    {title: 'Нумерованный список', icon: <FormatListNumberedIcon fontSize="small"/>, run: (invoke) => invoke(toggleOrderedListCommand.key)},
    {title: 'Цитата', icon: <FormatQuoteIcon fontSize="small"/>, run: (invoke) => invoke(toggleBlockquoteCommand.key)},
    {
        title: 'Блок кода',
        icon: <DataObjectIcon fontSize="small"/>,
        // A code block cannot hold another one, so the button waits until
        // the caret leaves the block it already sits in.
        unavailable: (block) => (block?.kind === 'code_block' ? CODE_BLOCK_IN_BLOCK_HINT : null),
        run: (invoke) => invoke(createCodeBlockCommand.key)
    },
    {
        title: 'Таблица',
        icon: <TableChartIcon fontSize="small"/>,
        // Inserting a table while the caret sits inside one leaves a header row
        // without cells, so the button waits until the caret leaves the table.
        unavailable: (block) => (block?.kind === 'table' ? TABLE_IN_TABLE_HINT : null),
        run: (invoke) => invoke(insertTableCommand.key, {row: 2, col: 2})
    },
    {title: 'Отменить', icon: <UndoIcon fontSize="small"/>, run: (invoke) => invoke(undoCommand.key)},
    {title: 'Вернуть', icon: <RedoIcon fontSize="small"/>, run: (invoke) => invoke(redoCommand.key)}
];

/** The code block the caret sits in. */
interface CodeBlockTarget {
    kind: 'code_block';
    pos: number;
    size: number;
    language: string;
}

/** The table the caret sits in. */
interface TableTarget {
    kind: 'table';
    pos: number;
    size: number;
    /** Whether the row and the column under the caret can be removed. */
    canDeleteRow: boolean;
    canDeleteColumn: boolean;
}

/**
 * The block the caret sits in that carries its own controls, or null when it
 * sits anywhere else.
 */
type ActiveBlock = CodeBlockTarget | TableTarget;

const readActiveBlock = (state: EditorState): ActiveBlock | null => {
    const {$from} = state.selection;

    for (let depth = $from.depth; depth > 0; depth -= 1) {
        const node = $from.node(depth);

        if (node.type.name === 'code_block') {
            return {
                kind: 'code_block',
                pos: $from.before(depth),
                size: node.nodeSize,
                language: String(node.attrs.language ?? '')
            };
        }

        if (node.type.name === 'table') {
            return {
                kind: 'table',
                pos: $from.before(depth),
                size: node.nodeSize,
                canDeleteRow: canDeleteTableRow(state),
                canDeleteColumn: canDeleteTableColumn(state)
            };
        }
    }

    return null;
};

/** What tells two blocks apart, so a re-render does not compare fields by hand. */
const targetKey = (target: ActiveBlock | null) => {
    if (!target) {
        return '';
    }

    if (target.kind === 'code_block') {
        return `code:${target.pos}:${target.language}`;
    }

    return `table:${target.pos}:${target.canDeleteRow}:${target.canDeleteColumn}`;
};

const isSameTarget = (a: ActiveBlock | null, b: ActiveBlock | null) => targetKey(a) === targetKey(b);

const activeBlockDecorations = (state: EditorState): DecorationSet => {
    const target = readActiveBlock(state);
    if (!target) {
        return DecorationSet.empty;
    }

    const className = target.kind === 'code_block' ? ACTIVE_CODE_BLOCK_CLASS : ACTIVE_TABLE_CLASS;

    return DecorationSet.create(state.doc, [
        Decoration.node(target.pos, target.pos + target.size, {class: className})
    ]);
};

const activeBlockKey = new PluginKey<DecorationSet>('markdownEditorActiveBlock');

/**
 * Marks the block under the caret. Its picker is drawn over that block, so it
 * reads as belonging to one block instead of to the whole editor.
 */
const activeBlockPlugin = $prose(() => new Plugin({
    key: activeBlockKey,
    state: {
        init: (_plugin, state) => activeBlockDecorations(state),
        apply: (tr, value, _oldState, newState) =>
            (tr.docChanged || tr.selectionSet ? activeBlockDecorations(newState) : value)
    },
    props: {
        decorations: (state) => activeBlockKey.getState(state) ?? DecorationSet.empty
    }
}));

/** Where the picker sits, in pixels relative to the editor wrapper. */
interface BlockPickerPosition {
    top: number;
    right: number;
}

/** The controls the picker draws over one block. */
interface BlockPickerProps {
    position: BlockPickerPosition;
    children: ReactNode;
}

/**
 * The frame both pickers sit in, so the controls over a code block and
 * the controls over a table read as one kind of control.
 */
const BlockPicker = ({position, children}: BlockPickerProps) => (
    <Box
        sx={{
            position: 'absolute',
            top: position.top,
            right: position.right,
            display: 'flex',
            alignItems: 'center',
            gap: 0.25,
            height: `${BLOCK_PICKER_HEIGHT}px`,
            px: 0.5,
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            boxShadow: 1,
            zIndex: 2
        }}
    >
        {children}
    </Box>
);

interface MarkdownEditorBodyProps {
    value: string;
    onChange: (markdown: string) => void;
    minHeight: number;
}

export const MarkdownEditorBody = ({value, onChange, minHeight}: MarkdownEditorBodyProps) => {
    const [linkAnchor, setLinkAnchor] = useState<HTMLElement | null>(null);
    const [linkHref, setLinkHref] = useState('');
    const [activeBlock, setActiveBlock] = useState<ActiveBlock | null>(null);
    const [pickerPosition, setPickerPosition] = useState<BlockPickerPosition | null>(null);
    /**
     * The language menu remembers the code block it was opened from, so it stays
     * closed once the caret leaves that block.
     */
    const [languageMenu, setLanguageMenu] = useState<{anchor: HTMLElement; block: ActiveBlock} | null>(null);
    /** Where the table menu was opened from. */
    const [tableMenu, setTableMenu] = useState<{anchor: HTMLElement} | null>(null);

    /** The two blocks that carry a picker, narrowed for the JSX below. */
    const codeBlock = activeBlock?.kind === 'code_block' ? activeBlock : null;
    const table = activeBlock?.kind === 'table' ? activeBlock : null;

    const toolbarRef = useRef<HTMLDivElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<Editor | null>(null);
    const currentValueRef = useRef(value);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    const invoke: RunCommand = (command, payload) => {
        const editor = editorRef.current;
        if (!editor) {
            return;
        }

        editor.action((ctx) => callCommand(command, payload)(ctx));
    };

    useEffect(() => {
        const container = containerRef.current;
        const wrapper = wrapperRef.current;
        if (!container || !wrapper) {
            return;
        }

        let disposed = false;
        let editor: Editor | null = null;
        let frame: number | null = null;

        /**
         * Lines the picker up with the block under the caret. Runs a frame
         * later so ProseMirror has already written the new state to the DOM.
         */
        const scheduleMeasure = () => {
            if (frame !== null) {
                return;
            }

            frame = window.requestAnimationFrame(() => {
                frame = null;
                const current = editorRef.current;
                const view = current?.ctx.get(editorViewCtx);
                const target = view ? readActiveBlock(view.state) : null;
                const dom = view && target ? view.nodeDOM(target.pos) : null;

                if (!view || !target || !(dom instanceof HTMLElement)) {
                    setPickerPosition(null);
                    return;
                }

                const wrapperRect = wrapper.getBoundingClientRect();
                const blockRect = dom.getBoundingClientRect();
                // A code block is tall enough to carry the picker on its own top
                // edge, a table is not, so the table picker sits clear above it.
                const offset = target.kind === 'code_block' ? BLOCK_PICKER_HEIGHT / 2 : BLOCK_PICKER_HEIGHT + 4;
                const next = {
                    top: Math.max(blockRect.top - wrapperRect.top - offset, 0),
                    right: Math.max(wrapperRect.right - blockRect.right, 8)
                };

                setPickerPosition((previous) =>
                    previous && previous.top === next.top && previous.right === next.right ? previous : next
                );
            });
        };

        Editor.make()
            .config((ctx) => {
                ctx.set(rootCtx, container);
                ctx.set(defaultValueCtx, currentValueRef.current);
                // Report every change at once. The default debounced report is
                // cancelled when the field is closed, which would drop the last
                // keystrokes made right before the button click.
                ctx.set(listenerConfigCtx, {debounce: 0});
            })
            .use(commonmark)
            .use(gfm)
            // The preset does not register this one, so the language picker
            // would call a command that was never injected.
            .use(updateCodeBlockLanguageCommand)
            .use(codeBlockNodeView)
            // The presets have no way to take a code block away, so the picker
            // offers one wrapped locally.
            .use(deleteCodeBlockCommand)
            .use(activeBlockPlugin)
            // The preset has no commands for taking a row, a column or the whole
            // table away, so the three the picker offers are wrapped locally.
            .use(deleteRowCommand)
            .use(deleteColumnCommand)
            .use(deleteTableCommand)
            .use(listener)
            .use(history)
            .use(clipboard)
            .use(cursor)
            .use(indent)
            .create()
            .then((created) => {
                if (disposed) {
                    void created.destroy();
                    return;
                }

                editor = created;
                editorRef.current = created;

                created.action((ctx) => ctx.get(editorViewCtx).focus());

                const listeners = created.ctx.get(listenerCtx);
                listeners.markdownUpdated((_, markdown) => {
                    // A document left holding nothing but empty paragraphs carries
                    // no text, so it is reported as an empty description rather
                    // than as a run of placeholders.
                    const normalized = withoutPlaceholders(markdown).trim() ? markdown : '';
                    currentValueRef.current = normalized;
                    onChangeRef.current(normalized);
                });
                listeners.stateUpdated((_, state) => {
                    setActiveBlock((previous) => {
                        const next = readActiveBlock(state);
                        return isSameTarget(previous, next) ? previous : next;
                    });
                    scheduleMeasure();
                });

                // `stateUpdated` skips the first state, so read the code block
                // under the caret once here as well.
                setActiveBlock(created.action((ctx) => readActiveBlock(ctx.get(editorViewCtx).state)));
                scheduleMeasure();
            })
            .catch((cause: unknown) => {
                console.error('Не удалось запустить редактор markdown', cause);
            });

        const observer = new ResizeObserver(scheduleMeasure);
        observer.observe(wrapper);

        return () => {
            disposed = true;
            editorRef.current = null;
            if (frame !== null) {
                window.cancelAnimationFrame(frame);
            }
            observer.disconnect();
            if (editor) {
                void editor.destroy();
            }
        };
    }, []);

    useEffect(() => {
        if (value === currentValueRef.current) {
            return;
        }

        currentValueRef.current = value;
        const editor = editorRef.current;
        if (editor) {
            editor.action((ctx) => setMarkdown(value, {addToHistory: false})(ctx));
        }
    }, [value]);

    const openLinkPopover = () => {
        setLinkAnchor(toolbarRef.current);
        setLinkHref('');
    };

    const closeLinkPopover = () => {
        setLinkAnchor(null);
    };

    const applyLink = () => {
        const href = linkHref.trim();
        if (href) {
            invoke(setLinkCommand.key, {href});
        } else {
            invoke(removeLinkCommand.key);
        }
        closeLinkPopover();
    };

    const applyCodeBlockLanguage = (language: string) => {
        if (!codeBlock) {
            return;
        }

        invoke(updateCodeBlockLanguageCommand.key, {pos: codeBlock.pos, language});
    };

    /** Runs one of the commands the table picker offers and closes that menu. */
    const runTableAction = <T,>(command: CmdKey<T>) => {
        invoke(command);
        setTableMenu(null);
    };

    /**
     * The menu pulls the focus out of the editor and its focus trap fights any
     * attempt to take it back while it is open. Hand the caret back once the
     * menu has finished closing so typing can continue in the same block.
     */
    const focusEditor = () => {
        const editor = editorRef.current;
        if (editor) {
            editor.action((ctx) => ctx.get(editorViewCtx).focus());
        }
    };

    /**
     * Runs a command that takes the block under the caret away, content and
     * all.
     */
    const removeActiveBlock = <T,>(command: CmdKey<T>) => {
        const editor = editorRef.current;
        if (!editor) {
            return;
        }

        invoke(command);
        // The block leaves the DOM along with whatever held the caret, so the
        // view has to ask for the focus back once the new block is on screen.
        window.requestAnimationFrame(() => {
            if (editorRef.current === editor) {
                focusEditor();
            }
        });
    };

    // A language typed with the ``` fence input rule is not necessarily one of
    // the bundled grammars, so keep it selectable instead of showing a blank.
    const languageOptions = codeBlock && codeBlock.language && !codeBlockLanguages.includes(codeBlock.language)
        ? [codeBlock.language, ...codeBlockLanguages]
        : codeBlockLanguages;

    const renderToolbarButton = (action: ToolbarAction) => {
        const blockedBy = action.unavailable?.(activeBlock) ?? null;

        return (
            <Tooltip key={action.title} title={blockedBy ?? action.title}>
                <span>
                    <IconButton
                        size="small"
                        aria-label={blockedBy ?? action.title}
                        disabled={blockedBy !== null}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => action.run(invoke, openLinkPopover)}
                    >
                        {action.icon}
                    </IconButton>
                </span>
            </Tooltip>
        );
    };

    return (
        <Box ref={wrapperRef} sx={{position: 'relative'}}>
            <Box
                ref={toolbarRef}
                sx={{display: 'flex', flexWrap: 'wrap', gap: 0.5, p: 0.5, borderBottom: '1px solid', borderColor: 'divider'}}
            >
                {toolbarActions.map(renderToolbarButton)}
            </Box>

            <Box
                ref={containerRef}
                sx={{
                    px: 1.5,
                    py: 1,
                    minHeight,
                    fontSize: '0.95rem',
                    '& .ProseMirror': {outline: 'none', minHeight},
                    // The same gap the rendered markdown gives a paragraph break.
                    '& .ProseMirror p': {m: 0, mb: 1},
                    ...codeBlockStyles,
                    '& .ProseMirror blockquote': {
                        pl: 1.5,
                        borderLeft: '3px solid',
                        borderColor: 'divider',
                        color: 'text.secondary'
                    },
                    // The stylesheet prosemirror-tables ships draws no borders and
                    // leaves the cell width to a variable nobody defines, so the
                    // grid and the minimum column width come from here instead.
                    '--default-cell-min-width': '80px',
                    '& .ProseMirror table': {mb: 1},
                    '& .ProseMirror th, & .ProseMirror td': {
                        p: 1,
                        border: '1px solid',
                        borderColor: 'divider'
                    },
                    '& .ProseMirror th': {textAlign: 'left'},
                    '& .ProseMirror td p:last-child, & .ProseMirror th p:last-child': {mb: 0},
                    [`& .markdown-code-block.${ACTIVE_CODE_BLOCK_CLASS}`]: (theme) => ({
                        borderColor: theme.palette.primary.main,
                        boxShadow: `0 0 0 1px ${theme.palette.primary.main}`
                    }),
                    [`& .ProseMirror table.${ACTIVE_TABLE_CLASS} th, & .ProseMirror table.${ACTIVE_TABLE_CLASS} td`]: {
                        borderColor: 'primary.main'
                    }
                }}
            />

            {codeBlock && pickerPosition && (
                <BlockPicker position={pickerPosition}>
                    <Tooltip title="Язык блока кода">
                        <Button
                            size="small"
                            endIcon={<ArrowDropDownIcon/>}
                            onClick={(event) => setLanguageMenu({anchor: event.currentTarget, block: codeBlock})}
                            sx={{
                                minWidth: 0,
                                px: 0.75,
                                height: `${BLOCK_PICKER_HEIGHT - 6}px`,
                                fontFamily: MONO_FONT,
                                fontSize: '0.75rem',
                                textTransform: 'none',
                                color: PICKER_CONTROL_COLOR
                            }}
                        >
                            {codeBlock.language || 'Язык'}
                        </Button>
                    </Tooltip>

                    <Tooltip title="Удалить блок кода">
                        <IconButton
                            size="small"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => removeActiveBlock(deleteCodeBlockCommand.key)}
                            sx={{p: 0.5}}
                        >
                            <DeleteOutlineIcon fontSize="small"/>
                        </IconButton>
                    </Tooltip>
                </BlockPicker>
            )}

            {table && pickerPosition && (
                <BlockPicker position={pickerPosition}>
                    <Tooltip title="Действия с таблицей">
                        <Button
                            size="small"
                            endIcon={<ArrowDropDownIcon/>}
                            onClick={(event) => setTableMenu({anchor: event.currentTarget})}
                            sx={{
                                minWidth: 0,
                                px: 0.75,
                                height: `${BLOCK_PICKER_HEIGHT - 6}px`,
                                fontSize: '0.75rem',
                                textTransform: 'none',
                                color: PICKER_CONTROL_COLOR
                            }}
                        >
                            <TableChartIcon fontSize="small" sx={{mr: 0.5}}/>
                            Таблица
                        </Button>
                    </Tooltip>

                    <Tooltip title="Удалить таблицу">
                        <IconButton
                            size="small"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => removeActiveBlock(deleteTableCommand.key)}
                            sx={{p: 0.5}}
                        >
                            <DeleteOutlineIcon fontSize="small"/>
                        </IconButton>
                    </Tooltip>
                </BlockPicker>
            )}

            <Menu
                anchorEl={tableMenu?.anchor ?? null}
                open={tableMenu !== null}
                onClose={() => setTableMenu(null)}
                // Without this the menu hands the focus back to its anchor
                // and the caret leaves the table.
                disableRestoreFocus
                TransitionProps={{onExited: focusEditor}}
            >
                <MenuItem onClick={() => runTableAction(addRowBeforeCommand.key)}>Добавить строку выше</MenuItem>
                <MenuItem onClick={() => runTableAction(addRowAfterCommand.key)}>Добавить строку ниже</MenuItem>
                <Divider/>
                <MenuItem onClick={() => runTableAction(addColBeforeCommand.key)}>Добавить столбец левее</MenuItem>
                <MenuItem onClick={() => runTableAction(addColAfterCommand.key)}>Добавить столбец правее</MenuItem>
                <Divider/>
                <MenuItem
                    disabled={table !== null && !table.canDeleteRow}
                    title={table && !table.canDeleteRow ? ROW_REMOVAL_HINT : undefined}
                    onClick={() => runTableAction(deleteRowCommand.key)}
                >
                    Удалить строку
                </MenuItem>
                <MenuItem
                    disabled={table !== null && !table.canDeleteColumn}
                    title={table && !table.canDeleteColumn ? COLUMN_REMOVAL_HINT : undefined}
                    onClick={() => runTableAction(deleteColumnCommand.key)}
                >
                    Удалить столбец
                </MenuItem>
            </Menu>

            {codeBlock && (
                <Menu
                    anchorEl={languageMenu?.anchor ?? null}
                    open={languageMenu !== null && languageMenu.block === codeBlock}
                    onClose={() => setLanguageMenu(null)}
                    // Without this the menu hands the focus back to its anchor
                    // and the caret leaves the code block.
                    disableRestoreFocus
                    TransitionProps={{onExited: focusEditor}}
                >
                    <MenuItem
                        selected={!codeBlock.language}
                        onClick={() => {
                            applyCodeBlockLanguage('');
                            setLanguageMenu(null);
                        }}
                    >
                        Без подсветки
                    </MenuItem>
                    {languageOptions.map((language) => (
                        <MenuItem
                            key={language}
                            selected={codeBlock.language === language}
                            onClick={() => {
                                applyCodeBlockLanguage(language);
                                setLanguageMenu(null);
                            }}
                        >
                            {language}
                        </MenuItem>
                    ))}
                </Menu>
            )}

            <Popover
                open={Boolean(linkAnchor)}
                anchorEl={linkAnchor}
                onClose={closeLinkPopover}
                anchorOrigin={{vertical: 'bottom', horizontal: 'left'}}
                transformOrigin={{vertical: 'top', horizontal: 'left'}}
            >
                <Box sx={{display: 'flex', gap: 1, p: 1.5}}>
                    <TextField
                        autoFocus
                        size="small"
                        label="URL"
                        value={linkHref}
                        onChange={(event) => setLinkHref(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                event.preventDefault();
                                applyLink();
                            }
                        }}
                        sx={{minWidth: 260}}
                    />
                    <IconButton size="small" onClick={applyLink}>
                        <LinkIcon fontSize="small"/>
                    </IconButton>
                </Box>
            </Popover>
        </Box>
    );
};
