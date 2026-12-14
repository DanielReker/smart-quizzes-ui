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
    Typography
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import type {QuizUserStatsDto} from '../../api/generated/model';
import {formatFullName, formatNumber} from '../../utils/format.ts';
import {type SortDirection, sortRows} from '../../utils/sort.ts';
import {PercentBar} from './PercentBar.tsx';

type UserSortField =
    | 'fullName'
    | 'place'
    | 'attemptsCount'
    | 'totalScore'
    | 'totalScorePercent'
    | 'zeroScoreAnswersPercent'
    | 'maxScoreAnswersPercent'
    | 'hintsUsedCount';

interface UsersStatsTableProps {
    userStats: QuizUserStatsDto[];
    onSelectUser: (user: QuizUserStatsDto) => void;
}

const getUserSortValue = (user: QuizUserStatsDto, field: UserSortField) => {
    if (field === 'fullName') {
        return formatFullName(user.fullName).toLowerCase();
    }
    return user[field];
};

export const UsersStatsTable = ({userStats, onSelectUser}: UsersStatsTableProps) => {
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

    const renderSortLabel = (field: UserSortField, label: string) => (
        <TableSortLabel
            active={sortField === field}
            direction={sortField === field ? sortDirection : 'asc'}
            onClick={() => handleSort(field)}
        >
            {label}
        </TableSortLabel>
    );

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
                <Table size="small" sx={{minWidth: 900}}>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{width: 72}}>{renderSortLabel('place', 'Место')}</TableCell>
                            <TableCell>{renderSortLabel('fullName', 'Участник')}</TableCell>
                            <TableCell align="right">{renderSortLabel('attemptsCount', 'Попыток')}</TableCell>
                            <TableCell align="right">{renderSortLabel('totalScore', 'Балл')}</TableCell>
                            <TableCell>
                                {renderSortLabel('totalScorePercent', 'Процент выполнения')}
                            </TableCell>
                            <TableCell>
                                {renderSortLabel('zeroScoreAnswersPercent', 'Ответов на 0')}
                            </TableCell>
                            <TableCell>
                                {renderSortLabel('maxScoreAnswersPercent', 'Ответов на максимум')}
                            </TableCell>
                            <TableCell align="right">
                                {renderSortLabel('hintsUsedCount', 'Подсказок')}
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
                                <TableCell align="right">{formatNumber(user.totalScore)}</TableCell>
                                <TableCell>
                                    <PercentBar value={user.totalScorePercent} color="primary"/>
                                </TableCell>
                                <TableCell>
                                    <PercentBar value={user.zeroScoreAnswersPercent} color="error"/>
                                </TableCell>
                                <TableCell>
                                    <PercentBar value={user.maxScoreAnswersPercent} color="success"/>
                                </TableCell>
                                <TableCell align="right">{formatNumber(user.hintsUsedCount, 0)}</TableCell>
                            </TableRow>
                        ))}
                        {visibleUserStats.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={8} align="center" sx={{py: 4}}>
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
