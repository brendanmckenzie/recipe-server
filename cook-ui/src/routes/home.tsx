import { useDeferredValue, useEffect } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { RecipeSummary } from "../api";
import { RecipeCard } from "../components/recipe-card";

const label = (folder: string) =>
  folder === "misc"
    ? "Everything else"
    : folder.replace(/(^|-)(\w)/g, (_, dash, ch) => (dash ? "-" : "") + ch.toUpperCase());

const matches = (recipe: RecipeSummary, search: string) => {
  const text = [recipe.name, recipe.cuisine, recipe.path, ...recipe.ingredients]
    .join(" ")
    .toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};

const Rail = ({ recipes }: { recipes: RecipeSummary[] }) => (
  <ul className="rail">
    {recipes.map((recipe) => (
      <RecipeCard key={recipe.path} recipe={recipe} />
    ))}
  </ul>
);

export const HomeRoute = () => {
  const recipes = useLoaderData() as RecipeSummary[];
  const [params, setParams] = useSearchParams();
  const path = params.get("path") ?? "";
  const input = params.get("q") ?? "";
  const search = useDeferredValue(input.trim());

  const crumbs = path ? path.split("/") : [];
  const here = recipes.filter((r) => !path || r.path.startsWith(`${path}/`));

  // Group by the next folder down; loose recipes sit with "misc"
  const groups = new Map<string, RecipeSummary[]>();
  for (const recipe of here) {
    const rest = recipe.path.split("/").slice(crumbs.length);
    const folder = rest.length > 1 ? rest[0] : path ? "" : "misc";
    groups.set(folder, [...(groups.get(folder) ?? []), recipe]);
  }
  const folders = [...groups.keys()].sort(
    (a, b) =>
      Number(a === "misc" || !a) - Number(b === "misc" || !b) ||
      a.localeCompare(b)
  );
  const found = search ? here.filter((r) => matches(r, search)) : [];

  useEffect(() => {
    document.title = crumbs.length
      ? `${label(crumbs[crumbs.length - 1])} recipes`
      : "Recipes";
  }, [path]);

  const onSearch = (value: string) =>
    setParams(
      (current) => {
        value ? current.set("q", value) : current.delete("q");
        return current;
      },
      { replace: true, preventScrollReset: true }
    );

  return (
    <main className="page">
      <header className="masthead">
        <div>
          {crumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="crumbs">
              <Link to="/">All recipes</Link>
              {crumbs.slice(0, -1).map((crumb, i) => (
                <Link key={i} to={`/?path=${crumbs.slice(0, i + 1).join("/")}`}>
                  {label(crumb)}
                </Link>
              ))}
            </nav>
          )}
          <h1>{crumbs.length ? label(crumbs[crumbs.length - 1]) : "Recipes"}</h1>
        </div>
        <input
          type="search"
          aria-label="Search recipes"
          placeholder="Search a dish or ingredient"
          value={input}
          onChange={(e) => onSearch(e.target.value)}
        />
      </header>

      {search ? (
        <section>
          <p role="status" className="count">
            {found.length === 0
              ? `Nothing with “${search}”. Try a single ingredient, like cumin.`
              : `${found.length} ${found.length === 1 ? "recipe" : "recipes"}`}
          </p>
          <Rail recipes={found} />
        </section>
      ) : here.length === 0 ? (
        <p>
          There are no recipes here. <Link to="/">See all recipes</Link>
        </p>
      ) : (
        folders.map((folder) => {
          const group = groups.get(folder)!;
          const target = [...crumbs, folder].join("/");
          const isFolder =
            folder && recipes.some((r) => r.path.startsWith(`${target}/`));
          return (
            <section key={folder}>
              {folder && (
                <h2>
                  {isFolder && folder !== "misc" ? (
                    <Link to={`/?path=${target}`}>{label(folder)}</Link>
                  ) : (
                    label(folder)
                  )}
                </h2>
              )}
              <Rail recipes={group} />
            </section>
          );
        })
      )}
    </main>
  );
};
