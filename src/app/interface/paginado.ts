// Formato común de los listados paginados de la API

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface Paginated<T> {
    data: T[];
    meta: PaginationMeta;
}

export interface PaginationQuery {
    /** Default 1 */
    page?: number;
    /** Default 20, máximo 100 */
    limit?: number;
}