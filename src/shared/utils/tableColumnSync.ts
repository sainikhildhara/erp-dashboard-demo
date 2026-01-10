/**
 * Table Column Width Synchronization Utility
 * 
 * This utility ensures that table columns remain perfectly aligned between
 * header and body rows, especially when dealing with:
 * - Dynamic data loading
 * - Window resizing
 * - Content that varies in width (images, long text, etc.)
 * 
 * Why it's needed:
 * - Prevents column misalignment when data loads asynchronously
 * - Ensures headers stay aligned with data during horizontal scrolling
 * - Handles cases where content width varies between rows
 * - Maintains consistent column widths across different screen sizes
 */

export interface ColumnSyncOptions {
  tableRef: React.RefObject<HTMLTableElement>;
  onSyncComplete?: (widths: number[]) => void;
  debounceMs?: number;
}

export const syncTableColumnWidths = (
  tableRef: React.RefObject<HTMLTableElement>,
  onSyncComplete?: (widths: number[]) => void
): void => {
  if (!tableRef.current) return;

  const table = tableRef.current;
  const headerRow = table.querySelector("thead tr");
  const bodyRows = table.querySelectorAll("tbody tr");

  if (!headerRow || bodyRows.length === 0) return;

  const headerCells = headerRow.querySelectorAll("th");
  const widths: number[] = [];

  // Calculate widths based on header cells
  headerCells.forEach((cell, index) => {
    const rect = cell.getBoundingClientRect();
    widths[index] = rect.width;
  });

  // Apply calculated widths to all cells
  headerCells.forEach((cell, index) => {
    if (widths[index]) {
      const element = cell as HTMLElement;
      element.style.width = `${widths[index]}px`;
      element.style.minWidth = `${widths[index]}px`;
      element.style.maxWidth = `${widths[index]}px`;
    }
  });

  bodyRows.forEach((row) => {
    const cells = row.querySelectorAll("td");
    cells.forEach((cell, index) => {
      if (widths[index]) {
        const element = cell as HTMLElement;
        element.style.width = `${widths[index]}px`;
        element.style.minWidth = `${widths[index]}px`;
        element.style.maxWidth = `${widths[index]}px`;
      }
    });
  });

  onSyncComplete?.(widths);
};

export const createColumnSyncHook = (options: ColumnSyncOptions) => {
  const { tableRef, onSyncComplete, debounceMs = 100 } = options;
  
  let timeoutId: NodeJS.Timeout;
  
  const debouncedSync = () => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      syncTableColumnWidths(tableRef, onSyncComplete);
    }, debounceMs);
  };

  return {
    sync: debouncedSync,
    syncImmediate: () => syncTableColumnWidths(tableRef, onSyncComplete),
    cleanup: () => clearTimeout(timeoutId)
  };
};
