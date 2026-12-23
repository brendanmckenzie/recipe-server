import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Outlet, ScrollRestoration } from "react-router";
import { RouterProvider } from "react-router/dom";
import { getRecipe, listRecipes } from "./api";
import { ErrorRoute } from "./routes/error";
import { HomeRoute } from "./routes/home";
import { RecipeRoute } from "./routes/recipe";

import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/familjen-grotesk";
import "./index.css";

const router = createBrowserRouter([
  {
    element: (
      <>
        <Outlet />
        <ScrollRestoration />
      </>
    ),
    errorElement: <ErrorRoute />,
    hydrateFallbackElement: <></>,
    children: [
      { path: "/", element: <HomeRoute />, loader: listRecipes },
      {
        path: "/recipes/*",
        element: <RecipeRoute />,
        loader: async ({ params }) => {
          const path = params["*"]!;
          return { path, recipe: await getRecipe(path) };
        },
      },
      { path: "*", element: <ErrorRoute />, loader: () => { throw new Response("Not Found", { status: 404 }); } },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
