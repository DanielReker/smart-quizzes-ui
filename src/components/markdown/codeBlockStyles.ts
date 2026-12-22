import type {SxProps, Theme} from '@mui/material';

/** The monospace stack every code block uses, edited or read only. */
export const MONO_FONT = '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';

/**
 * The look of a code block. The editor and the read-only rendering both spread
 * it, so a block reads the same way whether it is being edited or not.
 */
export const codeBlockStyles = {
    '& .markdown-code-block': {
        mb: 1,
        bgcolor: 'grey.100',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        overflow: 'hidden',
        fontFamily: MONO_FONT,
        fontSize: '0.85rem',
        '& .cm-editor': {
            bgcolor: 'transparent',
            border: 'none',
            fontFamily: 'inherit',
            fontSize: 'inherit',
            // The border of the block already marks it.
            outline: 'none',
            height: 'auto'
        },
        '& .cm-scroller': {
            fontFamily: 'inherit',
            lineHeight: 1.6
        },
        '& .cm-content': {
            padding: '8px 0'
        },
        '& .cm-line': {
            padding: '0 12px'
        },
        '& .cm-gutters': {
            bgcolor: 'transparent',
            color: 'text.secondary',
            border: 'none',
            borderRight: '1px solid',
            borderRightColor: 'divider'
        },
        '& .cm-activeLineGutter': {
            bgcolor: 'transparent',
            color: 'text.primary'
        }
    }
} satisfies SxProps<Theme>;
