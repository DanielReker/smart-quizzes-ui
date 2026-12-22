import {Box, Button, Paper, Typography} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import {useState} from 'react';
import {MarkdownEditorBody} from './MarkdownEditorBody.tsx';
import {MarkdownText} from './MarkdownText.tsx';

interface MarkdownEditorProps {
    value: string | null | undefined;
    onChange: (markdown: string | null) => void;
    label?: string;
    addLabel?: string;
    removeLabel?: string;
    disabled?: boolean;
    error?: boolean;
    helperText?: string;
    minHeight?: number;
}

/**
 * Markdown field with three explicit states: nothing set, the editor open, and
 * the rendered markdown. The user moves between them with the buttons instead of
 * by clicking into the field.
 */
export const MarkdownEditor = ({
    value,
    onChange,
    label,
    addLabel = 'Добавить описание',
    removeLabel = 'Удалить описание',
    disabled = false,
    error = false,
    helperText,
    minHeight = 120
}: MarkdownEditorProps) => {
    const [isEditing, setIsEditing] = useState(false);
    const hasValue = Boolean(value && value.trim());

    const openEditor = () => {
        if (!hasValue) {
            onChange('');
        }
        setIsEditing(true);
    };

    const closeEditor = () => {
        if (!hasValue) {
            onChange(null);
        }
        setIsEditing(false);
    };

    const clearValue = () => {
        onChange(null);
        setIsEditing(false);
    };

    const borderColor = error ? 'error.main' : 'divider';

    return (
        <Box sx={{width: '100%'}}>
            {label && (
                <Typography
                    variant="caption"
                    sx={{display: 'block', mb: 0.5, color: error ? 'error.main' : 'text.secondary'}}
                >
                    {label}
                </Typography>
            )}

            {!hasValue && !isEditing ? (
                <Button
                    size="small"
                    startIcon={<AddIcon/>}
                    onClick={openEditor}
                    disabled={disabled}
                    sx={{textTransform: 'none'}}
                >
                    {addLabel}
                </Button>
            ) : isEditing ? (
                <Paper
                    variant="outlined"
                    sx={{borderColor, borderWidth: 1, borderRadius: 1, overflow: 'hidden'}}
                >
                    <Box
                        sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 1,
                            px: 1,
                            py: 0.75,
                            borderBottom: '1px solid',
                            borderColor: 'divider',
                            bgcolor: 'grey.50'
                        }}
                    >
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={<CheckIcon/>}
                            onClick={closeEditor}
                            sx={{textTransform: 'none'}}
                        >
                            Завершить редактирование
                        </Button>
                        <Button
                            size="small"
                            color="error"
                            startIcon={<DeleteOutlineIcon/>}
                            onClick={clearValue}
                            sx={{textTransform: 'none'}}
                        >
                            {removeLabel}
                        </Button>
                    </Box>

                    <MarkdownEditorBody
                        value={value ?? ''}
                        onChange={onChange}
                        minHeight={minHeight}
                    />
                </Paper>
            ) : (
                <Paper
                    variant="outlined"
                    sx={{p: 1.5, borderColor, borderWidth: 1, borderRadius: 1}}
                >
                    <MarkdownText value={value} sx={{fontSize: '0.95rem'}}/>

                    {!disabled && (
                        <Box sx={{display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 1}}>
                            <Button
                                size="small"
                                startIcon={<EditIcon/>}
                                onClick={openEditor}
                                sx={{textTransform: 'none'}}
                            >
                                Редактировать
                            </Button>
                            <Button
                                size="small"
                                color="error"
                                startIcon={<DeleteOutlineIcon/>}
                                onClick={clearValue}
                                sx={{textTransform: 'none'}}
                            >
                                {removeLabel}
                            </Button>
                        </Box>
                    )}
                </Paper>
            )}

            {helperText && (
                <Typography
                    variant="caption"
                    sx={{display: 'block', mt: 0.5, color: error ? 'error.main' : 'text.secondary'}}
                >
                    {helperText}
                </Typography>
            )}
        </Box>
    );
};
