import {useMemo, useState} from 'react';
import {
    Box,
    InputAdornment,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableSortLabel,
    TextField,
    Tooltip,
    Typography
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import type {QuizUserStatsDto} from '../../api/generated/model';
import {formatFullName, formatNumber} from '../../utils/format.ts';
import {type SortDirection, sortRows} from '../../utils/sort.ts';
import {ScoreBar} from './ScoreBar.tsx';

type UserSortField =
    | 'fullName'
    | 'place'
    | 'attemptsCount'
    | 'totalScore'
    | 'zeroScoreAnswersPercent'
    | 'maxScoreAnswersPercent'
    | 'hintsUsedCount';

interface UsersStatsTableProps {
    userStats: QuizUserStatsDto[];
    maxTotalScore?: number | null;
    onSelectUser: (user: QuizUserStatsDto) => void;
}

const getUserSortValue = (user: QuizUserStatsDto, field: UserSortField) => {
    if (field === 'fullName') {
        return formatFullName(user.fullName).toLowerCase();
    }
    return user[field];
};

export const UsersStatsTable = ({userStats, maxTotalScore, onSelectUser}: UsersStatsTableProps) => {
    const [sortField, setSortField] = useState<UserSortField>('place');
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
    const [search, setSearch] = useState('');

    const handleSort = (field: UserSortField) => {
        if (field === sortField) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
            return;
        }
        setSortField(field);
        setSortDirection(field === 'fullName' || field === 'place' ? 'asc' : 'desc');
    };

    const visibleUserStats = useMemo(() => {
        const query = search.trim().toLowerCase();
        const filtered = query
            ? userStats.filter((user) => formatFullName(user.fullName).toLowerCase().includes(query))
            : userStats;

        return sortRows(filtered, (user) => getUserSortValue(user, sortField), sortDirection);
    }, [userStats, search, sortField, sortDirection]);

    const renderHeader = (field: UserSortField, label: string, tooltip?: string) => {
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
        <Box>
            <TextField
                size="small"
                placeholder="Поиск по ФИО"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                slotProps={{
                    input: {
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small"/>
                            </InputAdornment>
                        )
                    }
                }}
                sx={{mb: 2, width: {xs: '100%', sm: 320}}}
            />

            <TableContainer component={Paper} variant="outlined">
                <Table size="small" sx={{minWidth: 980}}>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{width: 72}}>{renderHeader('place', 'Место')}</TableCell>
                            <TableCell>{renderHeader('fullName', 'Участник')}</TableCell>
                            <TableCell align="right">
                                {renderHeader('attemptsCount', 'Пройдено попыток')}
                            </TableCell>
                            <TableCell>
                                {renderHeader(
                                    'totalScore',
                                    'Балл',
                                    'Сумма баллов за лучшую попытку'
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
                            <TableCell align="right">
                                {renderHeader(
                                    'hintsUsedCount',
                                    'Использовано подсказок',
                                    'Суммарно за все попытки участника'
                                )}
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {visibleUserStats.map((user) => (
                            <TableRow
                                key={user.userId}
                                hover
                                onClick={() => onSelectUser(user)}
                                sx={{cursor: 'pointer'}}
                            >
                                <TableCell>
                                    <Typography variant="body2" fontWeight={600}>
                                        {user.place ?? '—'}
                                    </Typography>
                                </TableCell>
                                <TableCell>
                                    <Typography variant="body2" fontWeight={500}>
                                        {formatFullName(user.fullName)}
                                    </Typography>
                                </TableCell>
                                <TableCell align="right">{user.attemptsCount}</TableCell>
                                <TableCell>
                                    <ScoreBar
                                        value={user.totalScore}
                                        percent={user.totalScorePercent}
                                        maxValue={maxTotalScore}
                                        width={250}
                                    />
                                </TableCell>
                                <TableCell>
                                    <ScoreBar
                                        percent={user.zeroScoreAnswersPercent}
                                        color="error"
                                        width={150}
                                    />
                                </TableCell>
                                <TableCell>
                                    <ScoreBar
                                        percent={user.maxScoreAnswersPercent}
                                        color="success"
                                        width={150}
                                    />
                                </TableCell>
                                <TableCell align="right">
                                    {formatNumber(user.hintsUsedCount, 0)}
                                </TableCell>
                            </TableRow>
                        ))}
                        {visibleUserStats.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={7} align="center" sx={{py: 4}}>
                                    <Typography color="text.secondary">
                                        {userStats.length === 0
                                            ? 'Никто ещё не проходил этот тест'
                                            : 'Ничего не найдено'}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Typography variant="caption" color="text.secondary" sx={{mt: 1, display: 'block'}}>
                Нажмите на строку, чтобы увидеть баллы по попыткам участника.
            </Typography>
        </Box>
    );
};
