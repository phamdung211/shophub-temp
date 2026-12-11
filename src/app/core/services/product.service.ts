import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { PaginatedResponse } from '../model/api-response.model';
import { Product, ProductCategory } from '../model/product.model';

interface ApiResponse<T> {
  data: T;
}

export type ProductWriteRequest = Pick<Product,
  'title' | 'description' | 'price' | 'discountPercentage' | 'stock' | 'category' | 'thumbnail'
> & { brand: string };

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/products';

  getProducts(page = 1, limit = 8): Observable<PaginatedResponse<Product>> {
    return this.getPage(page, limit, {});
  }

  searchProducts(keyword: string, page = 1, limit = 8): Observable<PaginatedResponse<Product>> {
    return this.getPage(page, limit, { keyword: keyword.trim() });
  }

  getProductsByCategory(category: string, page = 1, limit = 8): Observable<PaginatedResponse<Product>> {
    return this.getPage(page, limit, { category });
  }

  getProductById(id: number | string): Observable<Product> {
    return this.http.get<ApiResponse<Product>>(`${this.apiUrl}/${id}`).pipe(map(({ data }) => data));
  }

  getCategories(): Observable<ProductCategory[]> {
    return this.http.get<ApiResponse<ProductCategory[]>>(`${this.apiUrl}/categories`).pipe(map(({ data }) => data));
  }

  addProduct(product: ProductWriteRequest): Observable<Product> {
    return this.http.post<ApiResponse<Product>>(this.apiUrl, product).pipe(map(({ data }) => data));
  }

  updateProduct(id: number | string, product: ProductWriteRequest): Observable<Product> {
    return this.http.put<ApiResponse<Product>>(`${this.apiUrl}/${id}`, product).pipe(map(({ data }) => data));
  }

  deleteProduct(id: number | string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  private getPage(page: number, limit: number, params: Record<string, string>): Observable<PaginatedResponse<Product>> {
    const skip = Math.max(0, (page - 1) * limit);
    return this.http.get<ApiResponse<Product[]>>(this.apiUrl, { params }).pipe(
      map(({ data }) => ({ products: data.slice(skip, skip + limit), total: data.length, skip, limit })),
    );
  }
}
