import { Link, useViewTransitionState } from "react-router";
import { RecipeSummary } from "../api";
import { Towel } from "./towel";

export const RecipeCard = ({ recipe }: { recipe: RecipeSummary }) => {
  const to = `/recipes/${recipe.path}`;
  const isOpening = useViewTransitionState(to);
  return (
    <li className="peg">
      <Link to={to} viewTransition className="hanging">
        <span
          className="cloth"
          style={{ viewTransitionName: isOpening ? "towel" : undefined }}
        >
          <Towel path={recipe.path} />
        </span>
        <span className="tag">{recipe.name}</span>
      </Link>
    </li>
  );
};
