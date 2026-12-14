import {useMemo, useState} from 'react';
import {
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableSortLabel,
    Tooltip,
    Typography
} from '@mui/material';
import type {QuizQuestionStatsDto} from '../../api/generated/model';
import {formatNumber} from '../../utils/format.ts';
import {type SortDirection, sortRows} from '../../utils/sort.ts';
import {ScoreBar} from './ScoreBar.tsx';

type QuestionSortField =
    | 'order'
    | 'name'
    | 'averageScorePercent'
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

    const renderHeader = (field: QuestionSortField, label: string, tooltip?: string) => {
        const sortLabel = (
            <TableSortLabel
                active={sortField === field}
                direction={sortField === field ? sortDirection : 'asc'}
                onClick={() => handleSort(field)}
            >
                {label}
            </TableSortLabel>
        );

        if (!tooltip) {
            return sortLabel;
        }

        return (
            <Tooltip title={tooltip}>
                {sortLabel}
            </Tooltip>
        );
    };

    return (
        <TableContainer component={Paper} variant="outlined">
            <Table size="small" sx={{minWidth: 1040}}>
                <TableHead>
                    <TableRow>
                        <TableCell sx={{width: 56}}>{renderHeader('order', '№')}</TableCell>
                        <TableCell>{renderHeader('name', 'Вопрос')}</TableCell>
                        <TableCell>
                            {renderHeader(
                                'averageScorePercent',
                                'Средний балл',
                                'Средний балл, набранный участниками за этот вопрос'
                            )}
                        </TableCell>
                        <TableCell>
                            {renderHeader(
                                'medianScorePercent',
                                'Медианный балл',
                                'Медианный балл, набранный участниками за этот вопрос'
                            )}
                        </TableCell>
                        <TableCell align="right">
                            {renderHeader(
                                'averageHintsUsedCount',
                                'Ср. число подсказок',
                                'Среднее число использованных подсказок на участника'
                            )}
                        </TableCell>
                        <TableCell>
                            {renderHeader(
                                'zeroScoreAnswersPercent',
                                'Ответов на 0',
                                'Доля ответов, за которые не начислены баллы'
                            )}
                        </TableCell>
                        <TableCell>
                            {renderHeader(
                                'maxScoreAnswersPercent',
                                'Ответов на максимум',
                                'Доля ответов, за которые начислен максимум баллов'
                            )}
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
                            </TableCell>
                            <TableCell>
                                <ScoreBar
                                    value={question.averageScore}
                                    percent={question.averageScorePercent}
                                    maxValue={question.maxScore}
                                    width={250}
                                />
                            </TableCell>
                            <TableCell>
                                <ScoreBar
                                    value={question.medianScore}
                                    percent={question.medianScorePercent}
                                    maxValue={question.maxScore}
                                    width={250}
                                />
                            </TableCell>
                            <TableCell align="right">
                                {formatNumber(question.averageHintsUsedCount)}
                            </TableCell>
                            <TableCell>
                                <ScoreBar
                                    percent={question.zeroScoreAnswersPercent}
                                    color="error"
                                    width={150}
                                />
                            </TableCell>
                            <TableCell>
                                <ScoreBar
                                    percent={question.maxScoreAnswersPercent}
                                    color="success"
                                    width={150}
                                />
                            </TableCell>
                        </TableRow>
                    ))}
                    {visibleQuestionStats.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={7} align="center" sx={{py: 4}}>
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
