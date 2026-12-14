import {LinearProgress, Stack, Typography} from '@mui/material';
import {formatPercent} from '../../utils/format.ts';

export type PercentBarColor = 'primary' | 'success' | 'warning' | 'error';

interface PercentBarProps {
    value: number | null | undefined;
    color?: PercentBarColor;
    width?: number;
}

export const PercentBar = ({value, color = 'primary', width = 132}: PercentBarProps) => {
    return (
        <Stack direction="row" spacing={1} alignItems="center" sx={{minWidth: width}}>
            <LinearProgress
                variant="determinate"
                value={value ?? 0}
                color={color}
                sx={{flexGrow: 1, height: 6, borderRadius: 3}}
            />
            <Typography variant="body2" sx={{minWidth: 52, textAlign: 'right'}}>
                {formatPercent(value)}
            </Typography>
        </Stack>
    );
};
