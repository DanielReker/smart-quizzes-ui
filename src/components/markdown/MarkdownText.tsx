import {Box} from '@mui/material';
import type {SxProps, Theme} from '@mui/material';
import ReactMarkdown from 'react-markdown';
import type {Components, ExtraProps} from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import {codeBlockStyles} from './codeBlockStyles.ts';
import {ReadOnlyCodeBlock} from './ReadOnlyCodeBlock.tsx';

interface MarkdownTextProps {
    value: string | null | undefined;
    sx?: SxProps<Theme>;
}

const inlineCodeStyle = {
    bgcolor: 'grey.100',
    px: 0.5,
    py: 0.25,
    borderRadius: 1,
    fontSize: '0.85em'
};

/** Typography and spacing for the block elements markdown produces. */
const blockStyles: SxProps<Theme> = {
    '& p': {m: 0, mb: 1},
    '& h1': {fontSize: '1.5rem', fontWeight: 700, m: 0, mb: 1},
    '& h2': {fontSize: '1.3rem', fontWeight: 700, m: 0, mb: 1},
    '& h3': {fontSize: '1.15rem', fontWeight: 600, m: 0, mb: 1},
    '& h4': {fontSize: '1.05rem', fontWeight: 600, m: 0, mb: 1},
    '& h5': {fontSize: '1rem', fontWeight: 600, m: 0, mb: 1},
    '& h6': {fontSize: '0.95rem', fontWeight: 600, m: 0, mb: 1},
    '& ul, & ol': {m: 0, mb: 1, pl: 3},
    '& li': {mb: 0.25},
    '& blockquote': {
        m: 0,
        mb: 1,
        pl: 2,
        borderLeft: '4px solid',
        borderColor: 'divider',
        color: 'text.secondary'
    },
    '& pre': {
        m: 0,
        mb: 1,
        p: 1.5,
        overflowX: 'auto',
        borderRadius: 1,
        bgcolor: 'grey.100',
        fontSize: '0.85rem',
        lineHeight: 1.6
    },
    '& code': inlineCodeStyle,
    '& pre code': {p: 0, bgcolor: 'transparent', fontSize: 'inherit'},
    '& th, & td': {p: 1, border: '1px solid', borderColor: 'divider'},
    '& th': {textAlign: 'left'},
    '& hr': {border: 'none', borderTop: '1px solid', borderColor: 'divider', my: 2},
    '& img': {maxWidth: '100%'},
    '& > :last-child': {mb: 0}
};

/** A fenced code block opener or closer. */
const fencePattern = /^\s*(?:`{3,}|~{3,})/;
/** A line holding nothing but the editor's empty-paragraph placeholder. */
const emptyLinePattern = /^\s*<br\s*\/?>\s*$/i;

/**
 * The language and the text of a fenced code block. Markdown always puts the
 * code of a fence inside a `code` element, so a `pre` holding no such element
 * is not a code block after all.
 */
const readCodeBlock = (node: ExtraProps['node']): {value: string; language: string | null} | null => {
    if (!node) {
        return null;
    }

    for (const child of node.children) {
        if (child.type !== 'element' || child.tagName !== 'code') {
            continue;
        }

        const language = child.properties.className
            ?.find((name) => name.startsWith('language-'))
            ?.slice('language-'.length) ?? null;
        const source = child.children.map((part) => (part.type === 'text' ? part.value : '')).join('');

        return {
            // A fence always ends with a line break before its closing marker,
            // and the editor never keeps one, so the block shows the same text.
            value: source.endsWith('\n') ? source.slice(0, -1) : source,
            language
        };
    }

    return null;
};

/**
 * The editor writes an empty paragraph as a lone `<br />` so that the paragraph
 * survives a round trip through markdown. Markdown renderers print raw HTML as
 * text, so those placeholders become a non-breaking space, which takes up the
 * line an empty paragraph would without printing anything. Code blocks keep
 * their text untouched.
 */
const withEmptyLinesRendered = (markdown: string) => {
    let insideCodeBlock = false;

    return markdown
        .split('\n')
        .map((line) => {
            if (fencePattern.test(line)) {
                insideCodeBlock = !insideCodeBlock;
                return line;
            }

            return insideCodeBlock ? line : line.replace(emptyLinePattern, '\u00a0');
        })
        .join('\n');
};

const components: Components = {
    a: ({href, title, children}) => (
        <a href={href} title={title} target="_blank" rel="noreferrer">
            {children}
        </a>
    ),
    pre: ({node, children}) => {
        const block = readCodeBlock(node);

        return block
            ? <ReadOnlyCodeBlock value={block.value} language={block.language}/>
            : <pre>{children}</pre>;
    },
    table: ({children}) => (
        <Box component="div" sx={{overflowX: 'auto', mb: 1}}>
            <Box
                component="table"
                sx={{borderCollapse: 'collapse', width: '100%', fontSize: '0.9rem'}}
            >
                {children}
            </Box>
        </Box>
    )
};

export const MarkdownText = ({value, sx}: MarkdownTextProps) => {
    if (!value || !value.trim()) {
        return null;
    }

    return (
        <Box
            sx={{
                ...blockStyles,
                ...codeBlockStyles,
                ...sx
            }}
        >
            <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkBreaks]}
                components={components}
            >
                {withEmptyLinesRendered(value)}
            </ReactMarkdown>
        </Box>
    );
};
