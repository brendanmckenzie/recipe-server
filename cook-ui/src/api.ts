export interface RecipeSummary {
  path: string;
  name: string;
  cuisine: string;
  ingredients: string[];
}

export interface Amount {
  quantity: number;
  quantityRaw: string;
  unit: string;
  isNumeric: boolean;
}

export interface Ingredient {
  name: string;
  amount: Amount;
}

export interface Step {
  section: string;
  markdown: string;
  ingredients: Ingredient[] | null;
}

export interface Recipe {
  name: string;
  metadata: { key: string; value: string }[];
  steps: Step[];
}

const query = async <T>(
  text: string,
  variables: Record<string, unknown> = {}
): Promise<T | null> => {
  const response = await fetch("/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: text, variables }),
  });
  if (!response.ok) {
    throw new Response("The recipe server isn't responding", {
      status: response.status,
    });
  }
  return (await response.json()).data;
};

let recipes: Promise<RecipeSummary[]> | undefined;

// The list only changes when a recipe is added, so fetch it once per page load
export const listRecipes = () => {
  recipes ??= query<{ recipes: RecipeSummary[] }>(
    `{ recipes { path name cuisine ingredients } }`
  )
    .then((data) => data?.recipes ?? [])
    .catch((error) => {
      recipes = undefined;
      throw error;
    });
  return recipes;
};

export const getRecipe = async (path: string) => {
  const data = await query<{ recipe: Recipe | null }>(
    `query GetRecipe($path: String!) {
      recipe(path: $path) {
        name
        metadata { key value }
        steps {
          section
          markdown
          ingredients {
            name
            amount { quantity quantityRaw unit isNumeric }
          }
        }
      }
    }`,
    { path }
  );
  if (!data?.recipe) {
    throw new Response("Not Found", { status: 404 });
  }
  return data.recipe;
};
