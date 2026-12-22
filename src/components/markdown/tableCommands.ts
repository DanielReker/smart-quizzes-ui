import {deleteColumn, deleteRow, deleteTable, isInTable} from '@milkdown/kit/prose/tables';
import {$command} from '@milkdown/kit/utils';
import type {EditorState} from '@milkdown/kit/prose/state';

/**
 * The row and the column the caret sits in, or null when it sits anywhere
 * else. Walking up from the caret reaches the row before the table, so the
 * table comes along with it.
 */
const readTableParts = (state: EditorState) => {
    const {$from} = state.selection;

    for (let depth = $from.depth; depth > 0; depth -= 1) {
        const node = $from.node(depth);

        if (node.type.name === 'table_row' || node.type.name === 'table_header_row') {
            return {
                table: $from.node(depth - 1),
                row: node
            };
        }

        if (node.type.name === 'table') {
            return null;
        }
    }

    return null;
};

/**
 * Whether the row under the caret can be removed.
 *
 * A GFM table always opens with a header row and keeps at least one row of
 * data, which is what its content expression asks for. Taking either of those
 * two away leaves a document the table node no longer matches, and ProseMirror
 * then keeps the row and empties it instead of removing it.
 */
export const canDeleteTableRow = (state: EditorState): boolean => {
    const parts = readTableParts(state);

    if (!parts || parts.row.type.name === 'table_header_row') {
        return false;
    }

    return parts.table.childCount > 2;
};

/** Whether the column under the caret can be removed. */
export const canDeleteTableColumn = (state: EditorState): boolean => {
    const parts = readTableParts(state);

    if (!parts) {
        return false;
    }

    return parts.table.child(0).childCount > 1;
};

/**
 * The gfm preset ships commands for adding rows and columns but none for
 * removing them, so the ones prosemirror-tables provides get wrapped here.
 * Each one refuses to run where the removal would leave a table the schema
 * does not allow, and refuses to run outside a table, where the
 * prosemirror-tables version would read a selection it has no use for.
 */
export const deleteRowCommand = $command('DeleteRow', () => () => (state, dispatch) => {
    if (!isInTable(state) || !canDeleteTableRow(state)) {
        return false;
    }

    return deleteRow(state, dispatch);
});

export const deleteColumnCommand = $command('DeleteColumn', () => () => (state, dispatch) => {
    if (!isInTable(state) || !canDeleteTableColumn(state)) {
        return false;
    }

    return deleteColumn(state, dispatch);
});

export const deleteTableCommand = $command('DeleteTable', () => () => (state, dispatch) => {
    if (!isInTable(state)) {
        return false;
    }

    return deleteTable(state, dispatch);
});
