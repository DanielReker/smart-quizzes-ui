import {LinearProgress, Stack, Typography} from '@mui/material';
import {formatNumber, formatPercent} from '../../utils/format.ts';

export type ScoreBarColor = 'primary' | 'success' | 'warning' | 'error';

interface ScoreBarProps {
    percent: number | null | undefined;
    value?: number | null | undefined;
    maxValue?: number | null | undefined;
    color?: ScoreBarColor;
    width?: number;
}

export const ScoreBar = ({value, percent, maxValue, color = 'primary', width = 200}: ScoreBarProps) => {
    const hasScore = value !== null && value !== undefined;

    const renderLabel = () => {
        if (value === null || value === undefined) {
            return formatPercent(percent);
        }

        const scorePart =
            maxValue === null || maxValue === undefined
                ? formatNumber(value)
                : `${formatNumber(value)} / ${formatNumber(maxValue)}`;

        if (percent === null || percent === undefined) {
            return scorePart;
        }

        return `${scorePart} (${formatPercent(percent)})`;
    };

    return (
        <Stack direction="row" spacing={1} alignItems="center" sx={{minWidth: width}}>
            <LinearProgress
                variant="determinate"
                value={percent ?? 0}
                color={color}
                sx={{flexGrow: 1, height: 6, borderRadius: 3}}
            />
            <Typography
                variant="body2"
                sx={{minWidth: hasScore ? 132 : 48, textAlign: 'right', whiteSpace: 'nowrap'}}
            >
                {renderLabel()}
            </Typography>
        </Stack>
    );
};
