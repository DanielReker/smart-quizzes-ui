import {type ReactNode, useState} from 'react';
import {Alert, Box, Button, Grid, Paper, Skeleton, Stack, Tab, Tabs, Typography} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupsIcon from '@mui/icons-material/Groups';
import InsightsIcon from '@mui/icons-material/Insights';
import ReplayIcon from '@mui/icons-material/Replay';
import TimelineIcon from '@mui/icons-material/Timeline';
import {useNavigate, useParams} from 'react-router';
import {useGetQuiz, useGetQuizStats} from '../api/generated';
import type {QuizUserStatsDto} from '../api/generated/model';
import QuizStatus from '../components/QuizStatus.tsx';
import {QuestionsStatsTable} from '../components/stats/QuestionsStatsTable.tsx';
import {UserSubmissionsDialog} from '../components/stats/UserSubmissionsDialog.tsx';
import {UsersStatsTable} from '../components/stats/UsersStatsTable.tsx';
import {formatNumber} from '../utils/format.ts';

type StatsTab = 'users' | 'questions';

interface SummaryCardProps {
    icon: ReactNode;
    label: string;
    value: string;
}

const SummaryCard = ({icon, label, value}: SummaryCardProps) => (
    <Paper variant="outlined" sx={{p: 2.5, height: '100%', display: 'flex', alignItems: 'center', gap: 2}}>
        {icon}
        <Box>
            <Typography variant="body2" color="text.secondary">
                {label}
            </Typography>
            <Typography variant="h5" fontWeight={700}>
                {value}
            </Typography>
        </Box>
    </Paper>
);

export const StatsPage = () => {
    const {quizId: id} = useParams<{ quizId: string }>();

    if (!id) {
        throw new Error('Missing quizId param');
    }

    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<StatsTab>('users');
    const [selectedUser, setSelectedUser] = useState<QuizUserStatsDto | null>(null);

    const {data: quiz} = useGetQuiz(id);
    const {data: stats, isLoading, isError} = useGetQuizStats(id, {
        query: {
            refetchInterval: 2000,
            refetchIntervalInBackground: true
        }
    });

    if (isLoading && !stats) {
        return (
            <Box sx={{py: 4}}>
                <Skeleton variant="text" width="40%" height={48}/>
                <Skeleton variant="rounded" height={96} sx={{mt: 3}}/>
                <Skeleton variant="rounded" height={320} sx={{mt: 3}}/>
            </Box>
        );
    }

    if (isError || !stats) {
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
            </Stack>

            {quiz?.description && (
                <Typography variant="body1" color="text.secondary" sx={{mt: 1, whiteSpace: 'pre-line'}}>
                    {quiz.description}
                </Typography>
            )}

            <Grid container spacing={2} sx={{mt: 1, mb: 4}}>
                <Grid size={{xs: 12, sm: 6, md: 3}}>
                    <SummaryCard
                        icon={<GroupsIcon color="primary" sx={{fontSize: 32}}/>}
                        label="Участников"
                        value={String(userStats.length)}
                    />
                </Grid>
                <Grid size={{xs: 12, sm: 6, md: 3}}>
                    <SummaryCard
                        icon={<ReplayIcon color="primary" sx={{fontSize: 32}}/>}
                        label="Попыток"
                        value={String(overallStats.submissionsCount)}
                    />
                </Grid>
                <Grid size={{xs: 12, sm: 6, md: 3}}>
                    <SummaryCard
                        icon={<InsightsIcon color="primary" sx={{fontSize: 32}}/>}
                        label="В среднем на участника"
                        value={formatNumber(overallStats.averageSubmissionsPerUser)}
                    />
                </Grid>
                <Grid size={{xs: 12, sm: 6, md: 3}}>
                    <SummaryCard
                        icon={<TimelineIcon color="primary" sx={{fontSize: 32}}/>}
                        label="Медиана попыток"
                        value={formatNumber(overallStats.medianSubmissionsPerUser)}
                    />
                </Grid>
            </Grid>

            <Tabs value={activeTab} onChange={(_, value: StatsTab) => setActiveTab(value)} sx={{mb: 2}}>
                <Tab value="users" label={`Участники (${userStats.length})`}/>
                <Tab value="questions" label={`Вопросы (${questionStats.length})`}/>
            </Tabs>

            {activeTab === 'users' && (
                <UsersStatsTable userStats={userStats} onSelectUser={setSelectedUser}/>
            )}
            {activeTab === 'questions' && <QuestionsStatsTable questionStats={questionStats}/>}

            <UserSubmissionsDialog
                quizId={id}
                user={selectedUser}
                open={Boolean(selectedUser)}
                onClose={() => setSelectedUser(null)}
            />
        </Box>
    );
};
