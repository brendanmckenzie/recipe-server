import { isRouteErrorResponse, Link, useRouteError } from "react-router";

export const ErrorRoute = () => {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error)
    ? error.status === 404
    : error instanceof Response && error.status === 404;
  return (
    <main className="page">
      <h1>{missing ? "No such recipe" : "Couldn’t load that"}</h1>
      <p>
        {missing
          ? "It may have been moved or renamed. "
          : "The recipe server didn’t answer. Reload to try again, or "}
        <Link to="/">{missing ? "See all recipes" : "go back to all recipes"}</Link>
      </p>
    </main>
  );
};
