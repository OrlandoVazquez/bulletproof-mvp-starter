/**
 * ResizableTable - High-quality column resize for tables
 * 
 * Features:
 * - Drag-to-resize columns
 * - Visual resize handle on hover
 * - Cursor feedback
 * - Min/max width constraints
 * - Persists to localStorage (optional)
 * 
 * Usage: ResizableTable.init('#my-table')
 */

const ResizableTable = (function() {
    'use strict';

    const HANDLE_WIDTH = 8;
    const MIN_COL_WIDTH = 60;
    const MAX_COL_WIDTH = 400;

    let activeHandle = null;
    let startX = 0;
    let startWidth = 0;
    let currentTh = null;

    /**
     * Initialize resizable columns on a table
     * @param {string|HTMLElement} tableSelector - Table selector or element
     * @param {Object} options - Configuration options
     */
    function init(tableSelector, options = {}) {
        const table = typeof tableSelector === 'string' 
            ? document.querySelector(tableSelector)
            : tableSelector;

        if (!table) {
            console.warn('ResizableTable: Table not found');
            return;
        }

        const config = {
            persist: options.persist || false,
            storageKey: options.storageKey || `resizable-${table.id || 'table'}`,
            minWidth: options.minWidth || MIN_COL_WIDTH,
            maxWidth: options.maxWidth || MAX_COL_WIDTH,
            ...options
        };

        // Add CSS for resize handles
        injectStyles();

        // Setup headers
        const headers = table.querySelectorAll('thead th');
        headers.forEach((th, index) => {
            // Skip last column (no resize handle needed)
            if (index === headers.length - 1) return;
            
            setupResizeHandle(th, config);
        });

        // Restore saved widths
        if (config.persist) {
            restoreWidths(table, config.storageKey);
        }

        // Add table class for styling
        table.classList.add('resizable-table');

        // Initial tooltip check after DOM settles
        setTimeout(() => updateOverflowTooltips(table), 100);
    }

    function injectStyles() {
        if (document.getElementById('resizable-table-styles')) return;

        const style = document.createElement('style');
        style.id = 'resizable-table-styles';
        style.textContent = `
            .resizable-table {
                table-layout: fixed;
                border-radius: 0.75rem;
                overflow: hidden;
                border: 1px solid #e2e8f0;
            }
            .resizable-table th {
                position: relative;
                overflow: hidden;
                text-overflow: ellipsis;
                text-align: center;
            }
            /* Make cells adjust text - overflow visible for tooltips */
            .resizable-table td {
                position: relative;
                text-align: center;
            }
            /* Truncate inner text elements only */
            .resizable-table td > span,
            .resizable-table td > a,
            .resizable-table td > div > span,
            .resizable-table td > div > a {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                max-width: 100%;
                display: block;
            }
            /* Keep tooltip div from collapsing */
            .resizable-table td > .tooltip {
                display: block;
                max-width: 100%;
            }
            /* Visible resize handle - subtle dotted line */
            .resize-handle {
                position: absolute;
                right: 0;
                top: 0;
                bottom: 0;
                width: ${HANDLE_WIDTH}px;
                cursor: col-resize;
                z-index: 10;
                /* Dark gray dotted line - visible but not intrusive */
                border-right: 1px dotted #94a3b8;
                transition: all 0.15s ease;
            }
            .resize-handle:hover,
            .resize-handle.active {
                border-right: 2px solid #3b82f6;
                background: linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.1));
            }
            body.resizing {
                cursor: col-resize !important;
                user-select: none !important;
            }
            body.resizing * {
                cursor: col-resize !important;
            }
        `;
        document.head.appendChild(style);
    }

    function setupResizeHandle(th, config) {
        const handle = document.createElement('div');
        handle.className = 'resize-handle';
        handle.setAttribute('role', 'separator');
        handle.setAttribute('aria-orientation', 'vertical');
        
        // Touch-friendly
        handle.addEventListener('touchstart', (e) => {
            e.preventDefault();
            startResize(th, e.touches[0].clientX, config);
        }, { passive: false });

        handle.addEventListener('mousedown', (e) => {
            e.preventDefault();
            startResize(th, e.clientX, config);
        });

        // Double-click to auto-fit
        handle.addEventListener('dblclick', (e) => {
            e.preventDefault();
            autoFitColumn(th, config);
        });

        th.appendChild(handle);
    }

    function startResize(th, clientX, config) {
        activeHandle = th.querySelector('.resize-handle');
        currentTh = th;
        startX = clientX;
        startWidth = th.offsetWidth;

        activeHandle.classList.add('active');
        document.body.classList.add('resizing');

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        document.addEventListener('touchmove', onTouchMove, { passive: false });
        document.addEventListener('touchend', onMouseUp);

        // Store config for use in handlers
        currentTh._resizeConfig = config;
    }

    function onMouseMove(e) {
        if (!currentTh) return;
        resize(e.clientX);
    }

    function onTouchMove(e) {
        if (!currentTh) return;
        e.preventDefault();
        resize(e.touches[0].clientX);
    }

    function resize(clientX) {
        const config = currentTh._resizeConfig;
        const diff = clientX - startX;
        let newWidth = startWidth + diff;

        // Apply constraints
        newWidth = Math.max(config.minWidth, Math.min(config.maxWidth, newWidth));

        currentTh.style.width = `${newWidth}px`;
        currentTh.style.minWidth = `${newWidth}px`;
    }

    function onMouseUp() {
        if (!currentTh) return;

        const config = currentTh._resizeConfig;
        const table = currentTh.closest('table');

        // Save width if persist is enabled
        if (config.persist) {
            saveWidths(table, config.storageKey);
        }

        // Update tooltips for cells that may now be overflowing
        updateOverflowTooltips(table);

        // Cleanup
        activeHandle.classList.remove('active');
        document.body.classList.remove('resizing');
        
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        document.removeEventListener('touchmove', onTouchMove);
        document.removeEventListener('touchend', onMouseUp);

        activeHandle = null;
        currentTh = null;
    }

    /**
     * Toggle DaisyUI tooltips based on text overflow
     * Enable tooltip when text is truncated, disable when fully visible
     */
    function updateOverflowTooltips(table) {
        const cells = table.querySelectorAll('tbody td');
        
        // Create canvas context for text measurement
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        cells.forEach((cell) => {
            // Find tooltip wrapper - look for our marker OR original tooltip class
            let tooltipDiv = cell.querySelector('[data-resizable-tooltip]');
            if (!tooltipDiv) {
                tooltipDiv = cell.querySelector('.tooltip[data-tip]');
                if (tooltipDiv) {
                    // Mark it for future lookups
                    tooltipDiv.dataset.resizableTooltip = 'true';
                }
            }
            
            if (!tooltipDiv) return; // Skip cells without tooltip
            
            // Skip static tooltips (always visible, not affected by overflow)
            if (tooltipDiv.classList.contains('tooltip-static')) return;
            
            // Get text element and content
            const textElement = tooltipDiv.querySelector('a, span:not(.mdi)') || tooltipDiv;
            const textContent = textElement.textContent?.trim() || '';
            
            if (!textContent) return;
            
            // Store original data-tip if not already stored
            if (!tooltipDiv.dataset.originalTip && tooltipDiv.dataset.tip) {
                tooltipDiv.dataset.originalTip = tooltipDiv.dataset.tip;
            }
            
            const originalTip = tooltipDiv.dataset.originalTip;
            if (!originalTip) return;
            
            // Get computed font style
            const computedStyle = window.getComputedStyle(textElement);
            ctx.font = `${computedStyle.fontSize} ${computedStyle.fontFamily}`;
            
            // Measure text width using canvas
            const textWidth = ctx.measureText(textContent).width;
            const cellWidth = cell.clientWidth;
            const padding = 24; // Account for cell padding and margins
            
            const isOverflowing = textWidth > (cellWidth - padding);
            
            if (isOverflowing) {
                // Enable tooltip
                tooltipDiv.dataset.tip = originalTip;
                tooltipDiv.classList.add('tooltip');
            } else {
                // Disable tooltip - remove data-tip but keep marker
                delete tooltipDiv.dataset.tip;
                tooltipDiv.classList.remove('tooltip');
            }
        });
    }

    function autoFitColumn(th, config) {
        const table = th.closest('table');
        const index = Array.from(th.parentElement.children).indexOf(th);
        const cells = table.querySelectorAll(`tbody tr td:nth-child(${index + 1})`);

        // Find max content width
        let maxWidth = th.scrollWidth;
        cells.forEach(cell => {
            maxWidth = Math.max(maxWidth, cell.scrollWidth + 16);
        });

        // Apply with constraints
        maxWidth = Math.max(config.minWidth, Math.min(config.maxWidth, maxWidth));
        th.style.width = `${maxWidth}px`;
        th.style.minWidth = `${maxWidth}px`;

        if (config.persist) {
            saveWidths(table, config.storageKey);
        }
    }

    function saveWidths(table, storageKey) {
        const widths = {};
        table.querySelectorAll('thead th').forEach((th, i) => {
            if (th.style.width) {
                widths[i] = th.style.width;
            }
        });
        try {
            localStorage.setItem(storageKey, JSON.stringify(widths));
        } catch (e) {
            console.warn('ResizableTable: Could not save to localStorage');
        }
    }

    function restoreWidths(table, storageKey) {
        try {
            const saved = localStorage.getItem(storageKey);
            if (!saved) return;

            const widths = JSON.parse(saved);
            const headers = table.querySelectorAll('thead th');
            
            Object.entries(widths).forEach(([index, width]) => {
                const th = headers[parseInt(index)];
                if (th) {
                    th.style.width = width;
                    th.style.minWidth = width;
                }
            });
        } catch (e) {
            console.warn('ResizableTable: Could not restore from localStorage');
        }
    }

    // Public API
    return {
        init,
        autoFitColumn
    };
})();

// Auto-export for module environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ResizableTable;
}
