import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Article, ArticleDetail, ArticlesQuery } from '../interface/articulos';
import { Paginated } from '../interface/paginado';
import { api, toParams } from './api-utils';

@Injectable({ providedIn: 'root' })
export class ArticlesService {
  private readonly http = inject(HttpClient);

  /** GET /api/articles — catálogo paginado con búsqueda y filtros */
  list(query: ArticlesQuery = {}): Observable<Paginated<Article>> {
    return this.http.get<Paginated<Article>>(api('/articles'), { params: toParams(query) });
  }

  /** GET /api/articles/:articulo — detalle con datos comerciales */
  get(articulo: number): Observable<ArticleDetail> {
    return this.http.get<ArticleDetail>(api(`/articles/${articulo}`));
  }
}