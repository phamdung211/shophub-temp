import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { PaginatedResponse } from '../model/api-response.model';
import { Product, ProductCategory } from '../model/product.model';
import { CurrencyService } from './currency.service';

interface ApiResponse<T> {
  data: T;
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly currency = inject(CurrencyService);
  private readonly apiUrl = '/api/products';

  getProducts(page = 1, limit = 8): Observable<PaginatedResponse<Product>> {
    return this.getPage(page, limit, new HttpParams());
  }

  searchProducts(keyword: string, page = 1, limit = 8): Observable<PaginatedResponse<Product>> {
    return this.getPage(page, limit, new HttpParams().set('keyword', keyword.trim()));
  }

  getProductsByCategory(category: string, page = 1, limit = 8): Observable<PaginatedResponse<Product>> {
    return this.getPage(page, limit, new HttpParams().set('category', category));
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<ApiResponse<Product>>(`${this.apiUrl}/${id}`).pipe(
      map(({ data }) => this.toStorefrontProduct(data)),
    );
  }

  getCategories(): Observable<ProductCategory[]> {
    return this.http.get<ApiResponse<ProductCategory[]>>(`${this.apiUrl}/categories`).pipe(
      map(({ data }) => data),
    );
  }

  private getPage(page: number, limit: number, params: HttpParams): Observable<PaginatedResponse<Product>> {
    const skip = Math.max(0, (page - 1) * limit);
    return this.http.get<ApiResponse<Product[]>>(this.apiUrl, { params }).pipe(
      map(({ data }) => ({
        products: data.slice(skip, skip + limit).map((product) => this.toStorefrontProduct(product)),
        total: data.length,
        skip,
        limit,
      })),
    );
  }

  private toStorefrontProduct(product: Product): Product {
    return { ...product, price: this.currency.toUsd(product.price) };
  }
}
