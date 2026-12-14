import {useMemo, useState} from 'react';
import {
    Box,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableSortLabel,
    Typography
} from '@mui/material';
import type {QuizQuestionStatsDto} from '../../api/generated/model';
import {formatNumber} from '../../utils/format.ts';
import {type SortDirection, sortRows} from '../../utils/sort.ts';
import {PercentBar} from './PercentBar.tsx';

type QuestionSortField =
    | 'order'
    | 'name'
    | 'maxScore'
    | 'averageScore'
    | 'averageScorePercent'
    | 'medianScore'
    | 'medianScorePercent'
    | 'averageHintsUsedCount'
    | 'zeroScoreAnswersPercent'
    | 'maxScoreAnswersPercent';

interface QuestionsStatsTableProps {
    questionStats: QuizQuestionStatsDto[];
}

const getQuestionSortValue = (
    question: QuizQuestionStatsDto,
    field: QuestionSortField,
    questionOrder: Map<string, number>
) => {
    if (field === 'order') {
        return questionOrder.get(question.questionId) ?? null;
    }
    if (field === 'name') {
        return question.name.toLowerCase();
    }
    return question[field];
};

export const QuestionsStatsTable = ({questionStats}: QuestionsStatsTableProps) => {
    const [sortField, setSortField] = useState<QuestionSortField>('order');
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

    const questionOrder = useMemo(() => {
        const order = new Map<string, number>();
        questionStats.forEach((question, index) => order.set(question.questionId, index + 1));
        return order;
    }, [questionStats]);

    const handleSort = (field: QuestionSortField) => {
        if (field === sortField) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
            return;
        }
        setSortField(field);
        setSortDirection(field === 'order' || field === 'name' ? 'asc' : 'desc');
    };

    const visibleQuestionStats = useMemo(
        () =>
            sortRows(
                questionStats,
                (question) => getQuestionSortValue(question, sortField, questionOrder),
                sortDirection
            ),
        [questionStats, sortField, sortDirection, questionOrder]
    );

    const renderSortLabel = (field: QuestionSortField, label: string) => (
        <TableSortLabel
            active={sortField === field}
            direction={sortField === field ? sortDirection : 'asc'}
            onClick={() => handleSort(field)}
        >
            {label}
        </TableSortLabel>
    );

    const renderScoreCell = (
        score: number | null | undefined,
        percent: number | null | undefined
    ) => (
        <Box sx={{minWidth: 132}}>
            <Typography variant="body2" fontWeight={500}>
                {formatNumber(score)}
            </Typography>
            <PercentBar value={percent} width={120}/>
        </Box>
    );

    return (
        <TableContainer component={Paper} variant="outlined">
            <Table size="small" sx={{minWidth: 1000}}>
                <TableHead>
                    <TableRow>
                        <TableCell sx={{width: 56}}>{renderSortLabel('order', '№')}</TableCell>
                        <TableCell>{renderSortLabel('name', 'Вопрос')}</TableCell>
                        <TableCell align="right">{renderSortLabel('maxScore', 'Максимум')}</TableCell>
                        <TableCell>{renderSortLabel('averageScore', 'Средний балл')}</TableCell>
                        <TableCell>{renderSortLabel('medianScore', 'Медиана')}</TableCell>
                        <TableCell align="right">
                            {renderSortLabel('averageHintsUsedCount', 'Подсказок')}
                        </TableCell>
                        <TableCell>
                            {renderSortLabel('zeroScoreAnswersPercent', 'Ответов на 0')}
                        </TableCell>
                        <TableCell>
                            {renderSortLabel('maxScoreAnswersPercent', 'Ответов на максимум')}
                        </TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {visibleQuestionStats.map((question) => (
                        <TableRow key={question.questionId} hover>
                            <TableCell>{questionOrder.get(question.questionId) ?? '—'}</TableCell>
                            <TableCell>
                                <Typography variant="body2" fontWeight={500}>
                                    {question.name}
                                </Typography>
                                {question.description && (
                                    <Typography variant="caption" color="text.secondary">
                                        {question.description}
                                    </Typography>
                                )}
                            </TableCell>
                            <TableCell align="right">{formatNumber(question.maxScore)}</TableCell>
                            <TableCell>
                                {renderScoreCell(question.averageScore, question.averageScorePercent)}
                            </TableCell>
                            <TableCell>
                                {renderScoreCell(question.medianScore, question.medianScorePercent)}
                            </TableCell>
                            <TableCell align="right">
                                {formatNumber(question.averageHintsUsedCount)}
                            </TableCell>
                            <TableCell>
                                <PercentBar value={question.zeroScoreAnswersPercent} color="error"/>
                            </TableCell>
                            <TableCell>
                                <PercentBar value={question.maxScoreAnswersPercent} color="success"/>
                            </TableCell>
                        </TableRow>
                    ))}
                    {visibleQuestionStats.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={8} align="center" sx={{py: 4}}>
                                <Typography color="text.secondary">
                                    Статистика по вопросам появится после первых ответов
                                </Typography>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </TableContainer>
    );
};
