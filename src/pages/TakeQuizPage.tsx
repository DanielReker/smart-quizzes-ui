import {useMemo, useState} from 'react';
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
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import TimerIcon from '@mui/icons-material/Timer';
import RepeatIcon from '@mui/icons-material/Repeat';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LockIcon from '@mui/icons-material/Lock';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import LoginIcon from '@mui/icons-material/Login';
import {useLocation, useNavigate, useParams} from 'react-router';
import {useCreateSubmission, useGetQuizShort, useGetUserSubmissions} from '../api/generated';
import {useAuth} from '../auth/AuthContext.tsx';
import {QuizAttemptsList} from '../components/QuizAttemptsList.tsx';
import QuizStatus from '../components/QuizStatus.tsx';
import {formatHumanDuration, parseIsoDuration} from '../utils/duration.ts';
import {formatAccessMode} from '../utils/format.ts';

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

    const { data: quiz, isLoading, error } = useGetQuizShort(id);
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

    if (quiz.status === 'DRAFT') {
        return (
            <Container maxWidth="sm" sx={{ mt: 6 }}>
                <Card sx={{ p: 4, textAlign: 'center' }}>
                    <Typography variant="h5" gutterBottom>
                        Тест ещё не начался
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        Данный тест находится в статусе черновика и пока недоступен для прохождения.
                    </Typography>
                    <Stack direction="row" spacing={2} justifyContent="center">
                        <Button variant="outlined" onClick={() => navigate('/')}>
                            На главную
                        </Button>
                        <Button
                            variant="contained"
                            onClick={() => navigate(`/quizzes/${id}/edit`)}
                        >
                            Перейти к редактированию
                        </Button>
                    </Stack>
                </Card>
            </Container>
        );
    }

    if (quiz.status === 'FINISHED') {
        return (
            <Container maxWidth="sm" sx={{ mt: 6 }}>
                <Card sx={{ p: 4, textAlign: 'center' }}>
                    <Typography variant="h5" gutterBottom>
                        Тест уже завершён
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        Прием ответов на этот тест окончен.
                    </Typography>
                    <Stack direction="row" spacing={2} justifyContent="center">
                        <Button variant="outlined" onClick={() => navigate('/')}>
                            На главную
                        </Button>
                        <Button
                            variant="contained"
                            onClick={() => navigate(`/quizzes/${id}/stats`)}
                        >
                            Просмотреть статистику
                        </Button>
                    </Stack>
                </Card>

                {userId && !requiresAuth && (
                    <QuizAttemptsList
                        attempts={attempts}
                        bestSubmissionId={submissionsData?.bestSubmissionId}
                        hasAttemptsLeft={hasAttemptsLeft}
                    />
                )}
            </Container>
        );
    }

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
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                        <Typography variant="h4" component="h1" fontWeight={700}>
                            {quiz.name}
                        </Typography>
                        <QuizStatus status={quiz.status} />
                    </Box>

                    {quiz.description && (
                        <Typography
                            variant="body1"
                            color="text.secondary"
                            sx={{ mb: 4, whiteSpace: 'pre-line' }}
                        >
                            {quiz.description}
                        </Typography>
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
                                startIcon={
                                    isStarting ? (
                                        <CircularProgress size={22} color="inherit" />
                                    ) : (
                                        <PlayArrowIcon />
                                    )
                                }
                                disabled={isStarting || !hasAttemptsLeft}
                                onClick={handleStartAttempt}
                                sx={{ px: 5, py: 1.8, fontSize: '1.1rem', borderRadius: 2 }}
                            >
                                {isStarting
                                    ? 'Создание попытки...'
                                    : hasAttemptsLeft
                                        ? 'Начать попытку'
                                        : 'Попытки закончились'}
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
