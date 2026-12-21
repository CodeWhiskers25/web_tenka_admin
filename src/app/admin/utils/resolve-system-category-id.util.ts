import { catchError, map, Observable, of } from 'rxjs';
import { CategoryService } from '../services/category-service';
const ALL_CATEGORIES_LIMIT = 1000;
export function resolveSystemCategoryId(
  categoryService: CategoryService,
  companyId: number,
): Observable<number | null> {
  return categoryService.getCategories(companyId, 1, ALL_CATEGORIES_LIMIT, true).pipe(
    map((response) => response.categories.find((category) => category.isSystem)?.id ?? null),
    catchError(() => of(null)),
  );
}
