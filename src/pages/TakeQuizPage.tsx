import {type ReactNode, useMemo, useState} from 'react';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    Container,
    Grid,
    Paper,
    Snackbar,
    Stack,
    Typography
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import HourglassFullIcon from '@mui/icons-material/HourglassFull';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import TimerIcon from '@mui/icons-material/Timer';
import RepeatIcon from '@mui/icons-material/Repeat';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LockIcon from '@mui/icons-material/Lock';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import LoginIcon from '@mui/icons-material/Login';
import {useLocation, useNavigate, useParams} from 'react-router';
import {useCreateSubmission, useGetQuizShort, useGetUserSubmissions} from '../api/generated';
import type {ShortQuizResponse} from '../api/generated/model';
import {useAuth} from '../auth/AuthContext.tsx';
import {QuizAttemptsList} from '../components/QuizAttemptsList.tsx';
import QuizStatus from '../components/QuizStatus.tsx';
import {ShareQuizButton} from '../components/ShareQuizButton.tsx';
import {MarkdownText} from '../components/markdown/MarkdownText.tsx';
import {formatHumanDuration, parseIsoDuration} from '../utils/duration.ts';
import {formatAccessMode} from '../utils/format.ts';

interface QuizStatusCopy {
    message: string;
    buttonLabel: string;
    buttonIcon: ReactNode;
}

// Черновик и завершённый тест рисуются той же карточкой, что и активный.
// Отличаются только поясняющий алерт над кнопкой, а также подпись и иконка кнопки.
const QUIZ_STATUS_COPY: Partial<Record<ShortQuizResponse['status'], QuizStatusCopy>> = {
    DRAFT: {
        message: 'Тест ещё не начался. Как только преподаватель его запустит, страница обновится сама.',
        buttonLabel: 'Тест ещё не начался',
        buttonIcon: <HourglassEmptyIcon/>
    },
    FINISHED: {
        message: 'Прием ответов на этот тест окончен.',
        buttonLabel: 'Тест завершён',
        buttonIcon: <HourglassFullIcon/>
    }
};

