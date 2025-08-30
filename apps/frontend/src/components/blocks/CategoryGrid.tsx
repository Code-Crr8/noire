import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";

// Again, this would fetch real data
async function getCategoriesByIds(ids: number[]) {
  console.log("Fetching categories for IDs:", ids);
  return ids.flatMap(id => [
    { id: `${id}-1`, name: `Category ${id}-A`, href: `/category/${id}-a` },
    { id: `${id}-2`, name: `Category ${id}-B`, href: `/category/${id}-b` },
    // ... creating mock data to fill the grid
  ]).slice(0, 8); // Assume we want max 8 items
}

interface CategoryGridProps {
  headline: string;
  categoryIds: number[];
  gridColumns?: '2' | '4';
}

export async function CategoryGrid({ headline, categoryIds, gridColumns = '4' }: CategoryGridProps) {
  const categories = await getCategoriesByIds(categoryIds);
  const gridColsClass = gridColumns === '2' ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4';

  return (
    <div className="w-full">
      <h2 className="text-3xl font-bold mb-6">{headline}</h2>
      <div className={`grid ${gridColsClass} gap-4`}>
        {categories.map((category) => (
          <Link href={category.href} key={category.id}>
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="flex aspect-square items-center justify-center p-6">
                <span className="text-lg font-semibold">{category.name}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
