import {useMemo} from 'react';
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Tooltip,
    Typography
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import {useNavigate} from 'react-router';
import {useGetUserSubmissions} from '../../api/generated';
import type {QuizUserStatsDto, SubmissionResponse} from '../../api/generated/model';
import {formatDateTime, formatFullName, formatNumber, formatScore, pluralize} from '../../utils/format.ts';
import {SubmissionStatusChip} from './SubmissionStatusChip.tsx';

interface UserSubmissionsDialogProps {
    quizId: string;
    user: QuizUserStatsDto | null;
    maxTotalScore?: number | null;
    maxScoresByQuestionName?: Map<string, number>;
    open: boolean;
    onClose: () => void;
}

export const UserSubmissionsDialog = ({
    quizId,
    user,
    maxTotalScore,
    maxScoresByQuestionName,
    open,
    onClose
}: UserSubmissionsDialogProps) => {
    const navigate = useNavigate();
    const userId = user?.userId ?? '';

    const {data, isPending, isError} = useGetUserSubmissions(
        {userId, quizId},
        {query: {enabled: open && Boolean(userId)}}
    );

    const submissions = useMemo(
        () =>
            [...(data?.submissions ?? [])].sort(
                (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
            ),
        [data]
    );

    const handleOpenSubmission = (submissionId: string) => {
        onClose();
        navigate(`/submissions/${submissionId}`);
    };

    const renderSubmission = (submission: SubmissionResponse, index: number) => {
        const isBest = submission.id === data?.bestSubmissionId;
        const hasScore = submission.score !== null && submission.score !== undefined;

        return (
            <Paper
                key={submission.id}
                variant="outlined"
                sx={{
                    p: 2,
                    borderColor: isBest ? 'warning.main' : 'divider',
                    borderWidth: isBest ? 2 : 1
                }}
            >
                <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                    useFlexGap
                    sx={{mb: 1.5}}
                >
                    <Typography variant="subtitle1" fontWeight={600}>
                        {`Попытка №${index + 1}`}
                    </Typography>
                    {isBest && (
                        <Tooltip title="Лучшая попытка: её балл учитывается в статистике">
                            <EmojiEventsIcon color="warning"/>
                        </Tooltip>
                    )}
                    <SubmissionStatusChip status={submission.status}/>
                    <Typography variant="body2" color="text.secondary">
                        {formatDateTime(submission.startedAt)}
                    </Typography>
                    <Box sx={{flexGrow: 1}}/>
                    {hasScore && (
                        <Chip
                            size="small"
                            color={isBest ? 'warning' : 'default'}
                            label={`Балл: ${formatScore(submission.score, maxTotalScore)}`}
                        />
                    )}
                    <Button
                        size="small"
                        endIcon={<OpenInNewIcon/>}
                        onClick={() => handleOpenSubmission(submission.id)}
                    >
                        Открыть
                    </Button>
                </Stack>

                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Вопрос</TableCell>
                            <TableCell align="right" sx={{width: 100}}>Балл</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {submission.answers.map((answer) => (
                            <TableRow key={answer.id}>
                                <TableCell>{answer.questionName}</TableCell>
                                <TableCell align="right">
                                    {answer.score === null || answer.score === undefined
                                        ? '—'
                                        : formatScore(
                                            answer.score,
                                            maxScoresByQuestionName?.get(answer.questionName)
                                        )}
                                </TableCell>
                            </TableRow>
                        ))}
                        {submission.answers.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={2} align="center" sx={{py: 2}}>
                                    <Typography variant="body2" color="text.secondary">
                                        Ответов пока нет
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Paper>
        );
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" scroll="body">
            <DialogTitle>
                <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="h6" sx={{flexGrow: 1}}>
                        {user ? formatFullName(user.fullName) : 'Попытки участника'}
                    </Typography>
                    <IconButton onClick={onClose} aria-label="Закрыть">
                        <CloseIcon/>
                    </IconButton>
                </Stack>
            </DialogTitle>
            <DialogContent dividers>
                {user && (
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{mb: 2}}>
                        {user.place !== null && user.place !== undefined && (
                            <Chip size="small" label={`Место: ${user.place}`}/>
                        )}
                        <Chip
                            size="small"
                            variant="outlined"
                            label={`${user.attemptsCount} ${pluralize(user.attemptsCount, ['попытка', 'попытки', 'попыток'])}`}
                        />
                        <Chip size="small" variant="outlined" label={`Балл: ${formatScore(user.totalScore, maxTotalScore)}`}/>
                        <Chip
                            size="small"
                            variant="outlined"
                            label={`Использовано подсказок: ${formatNumber(user.hintsUsedCount, 0)}`}
                        />
                    </Stack>
                )}

                {isPending && (
                    <Box sx={{display: 'flex', justifyContent: 'center', py: 4}}>
                        <CircularProgress/>
                    </Box>
                )}

                {isError && <Alert severity="error">Не удалось загрузить попытки участника</Alert>}

                {!isPending && !isError && submissions.length === 0 && (
                    <Typography color="text.secondary">Участник ещё не проходил этот тест</Typography>
                )}

                <Stack spacing={2}>
                    {submissions.map(renderSubmission)}
                </Stack>
            </DialogContent>
        </Dialog>
    );
};
