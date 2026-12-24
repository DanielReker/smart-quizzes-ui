import {useMemo, useState} from 'react';
import {
    Alert,
    Box,
    Button,
    Divider,
    Grid,
    Paper,
    Skeleton,
    Snackbar,
    Stack,
    Tab,
    Tabs,
    Typography
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupsIcon from '@mui/icons-material/Groups';
import StopCircleIcon from '@mui/icons-material/StopCircle';
import {Navigate, useNavigate, useParams} from 'react-router';
import {useQueryClient} from '@tanstack/react-query';
import {
    getGetQuizQueryKey,
    getGetQuizShortQueryKey,
    getGetQuizStatsQueryKey,
    useFinishQuiz,
    useGetQuizShort,
    useGetQuizStats
} from '../api/generated';
import type {QuizUserStatsDto} from '../api/generated/model';
import {QuizAccessDenied} from '../components/QuizAccessDenied.tsx';
import QuizStatus from '../components/QuizStatus.tsx';
import {ShareQuizButton} from '../components/ShareQuizButton.tsx';
import {MarkdownText} from '../components/markdown/MarkdownText.tsx';
import {QuestionsStatsTable} from '../components/stats/QuestionsStatsTable.tsx';
import {UserSubmissionsDialog} from '../components/stats/UserSubmissionsDialog.tsx';
import {UsersStatsTable} from '../components/stats/UsersStatsTable.tsx';
import {isForbidden} from '../utils/apiError.ts';
import {formatNumber} from '../utils/format.ts';

type StatsTab = 'users' | 'questions';

interface MetricProps {
    label: string;
    value: string;
}

const Metric = ({label, value}: MetricProps) => (
    <Grid size={{xs: 6, md: 3}}>
        <Typography variant="h6" fontWeight={700} lineHeight={1.2}>
            {value}
        </Typography>
        <Typography variant="caption" color="text.secondary">
            {label}
        </Typography>
    </Grid>
);

export const StatsPage = () => {
    const {quizId: id} = useParams<{ quizId: string }>();

    if (!id) {
        throw new Error('Missing quizId param');
    }

    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<StatsTab>('users');
    const [selectedUser, setSelectedUser] = useState<QuizUserStatsDto | null>(null);
    const [finishError, setFinishError] = useState(false);

    const {data: quiz, isLoading: isQuizLoading, error: quizError} = useGetQuizShort(id, {
        query: {retry: false}
    });
    const {
        data: stats,
        isLoading: isStatsLoading,
        isError: isStatsError,
        error: statsError
    } = useGetQuizStats(id, {
        query: {
            retry: false,
            refetchInterval: (query) => {
                if (isForbidden(query.state.error)) {
                    return false;
                }
                return quiz?.status === 'ACTIVE' ? 2000 : false;
            },
            refetchIntervalInBackground: true
        }
    });
    const {mutateAsync: finishQuiz, isPending: isFinishing} = useFinishQuiz();

    const handleFinishQuiz = async () => {
        try {
            await finishQuiz({quizId: id});
            await queryClient.invalidateQueries({queryKey: getGetQuizShortQueryKey(id)});
            await queryClient.invalidateQueries({queryKey: getGetQuizQueryKey(id)});
            await queryClient.invalidateQueries({queryKey: getGetQuizStatsQueryKey(id)});
        } catch {
            setFinishError(true);
        }
    };

    const maxScoresByQuestionName = useMemo(() => {
        const maxScores = new Map<string, number>();
        stats?.questionStats.forEach((question) => {
            maxScores.set(question.name, question.maxScore);
        });
        return maxScores;
    }, [stats]);

    if (quizError) {
        if (isForbidden(quizError)) {
            return (
                <QuizAccessDenied
                    title="Нет доступа к тесту"
                    description="Этот тест принадлежит другому пользователю."
                />
            );
        }

        return (
            <Box sx={{py: 4}}>
                <Alert severity="error">Не удалось загрузить тест</Alert>
                <Button sx={{mt: 2}} variant="outlined" onClick={() => navigate('/')}>
                    На главную
                </Button>
            </Box>
        );
    }

    if (quiz?.status === 'DRAFT') {
        return <Navigate to={`/quizzes/${id}/edit`} replace/>;
    }

    if (isQuizLoading || (isStatsLoading && !stats)) {
        return (
            <Box sx={{py: 4}}>
                <Skeleton variant="text" width="40%" height={48}/>
                <Skeleton variant="rounded" height={110} sx={{mt: 3}}/>
                <Skeleton variant="rounded" height={320} sx={{mt: 3}}/>
            </Box>
        );
    }

    if (isStatsError || !stats) {
        if (isForbidden(statsError)) {
            return (
                <QuizAccessDenied
                    title="Нет доступа к статистике"
                    description="Статистику этого теста видит только его автор."
                />
            );
        }

        return (
            <Box sx={{py: 4}}>
                <Alert severity="error">Не удалось загрузить статистику теста</Alert>
                <Button sx={{mt: 2}} variant="outlined" onClick={() => navigate('/')}>
                    На главную
                </Button>
            </Box>
        );
    }

    const userStats = stats.userStats ?? [];
    const questionStats = stats.questionStats ?? [];
    const overallStats = stats.overallStats;
    const attemptsLimit = quiz?.maxAttempts ? String(quiz.maxAttempts) : 'Не ограничен';

    return (
        <Box sx={{pb: 6}}>
            <Button
                variant="text"
                startIcon={<ArrowBackIcon/>}
                onClick={() => navigate('/')}
                sx={{mb: 2}}
            >
                Все тесты
            </Button>

            <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="h4" component="h1" fontWeight={700}>
                    {quiz?.name ?? 'Статистика теста'}
                </Typography>
                {quiz && <QuizStatus status={quiz.status}/>}
                {quiz && <ShareQuizButton quizId={id} quizName={quiz.name}/>}
                {quiz?.status === 'ACTIVE' && (
                    <Button
                        variant="contained"
                        color="warning"
                        startIcon={<StopCircleIcon/>}
                        disabled={isFinishing}
                        onClick={handleFinishQuiz}
                    >
                        {isFinishing ? 'Завершение...' : 'Завершить тест'}
                    </Button>
                )}
            </Stack>

            {quiz?.description && (
                <MarkdownText
                    value={quiz.description}
                    sx={{mt: 1, color: 'text.secondary', fontSize: '1rem'}}
                />
            )}

            <Paper variant="outlined" sx={{p: 3, my: 3}}>
                <Stack
                    direction={{xs: 'column', md: 'row'}}
                    spacing={3}
                    divider={<Divider flexItem/>}
                    alignItems={{xs: 'flex-start', md: 'center'}}
                >
                    <Stack direction="row" spacing={2} alignItems="center" sx={{minWidth: 190}}>
                        <GroupsIcon color="primary" sx={{fontSize: 40}}/>
                        <Box>
                            <Typography variant="h4" fontWeight={700} lineHeight={1.1}>
                                {userStats.length}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Участников
                            </Typography>
                        </Box>
                    </Stack>

                    <Box sx={{flexGrow: 1}}>
                        <Typography variant="overline" color="text.secondary">
                            Попытки
                        </Typography>
                        <Grid container spacing={2}>
                            <Metric
                                label="Всего"
                                value={String(overallStats.submissionsCount)}
                            />
                            <Metric
                                label="В среднем на участника"
                                value={formatNumber(overallStats.averageSubmissionsPerUser)}
                            />
                            <Metric
                                label="Медиана на участника"
                                value={formatNumber(overallStats.medianSubmissionsPerUser)}
                            />
                            <Metric label="Лимит на участника" value={attemptsLimit}/>
                        </Grid>
                    </Box>
                </Stack>
            </Paper>

            <Tabs value={activeTab} onChange={(_, value: StatsTab) => setActiveTab(value)} sx={{mb: 2}}>
                <Tab value="users" label={`Участники (${userStats.length})`}/>
                <Tab value="questions" label={`Вопросы (${questionStats.length})`}/>
            </Tabs>

            {activeTab === 'users' && (
                <UsersStatsTable
                    userStats={userStats}
                    maxTotalScore={quiz?.maxTotalScore}
                    onSelectUser={setSelectedUser}
                />
            )}
            {activeTab === 'questions' && <QuestionsStatsTable questionStats={questionStats}/>}

            <UserSubmissionsDialog
                quizId={id}
                user={selectedUser}
                maxTotalScore={quiz?.maxTotalScore}
                maxScoresByQuestionName={maxScoresByQuestionName}
                open={Boolean(selectedUser)}
                onClose={() => setSelectedUser(null)}
            />

            <Snackbar
                open={finishError}
                autoHideDuration={5000}
                onClose={() => setFinishError(false)}
                anchorOrigin={{vertical: 'bottom', horizontal: 'center'}}
            >
                <Alert
                    onClose={() => setFinishError(false)}
                    severity="error"
                    sx={{width: '100%', boxShadow: 3}}
                >
                    Не удалось завершить тест
                </Alert>
            </Snackbar>
        </Box>
    );
};
