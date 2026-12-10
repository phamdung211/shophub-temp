import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Product } from '../../../core/model/product.model';
import { CatalogService } from '../../../core/services/catalog.service';
import { CartService } from '../../../core/services/cart.service';
import { ProductCardComponent } from '../components/product-card/product-card.component';
import { FilterCriteria, ProductFilterBarComponent } from '../product-filter-bar/product-filter-bar.component';

@Component({
  selector: 'app-product-catalog',
  standalone: true,
  imports: [CommonModule, ProductCardComponent, ProductFilterBarComponent],
  templateUrl: './product-catalog.component.html',
  styleUrl: './product-catalog.component.scss',
})
export class ProductCatalogComponent implements OnInit {
  private productService = inject(CatalogService);
  private cartService = inject(CartService);
  private router = inject(Router);
  products: Product[] = [];
  allLoadedProducts: Product[] = [];   // Danh sách gốc đầy đủ để làm dữ liệu lọc
  isLoading = false;
  errorMessage = '';

  searchKeyword = '';
  selectedCategory = 'all';

  // Quản lý phân trang
  currentPage = 1;
  readonly pageSize = 8;
  totalProducts = 0;

  // Placeholder cho hiệu ứng Skeleton Loading
  skeletonArray = Array(8).fill(0);

  get totalPages(): number {
    return Math.ceil(this.totalProducts / this.pageSize) || 1;
  }

  get visiblePages(): number[] {
    const pages: number[] = [];
    const total = this.totalPages;
    const current = this.currentPage;
    const maxVisible = 5;

    let start = Math.max(1, current - Math.floor(maxVisible / 2));
    let end = Math.min(total, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  }

  get startIndex(): number {
    if (this.totalProducts === 0) return 0;
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get endIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalProducts);
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const keyword = this.searchKeyword.trim();
    let request$;

    if (keyword) {
      // Tìm kiếm server-side có phân trang
      request$ = this.productService.searchProducts(
        keyword,
        this.currentPage,
        this.pageSize,
      );
    } else if (this.selectedCategory && this.selectedCategory !== 'all') {
      // Lọc theo danh mục có phân trang
      request$ = this.productService.getProductsByCategory(
        this.selectedCategory,
        this.currentPage,
        this.pageSize,
      );
    } else {
      // Lấy toàn bộ danh sách có phân trang
      request$ = this.productService.getProducts(
        this.currentPage,
        this.pageSize,
      );
    }

    request$.subscribe({
      next: (response) => {
        this.allLoadedProducts = response.products;
        this.products = response.products;
        this.totalProducts = response.total;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Lỗi khi tải danh sách sản phẩm:', err);
        this.errorMessage =
          'Không tải được danh sách sản phẩm từ máy chủ ShopHub.';
        this.isLoading = false;
      },
    });
  }

  onSearchChange(keyword: string): void {
    this.searchKeyword = keyword;
    this.currentPage = 1;
    this.loadProducts();
  }

  onCategoryChange(category: string): void {
    this.selectedCategory = category;
    this.currentPage = 1;
    this.loadProducts();
  }

  goToPage(page: number): void {
    if (
      page < 1 ||
      page > this.totalPages ||
      page === this.currentPage ||
      this.isLoading
    ) {
      return;
    }
    this.currentPage = page;
    this.loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  nextPage(): void {
    this.goToPage(this.currentPage + 1);
  }

  prevPage(): void {
    this.goToPage(this.currentPage - 1);
  }

  onAddToCart(product: Product): void {
    this.cartService.addToCart(product, 1);
  }

  onBuyNow(product: Product): void {
    this.cartService.addToCart(product, 1);
    this.router.navigate(['/cart']);
  }
  @Input() set category(val: string | undefined) {
    this.selectedCategory = val || 'all';
    this.currentPage = 1;
    this.loadProducts();
  }

  onFilterChange(criteria: FilterCriteria): void {
    //lọc kết hợp nhiều điều kiện từ mảng gốc allLoadedProducts
    let filtered = this.allLoadedProducts.filter((item) => {
      const matchCat = criteria.category === 'all' || item.category === criteria.category;
      const matchPrice = criteria.maxPrice >= 2000 ? true : item.price <= criteria.maxPrice;
      const matchRating = (item.rating ?? 0) >= criteria.minRating;
      const matchKeyword =
        !criteria.keyword ||
        item.title.toLowerCase().includes(criteria.keyword.toLowerCase());
      return matchCat && matchPrice && matchRating && matchKeyword;
    });
    //Sorting
    switch (criteria.sortBy) {
      case 'price-asc':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        filtered.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'rating-desc':
        filtered.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        break;
    }
    //cập nhật kết quả hiển thị ra giao diện
    this.products = filtered;
    this.totalProducts = filtered.length;
  }

}
