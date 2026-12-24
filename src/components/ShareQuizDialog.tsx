import {useEffect, useRef, useState} from 'react';
import {
    Alert,
    Box,
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    InputAdornment,
    Paper,
    Stack,
    TextField,
    Tooltip,
    Typography
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import {QuizQrCode} from './QuizQrCode.tsx';
import {buildQuizUrl, isPublicAppUrlConfigured} from '../utils/appUrl.ts';

const COPY_FEEDBACK_MS = 2000;

interface ShareQuizDialogProps {
    open: boolean;
    onClose: () => void;
    quizId: string;
    quizName: string;
}

export const ShareQuizDialog = ({open, onClose, quizId, quizName}: ShareQuizDialogProps) => {
    const [copied, setCopied] = useState(false);
    const [copyFailed, setCopyFailed] = useState(false);
    const copyFeedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (copyFeedbackTimer.current) {
                clearTimeout(copyFeedbackTimer.current);
            }
        };
    }, []);

    const isUrlConfigured = isPublicAppUrlConfigured();
    const quizUrl = isUrlConfigured ? buildQuizUrl(quizId) : '';

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(quizUrl);
            setCopyFailed(false);
            setCopied(true);

            if (copyFeedbackTimer.current) {
                clearTimeout(copyFeedbackTimer.current);
            }
            copyFeedbackTimer.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
        } catch {
            setCopied(false);
            setCopyFailed(true);
        }
    };

    const handleOpenInNewTab = () => {
        window.open(quizUrl, '_blank', 'noopener,noreferrer');
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle>
                <Stack direction="row" alignItems="center" spacing={1}>
                    <Tooltip title={quizName}>
                        <Typography
                            variant="h6"
                            sx={{
                                flexGrow: 1,
                                fontWeight: 600,
                                lineHeight: 1.3,
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden'
                            }}
                        >
                            {quizName}
                        </Typography>
                    </Tooltip>
                    <IconButton onClick={onClose} aria-label="Закрыть">
                        <CloseIcon/>
                    </IconButton>
                </Stack>
            </DialogTitle>
            <DialogContent>
                {!isUrlConfigured ? (
                    <Alert severity="error">
                        Адрес приложения не настроен. Укажите VITE_PUBLIC_APP_URL в файле .env
                    </Alert>
                ) : (
                    <Stack spacing={2} sx={{pt: 2}}>
                        <TextField
                            fullWidth
                            label="Ссылка на тест"
                            value={quizUrl}
                            slotProps={{
                                input: {
                                    readOnly: true,
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                onClick={handleCopy}
                                                aria-label={copied ? 'Ссылка скопирована' : 'Скопировать ссылку'}
                                                size="small"
                                                color={copied ? 'success' : 'default'}
                                            >
                                                {copied
                                                    ? <CheckIcon fontSize="small"/>
                                                    : <ContentCopyIcon fontSize="small"/>}
                                            </IconButton>
                                            <IconButton
                                                onClick={handleOpenInNewTab}
                                                aria-label="Открыть в новой вкладке"
                                                size="small"
                                            >
                                                <OpenInNewIcon fontSize="small"/>
                                            </IconButton>
                                        </InputAdornment>
                                    )
                                }
                            }}
                            onFocus={(event) => event.currentTarget.select()}
                        />

                        {copyFailed && (
                            <Alert severity="error">
                                Не удалось скопировать ссылку. Скопируйте её вручную.
                            </Alert>
                        )}

                        <Box sx={{display: 'flex', justifyContent: 'center'}}>
                            <Paper
                                variant="outlined"
                                sx={{p: 0.5, bgcolor: '#fff', borderRadius: '10px', display: 'inline-flex'}}
                            >
                                <QuizQrCode value={quizUrl}/>
                            </Paper>
                        </Box>
                    </Stack>
                )}
            </DialogContent>
        </Dialog>
    );
};
