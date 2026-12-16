import type {ReactNode} from 'react';
import {
    Alert,
    Box,
    Chip,
    List,
    ListItem,
    ListItemText,
    Paper,
    Skeleton,
    Stack,
    Typography
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import type {ShortQuizResponse} from '../api/generated/model';
import QuizStatus from './QuizStatus.tsx';
import {formatAccessMode, formatNumber, pluralize} from '../utils/format.ts';
import {formatHumanDuration, parseIsoDuration} from '../utils/duration.ts';

interface QuizSectionProps {
    title: string;
    quizzes: ShortQuizResponse[];
    isLoading: boolean;
    isError: boolean;
    emptyText: string;
    action?: ReactNode;
    renderActions: (quiz: ShortQuizResponse) => ReactNode;
}

function getQuizMeta(quiz: ShortQuizResponse): string[] {
    const meta = [
        `${quiz.numberOfQuestions} ${pluralize(quiz.numberOfQuestions, ['вопрос', 'вопроса', 'вопросов'])}`,
        `${formatNumber(quiz.maxTotalScore)} ${pluralize(quiz.maxTotalScore, ['балл', 'балла', 'баллов'])}`
    ];

    if (quiz.maxAttempts) {
        meta.push(`${quiz.maxAttempts} ${pluralize(quiz.maxAttempts, ['попытка', 'попытки', 'попыток'])}`);
    }

    if (quiz.timeToComplete) {
        const duration = parseIsoDuration(quiz.timeToComplete);
        meta.push(formatHumanDuration(duration.hours, duration.minutes, duration.seconds));
    }

    return meta;
}

export const QuizSection = ({title, quizzes, isLoading, isError, emptyText, action, renderActions}: QuizSectionProps) => {
    const hasQuizzes = !isLoading && !isError && quizzes.length > 0;

    return (
        <Box>
            <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={2}
                flexWrap="wrap"
                useFlexGap
                sx={{mb: 2}}
            >
                <Typography variant="h5" component="h2" fontWeight={700}>
                    {hasQuizzes ? `${title} (${quizzes.length})` : title}
                </Typography>
                {action}
            </Stack>

            {isLoading && (
                <Stack spacing={2}>
                    <Skeleton variant="rounded" height={96}/>
                    <Skeleton variant="rounded" height={96}/>
                </Stack>
            )}

            {isError && <Alert severity="error">Не удалось загрузить тесты</Alert>}

            {!isLoading && !isError && quizzes.length === 0 && (
                <Paper variant="outlined" sx={{p: 3, textAlign: 'center'}}>
                    <Typography color="text.secondary">{emptyText}</Typography>
                </Paper>
            )}

            {hasQuizzes && (
                <List disablePadding>
                    {quizzes.map((quiz) => (
                        <Paper key={quiz.id} variant="outlined" sx={{mb: 2}}>
                            <ListItem divider alignItems="flex-start">
                                <ListItemText
                                    slotProps={{secondary: {component: 'div'}}}
                                    primary={
                                        <Stack direction="row" alignItems="center" spacing={1} useFlexGap flexWrap="wrap">
                                            <Typography variant="subtitle1" fontWeight={600}>
                                                {quiz.name}
                                            </Typography>
                                            <QuizStatus status={quiz.status}/>
                                        </Stack>
                                    }
                                    secondary={
                                        <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{mt: 0.5}}>
                                            <Chip
                                                size="small"
                                                variant="outlined"
                                                icon={quiz.allowAnonymous ? <LockOpenIcon/> : <LockIcon/>}
                                                label={formatAccessMode(quiz.allowAnonymous)}
                                                color={quiz.allowAnonymous ? 'success' : 'default'}
                                                sx={{'& .MuiChip-icon': {color: 'inherit'}}}
                                            />
                                            {getQuizMeta(quiz).map((item) => (
                                                <Chip key={item} size="small" variant="outlined" label={item}/>
                                            ))}
                                        </Stack>
                                    }
                                />
                                <Stack
                                    direction="column"
                                    spacing={1}
                                    alignItems="stretch"
                                    sx={{ml: 2, flexShrink: 0}}
                                >
                                    {renderActions(quiz)}
                                </Stack>
                            </ListItem>
                        </Paper>
                    ))}
                </List>
            )}
        </Box>
    );
};
