import {
    Alert,
    Card,
    CardContent,
    Chip,
    List,
    ListItemButton,
    ListItemText,
    Stack,
    Tooltip,
    Typography
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import {Link} from 'react-router';
import type {SubmissionResponse} from '../api/generated/model';
import {SubmissionStatusChip} from './stats/SubmissionStatusChip.tsx';
import {formatDateTime, formatNumber} from '../utils/format.ts';

export interface QuizAttempt {
    submission: SubmissionResponse;
    number: number;
}

interface QuizAttemptsListProps {
    attempts: QuizAttempt[];
    bestSubmissionId?: string | null;
    hasAttemptsLeft: boolean;
}

export const QuizAttemptsList = ({attempts, bestSubmissionId, hasAttemptsLeft}: QuizAttemptsListProps) => {
    return (
        <Card elevation={2} sx={{ mt: 3 }}>
            <CardContent sx={{ p: 4 }}>
                <Typography variant="h5" component="h2" fontWeight={700} gutterBottom>
                    Мои попытки
                </Typography>

                {!hasAttemptsLeft && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                        Вы использовали все доступные попытки этого теста.
                    </Alert>
                )}

                {attempts.length === 0 ? (
                    <Typography color="text.secondary">
                        Вы ещё не проходили этот тест
                    </Typography>
                ) : (
                    <List disablePadding>
                        {attempts.map(({ submission, number }) => {
                            const isBest = submission.id === bestSubmissionId;
                            const hasScore =
                                submission.score !== null && submission.score !== undefined;

                            return (
                                <ListItemButton
                                    key={submission.id}
                                    component={Link}
                                    to={`/submissions/${submission.id}`}
                                    divider
                                    sx={{
                                        borderRadius: 1,
                                        bgcolor: isBest ? 'action.selected' : 'transparent'
                                    }}
                                >
                                    {isBest && (
                                        <Tooltip title="Лучшая попытка: её балл учитывается в статистике">
                                            <EmojiEventsIcon color="warning" sx={{ mr: 1.5 }} />
                                        </Tooltip>
                                    )}
                                    <ListItemText
                                        primary={`Попытка №${number}`}
                                        secondary={formatDateTime(submission.startedAt)}
                                    />
                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        alignItems="center"
                                        flexWrap="wrap"
                                        useFlexGap
                                        sx={{ ml: 2 }}
                                    >
                                        {isBest && (
                                            <Chip size="small" color="warning" label="Лучшая" />
                                        )}
                                        <SubmissionStatusChip status={submission.status} />
                                        {hasScore && (
                                            <Chip
                                                size="small"
                                                color="success"
                                                variant="outlined"
                                                label={`Балл: ${formatNumber(submission.score)}`}
                                            />
                                        )}
                                    </Stack>
                                </ListItemButton>
                            );
                        })}
                    </List>
                )}
            </CardContent>
        </Card>
    );
};
