/**
 * DataTable Widget - Reusable table component with search, sort, and pagination
 * 
 * Usage:
 * <table data-datatable data-search-input="#search-users" data-page-size="10">
 *   <thead><tr><th data-sortable>Name</th></tr></thead>
 *   <tbody>...</tbody>
 * </table>
 */
(function() {
    'use strict';

    class DataTable {
        constructor(table) {
            this.table = table;
            this.tbody = table.querySelector('tbody');
            this.rows = Array.from(this.tbody.querySelectorAll('tr'));
            this.filteredRows = [...this.rows];
            this.pageSize = parseInt(table.dataset.pageSize) || 10;
            this.currentPage = 1;
            this.sortColumn = null;
            this.sortDirection = 'asc';
            
            this.init();
        }

        init() {
            this.setupSearch();
            this.setupSortable();
            this.setupPagination();
            this.render();
        }

        setupSearch() {
            const searchSelector = this.table.dataset.searchInput;
            if (!searchSelector) return;

            const searchInput = document.querySelector(searchSelector);
            if (!searchInput) return;

            searchInput.addEventListener('input', (e) => {
                const query = e.target.value.toLowerCase().trim();
                this.filter(query);
            });
        }

        filter(query) {
            if (!query) {
                this.filteredRows = [...this.rows];
            } else {
                this.filteredRows = this.rows.filter(row => {
                    const text = row.textContent.toLowerCase();
                    return text.includes(query);
                });
            }
            this.currentPage = 1;
            this.render();
        }

        setupSortable() {
            const headers = this.table.querySelectorAll('th[data-sortable]');
            headers.forEach((th, index) => {
                th.style.cursor = 'pointer';
                th.classList.add('select-none');
                
                // Add sort icon
                const icon = document.createElement('span');
                icon.className = 'mdi mdi-unfold-more-horizontal ml-1 text-base-content/40';
                icon.dataset.sortIcon = '';
                th.appendChild(icon);

                th.addEventListener('click', () => this.sort(index, th));
            });
        }

        sort(columnIndex, th) {
            // Toggle direction
            if (this.sortColumn === columnIndex) {
                this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
            } else {
                this.sortColumn = columnIndex;
                this.sortDirection = 'asc';
            }

            // Update icons
            this.table.querySelectorAll('[data-sort-icon]').forEach(icon => {
                icon.className = 'mdi mdi-unfold-more-horizontal ml-1 text-base-content/40';
            });
            const icon = th.querySelector('[data-sort-icon]');
            icon.className = `mdi mdi-arrow-${this.sortDirection === 'asc' ? 'up' : 'down'} ml-1`;
            icon.style.color = 'var(--theme-primary)';

            // Sort rows
            this.filteredRows.sort((a, b) => {
                const aCell = a.cells[columnIndex];
                const bCell = b.cells[columnIndex];
                const aVal = aCell?.dataset.sortValue || aCell?.textContent.trim() || '';
                const bVal = bCell?.dataset.sortValue || bCell?.textContent.trim() || '';

                // Try numeric sort
                const aNum = parseFloat(aVal);
                const bNum = parseFloat(bVal);
                if (!isNaN(aNum) && !isNaN(bNum)) {
                    return this.sortDirection === 'asc' ? aNum - bNum : bNum - aNum;
                }

                // String sort
                const compare = aVal.localeCompare(bVal, 'es', { sensitivity: 'base' });
                return this.sortDirection === 'asc' ? compare : -compare;
            });

            this.render();
        }

        setupPagination() {
            // Create pagination container
            const paginationId = `pagination-${Math.random().toString(36).substr(2, 9)}`;
            const container = document.createElement('div');
            container.id = paginationId;
            container.className = 'flex items-center justify-between mt-4 text-sm';
            this.table.parentNode.insertBefore(container, this.table.nextSibling);
            this.paginationContainer = container;
        }

        render() {
            // Calculate pagination
            const totalRows = this.filteredRows.length;
            const totalPages = Math.ceil(totalRows / this.pageSize);
            const start = (this.currentPage - 1) * this.pageSize;
            const end = start + this.pageSize;

            // Clear tbody and add visible rows
            this.tbody.innerHTML = '';
            const visibleRows = this.filteredRows.slice(start, end);
            
            if (visibleRows.length === 0) {
                const emptyRow = document.createElement('tr');
                emptyRow.innerHTML = `<td colspan="100" class="text-center text-base-content/60 py-8">
                    <span class="mdi mdi-file-search-outline text-3xl"></span>
                    <p class="mt-2">No se encontraron resultados</p>
                </td>`;
                this.tbody.appendChild(emptyRow);
            } else {
                visibleRows.forEach(row => this.tbody.appendChild(row.cloneNode(true)));
            }

            // Render pagination
            this.renderPagination(totalRows, totalPages);
        }

        renderPagination(totalRows, totalPages) {
            const start = (this.currentPage - 1) * this.pageSize + 1;
            const end = Math.min(this.currentPage * this.pageSize, totalRows);

            this.paginationContainer.innerHTML = `
                <span class="text-base-content/60">
                    Mostrando ${totalRows > 0 ? start : 0}-${end} de ${totalRows}
                </span>
                <div class="join">
                    <button class="join-item btn btn-sm ${this.currentPage === 1 ? 'btn-disabled' : ''}" 
                            data-page="prev">
                        <span class="mdi mdi-chevron-left"></span>
                    </button>
                    ${this.renderPageNumbers(totalPages)}
                    <button class="join-item btn btn-sm ${this.currentPage >= totalPages ? 'btn-disabled' : ''}" 
                            data-page="next">
                        <span class="mdi mdi-chevron-right"></span>
                    </button>
                </div>
            `;

            // Add event listeners
            this.paginationContainer.querySelectorAll('[data-page]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const page = btn.dataset.page;
                    if (page === 'prev' && this.currentPage > 1) {
                        this.currentPage--;
                    } else if (page === 'next' && this.currentPage < totalPages) {
                        this.currentPage++;
                    } else if (!isNaN(page)) {
                        this.currentPage = parseInt(page);
                    }
                    this.render();
                });
            });
        }

        renderPageNumbers(totalPages) {
            if (totalPages <= 5) {
                return Array.from({ length: totalPages }, (_, i) => i + 1)
                    .map(p => this.pageButton(p)).join('');
            }

            const pages = [];
            pages.push(this.pageButton(1));
            
            if (this.currentPage > 3) {
                pages.push('<button class="join-item btn btn-sm btn-disabled">...</button>');
            }
            
            for (let i = Math.max(2, this.currentPage - 1); i <= Math.min(totalPages - 1, this.currentPage + 1); i++) {
                pages.push(this.pageButton(i));
            }
            
            if (this.currentPage < totalPages - 2) {
                pages.push('<button class="join-item btn btn-sm btn-disabled">...</button>');
            }
            
            pages.push(this.pageButton(totalPages));
            
            return pages.join('');
        }

        pageButton(page) {
            const active = page === this.currentPage;
            return `<button class="join-item btn btn-sm ${active ? 'btn-active' : ''}" data-page="${page}">${page}</button>`;
        }
    }

    // Auto-initialize all data-datatable elements
    function initDataTables() {
        document.querySelectorAll('[data-datatable]').forEach(table => {
            if (!table._datatable) {
                table._datatable = new DataTable(table);
            }
        });
    }

    // Initialize on DOMContentLoaded and expose globally
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDataTables);
    } else {
        initDataTables();
    }

    window.DataTable = DataTable;
    window.initDataTables = initDataTables;
})();
