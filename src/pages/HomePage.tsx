import {Box, Button, Stack} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import {Link} from 'react-router';
import {useGetSubmittedQuizzes, useGetUserQuizzes} from '../api/generated';
import {UserResponseRolesItem} from '../api/generated/model';
import type {ShortQuizResponse} from '../api/generated/model';
import {QuizSection} from '../components/QuizSection.tsx';
import {useAuth} from '../auth/AuthContext.tsx';

export const HomePage = () => {
    const {userId, roles} = useAuth();

    const isQuizAuthor =
        roles.includes(UserResponseRolesItem.ADMIN) || roles.includes(UserResponseRolesItem.TEACHER);

    const {
        data: myQuizzes,
        isLoading: isLoadingMyQuizzes,
        isError: isErrorMyQuizzes
    } = useGetUserQuizzes(
        {userId: userId!},
        {query: {enabled: !!userId}}
    );

    const {
        data: submittedQuizzes,
        isLoading: isLoadingSubmittedQuizzes,
        isError: isErrorSubmittedQuizzes
    } = useGetSubmittedQuizzes(
        {userId: userId!},
        {query: {enabled: !!userId}}
    );

    const renderAuthorActions = (quiz: ShortQuizResponse) => (
        <>
            {quiz.status === 'DRAFT' && (
                <Button size="small" variant="outlined" component={Link} to={`/quizzes/${quiz.id}/edit`}>
                    Редактировать
                </Button>
            )}
            {quiz.status === 'ACTIVE' && (
                <Button size="small" variant="outlined" component={Link} to={`/quizzes/${quiz.id}`}>
                    Ответить
                </Button>
            )}
            {(quiz.status === 'ACTIVE' || quiz.status === 'FINISHED') && (
                <Button size="small" variant="outlined" component={Link} to={`/quizzes/${quiz.id}/stats`}>
                    Статистика
                </Button>
            )}
        </>
    );

    const renderSubmittedActions = (quiz: ShortQuizResponse) => {
        if (quiz.status === 'ACTIVE') {
            return (
                <Button size="small" variant="outlined" component={Link} to={`/quizzes/${quiz.id}`}>
                    Пройти заново
                </Button>
            );
        }

        if (quiz.status === 'FINISHED') {
            return (
                <Button size="small" variant="outlined" component={Link} to={`/quizzes/${quiz.id}`}>
                    Мои попытки
                </Button>
            );
        }

        return null;
    };

    return (
        <Box sx={{pb: 6}}>
            <Stack spacing={6}>
                {isQuizAuthor && (
                    <QuizSection
                        title="Мои тесты"
                        quizzes={myQuizzes?.quizzes ?? []}
                        isLoading={isLoadingMyQuizzes}
                        isError={isErrorMyQuizzes}
                        emptyText="Вы ещё не создавали тесты"
                        action={
                            <Button variant="contained" startIcon={<AddIcon/>} component={Link} to="/create">
                                Создать новый тест
                            </Button>
                        }
                        renderActions={renderAuthorActions}
                    />
                )}

                <QuizSection
                    title="Пройденные тесты"
                    quizzes={submittedQuizzes?.quizzes ?? []}
                    isLoading={isLoadingSubmittedQuizzes}
                    isError={isErrorSubmittedQuizzes}
                    emptyText="Вы ещё не проходили ни одного теста"
                    renderActions={renderSubmittedActions}
                />
            </Stack>
        </Box>
    );
};
