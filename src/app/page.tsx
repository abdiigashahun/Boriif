import { getDictionary, CATEGORY_SLUGS } from "@/i18n";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  const dict = getDictionary("om");

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12">
      <section className="space-y-4 pb-12">
        <Badge variant="secondary">{dict.home.heroBadge}</Badge>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {dict.home.heroTitle}
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          {dict.home.heroSubtitle}
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">
          {dict.home.categoriesTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_SLUGS.map((slug) => {
            const cat = dict.categories[slug];
            return (
              <Card key={slug}>
                <CardHeader>
                  <CardTitle>{cat.name}</CardTitle>
                  <CardDescription>{cat.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>
    </main>
  );
}