export const TakeQuizPage = () => {
    const { quizId: id } = useParams<{ quizId: string }>();

    if (!id) {
        throw new Error('Missing quizId param');
    }

    const navigate = useNavigate();

    const [notification, setNotification] = useState<{
        open: boolean;
        message: string;
        severity: 'success' | 'error';
    }>({
        open: false,
        message: '',
        severity: 'success'
    });

    const { data: quiz, isLoading, error } = useGetQuizShort(id, {
        query: {
            retry: false,
            // Черновик может стать активным в любой момент, поэтому опрашиваем сервер,
            // чтобы ученику не нужно было обновлять страницу вручную
            refetchInterval: (query) => (query.state.data?.status === 'DRAFT' ? 10000 : false)
        }
    });
    const { mutateAsync: startSubmission, isPending: isStarting } = useCreateSubmission();

    const location = useLocation();
    const { userId, isRegistered } = useAuth();
    const { data: submissionsData } = useGetUserSubmissions(
        { userId: userId ?? '', quizId: id },
        { query: { enabled: Boolean(userId) } }
    );

    const attempts = useMemo(() => {
        const chronological = [...(submissionsData?.submissions ?? [])].sort(
            (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
        );

        return chronological
            .map((submission, index) => ({ submission, number: index + 1 }))
            .reverse();
    }, [submissionsData]);

    const attemptsUsed = submissionsData?.submissions.length ?? 0;
    const maxAttempts = quiz?.maxAttempts ?? null;
    const remainingAttempts = maxAttempts === null ? null : Math.max(0, maxAttempts - attemptsUsed);
    const hasAttemptsLeft = remainingAttempts === null || remainingAttempts > 0;

    const handleStartAttempt = async () => {
        try {
            const submission = await startSubmission({ quizId: id });
            navigate(`/submissions/${submission.id}`);
        } catch {
            setNotification({
                open: true,
                message: 'Не удалось начать попытку. Возможно, исчерпан лимит попыток или возникла ошибка.',
                severity: 'error'
            });
        }
    };

    const handleAuthClick = () => {
        navigate('/login', { state: { from: location } });
    };

    if (isLoading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
                <CircularProgress />
            </Box>
        );
    }

    if (error || !quiz) {
        return (
            <Container sx={{ mt: 4 }}>
                <Alert severity="error">Тест не найден</Alert>
                <Button sx={{ mt: 2 }} variant="outlined" onClick={() => navigate('/')}>
                    На главную
                </Button>
            </Container>
        );
    }

    const requiresAuth = !quiz.allowAnonymous && !isRegistered;

    const statusCopy = QUIZ_STATUS_COPY[quiz.status];
    const startButtonLabel = isStarting
        ? 'Создание попытки...'
        : statusCopy
          ? statusCopy.buttonLabel
          : hasAttemptsLeft
            ? 'Начать попытку'
            : 'Попытки закончились';
    const startButtonIcon = isStarting ? (
        <CircularProgress size={22} color="inherit" />
    ) : statusCopy ? (
        statusCopy.buttonIcon
    ) : (
        <PlayArrowIcon />
    );

    const duration = parseIsoDuration(quiz.timeToComplete);
    const formattedDuration = quiz.timeToComplete
        ? formatHumanDuration(duration.hours, duration.minutes, duration.seconds)
        : 'Не ограничено';

    return (
        <Container maxWidth="md" sx={{ py: 6 }}>
            <Button
                variant="text"
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate('/')}
                sx={{ mb: 2 }}
            >
                Все тесты
            </Button>

            <Card elevation={2}>
                <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                        <Typography variant="h4" component="h1" fontWeight={700}>
                            {quiz.name}
                        </Typography>
                        <QuizStatus status={quiz.status} />
                        <ShareQuizButton quizId={id} quizName={quiz.name} />
                    </Box>

                    {quiz.description && (
                        <MarkdownText
                            value={quiz.description}
                            sx={{ mb: 4, color: 'text.secondary', fontSize: '1rem' }}
                        />
                    )}

                    <Grid container spacing={2} sx={{ mb: 4 }}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Paper
                                variant="outlined"
                                sx={{ p: 2.5, textAlign: 'center', borderRadius: 2 }}
                            >
                                <HelpOutlineIcon color="primary" sx={{ fontSize: 32, mb: 1 }} />
                                <Typography variant="body2" color="text.secondary">
                                    Количество вопросов
                                </Typography>
                                <Typography variant="h6" fontWeight={600}>
                                    {quiz.numberOfQuestions}
                                </Typography>
                            </Paper>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Paper
                                variant="outlined"
                                sx={{ p: 2.5, textAlign: 'center', borderRadius: 2 }}
                            >
                                <TimerIcon color="primary" sx={{ fontSize: 32, mb: 1 }} />
                                <Typography variant="body2" color="text.secondary">
                                    Время на прохождение
                                </Typography>
                                <Typography variant="h6" fontWeight={600}>
                                    {formattedDuration}
                                </Typography>
                            </Paper>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Paper
                                variant="outlined"
                                sx={{ p: 2.5, textAlign: 'center', borderRadius: 2 }}
                            >
                                <RepeatIcon color="primary" sx={{ fontSize: 32, mb: 1 }} />
                                <Typography variant="body2" color="text.secondary">
                                    {maxAttempts ? 'Осталось попыток' : 'Количество попыток'}
                                </Typography>
                                <Typography variant="h6" fontWeight={600}>
                                    {maxAttempts
                                        ? `${remainingAttempts} из ${maxAttempts}`
                                        : 'Не ограничено'}
                                </Typography>
                            </Paper>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Paper
                                variant="outlined"
                                sx={{ p: 2.5, textAlign: 'center', borderRadius: 2 }}
                            >
                                {quiz.allowAnonymous
                                    ? <LockOpenIcon color="primary" sx={{ fontSize: 32, mb: 1 }} />
                                    : <LockIcon color="primary" sx={{ fontSize: 32, mb: 1 }} />}
                                <Typography variant="body2" color="text.secondary">
                                    Доступ
                                </Typography>
                                <Typography variant="h6" fontWeight={600}>
                                    {formatAccessMode(quiz.allowAnonymous)}
                                </Typography>
                            </Paper>
                        </Grid>
                    </Grid>

                    {statusCopy && (
                        <Alert severity="info" icon={statusCopy.buttonIcon} sx={{ mb: 3 }}>
                            {statusCopy.message}
                        </Alert>
                    )}

                    {requiresAuth ? (
                        <Stack spacing={2.5} alignItems="center" sx={{ mt: 4 }}>
                            <Alert
                                severity="info"
                                icon={<LockIcon fontSize="inherit" />}
                                sx={{ maxWidth: 460 }}
                            >
                                <Typography variant="subtitle2" fontWeight={600}>
                                    Тест доступен только авторизованным пользователям
                                </Typography>
                                <Typography variant="body2">
                                    Войдите или зарегистрируйтесь, чтобы начать прохождение.
                                </Typography>
                            </Alert>
                            <Button
                                variant="contained"
                                size="large"
                                startIcon={<LoginIcon />}
                                onClick={handleAuthClick}
                                sx={{ px: 5, py: 1.8, fontSize: '1.1rem', borderRadius: 2 }}
                            >
                                Войти / Зарегистрироваться
                            </Button>
                        </Stack>
                    ) : (
                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                            <Button
                                variant="contained"
                                size="large"
                                startIcon={startButtonIcon}
                                disabled={isStarting || Boolean(statusCopy) || !hasAttemptsLeft}
                                onClick={handleStartAttempt}
                                sx={{ px: 5, py: 1.8, fontSize: '1.1rem', borderRadius: 2 }}
                            >
                                {startButtonLabel}
                            </Button>
                        </Box>
                    )}
                </CardContent>
            </Card>

            {userId && !requiresAuth && (
                <QuizAttemptsList
                    attempts={attempts}
                    bestSubmissionId={submissionsData?.bestSubmissionId}
                    hasAttemptsLeft={hasAttemptsLeft}
                />
            )}

            <Snackbar
                open={notification.open}
                autoHideDuration={5000}
                onClose={() => setNotification((prev) => ({ ...prev, open: false }))}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert
                    onClose={() => setNotification((prev) => ({ ...prev, open: false }))}
                    severity={notification.severity}
                    sx={{ width: '100%', boxShadow: 3 }}
                >
                    {notification.message}
                </Alert>
            </Snackbar>
        </Container>
    );
};
