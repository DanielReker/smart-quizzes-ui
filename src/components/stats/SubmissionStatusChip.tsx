import {Chip} from '@mui/material';
import type {SubmissionResponseStatus} from '../../api/generated/model';

interface StatusView {
    label: string;
    color: 'primary' | 'success' | 'warning' | 'default';
    variant: 'filled' | 'outlined';
}

const STATUS_VIEWS: Record<SubmissionResponseStatus, StatusView> = {
    IN_PROCESS: {label: 'В процессе', color: 'primary', variant: 'outlined'},
    COMPLETING: {label: 'Завершается', color: 'warning', variant: 'outlined'},
    SCORING: {label: 'Оценивается', color: 'warning', variant: 'outlined'},
    FINISHED: {label: 'Завершена', color: 'success', variant: 'filled'}
};

interface SubmissionStatusChipProps {
    status: SubmissionResponseStatus;
}

export const SubmissionStatusChip = ({status}: SubmissionStatusChipProps) => {
    const view = STATUS_VIEWS[status];

    return <Chip size="small" label={view.label} color={view.color} variant={view.variant}/>;
};
