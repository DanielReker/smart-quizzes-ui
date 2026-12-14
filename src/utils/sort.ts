export type SortDirection = 'asc' | 'desc';

type SortValue = number | string | null | undefined;

function compareValues(left: number | string, right: number | string): number {
    if (typeof left === 'number' && typeof right === 'number') {
        if (left === right) {
            return 0;
        }
        return left < right ? -1 : 1;
    }

    return String(left).localeCompare(String(right), 'ru');
}

export function sortRows<T>(
    rows: T[],
    getValue: (row: T) => SortValue,
    direction: SortDirection
): T[] {
    return [...rows].sort((a, b) => {
        const left = getValue(a);
        const right = getValue(b);

        if (left === null || left === undefined) {
            if (right === null || right === undefined) {
                return 0;
            }
            return 1;
        }
        if (right === null || right === undefined) {
            return -1;
        }

        const comparison = compareValues(left, right);
        return direction === 'asc' ? comparison : -comparison;
    });
}
