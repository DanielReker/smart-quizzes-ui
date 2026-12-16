import type {FullNameDto} from '../api/generated/model';

const EMPTY_VALUE = '—';

export function formatNumber(value: number | null | undefined, fractionDigits = 2): string {
    if (value === null || value === undefined) {
        return EMPTY_VALUE;
    }
    return value.toLocaleString('ru-RU', {maximumFractionDigits: fractionDigits});
}

export function formatPercent(value: number | null | undefined, fractionDigits = 1): string {
    if (value === null || value === undefined) {
        return EMPTY_VALUE;
    }
    return `${formatNumber(value, fractionDigits)}%`;
}

export function formatScore(score: number | null | undefined, maxScore: number | null | undefined): string {
    if (score === null || score === undefined) {
        return EMPTY_VALUE;
    }
    if (maxScore === null || maxScore === undefined) {
        return formatNumber(score);
    }
    return `${formatNumber(score)} / ${formatNumber(maxScore)}`;
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) {
        return EMPTY_VALUE;
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return EMPTY_VALUE;
    }

    return new Intl.DateTimeFormat('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

export function formatFullName(fullName: FullNameDto | null | undefined): string {
    if (!fullName) {
        return EMPTY_VALUE;
    }

    return [fullName.lastName, fullName.firstName, fullName.patronymic]
        .filter((part) => !!part)
        .join(' ');
}

export function formatAccessMode(allowAnonymous: boolean): string {
    return allowAnonymous ? 'Без регистрации' : 'Зарегистрированным';
}

export function pluralize(count: number, forms: [string, string, string]): string {
    const remainder = Math.abs(count) % 100;
    const lastDigit = remainder % 10;

    if (remainder > 10 && remainder < 20) {
        return forms[2];
    }
    if (lastDigit > 1 && lastDigit < 5) {
        return forms[1];
    }
    if (lastDigit === 1) {
        return forms[0];
    }
    return forms[2];
}
