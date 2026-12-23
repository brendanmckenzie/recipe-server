import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import { Link, useLoaderData, useViewTransitionState } from "react-router";
import { Recipe } from "../api";
import { formatAmount, totalIngredients } from "../amounts";
import { Towel } from "../components/towel";
import { useWakeLock } from "../hooks/use-wake-lock";

const SCALES: [number, string][] = [
  [0.5, "½×"],
  [1, "1×"],
  [2, "2×"],
  [3, "3×"],
];
const SERVES = ["serves", "servings", "yield"];

const toggled = (set: Set<number>, item: number) => {
  const next = new Set(set);
  next.delete(item) || next.add(item);
  return next;
};

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const Fact = ({ name, value, scale }: { name: string; value: string; scale: number }) => {
  if (/^https?:\/\//.test(value)) {
    const host = URL.canParse(value)
      ? new URL(value).hostname.replace(/^www\./, "")
      : "link";
    return (
      <div className="no-print">
        <dt>{capitalise(name)}</dt>
        <dd>
          <a href={value} target="_blank" rel="noreferrer">
            {host}
          </a>
        </dd>
      </div>
    );
  }
  const scaled = SERVES.includes(name)
    ? value.replace(/\d+(\.\d+)?/g, (n) => `${Number(n) * scale}`)
    : value;
  return (
    <div>
      <dt>{capitalise(name)}</dt>
      <dd>{name === "cuisine" ? capitalise(scaled) : scaled}</dd>
    </div>
  );
};

export const RecipeRoute = () => {
  const { path, recipe } = useLoaderData() as { path: string; recipe: Recipe };
  const [scale, setScale] = useState(1);
  const [gathered, setGathered] = useState(new Set<number>());
  const [done, setDone] = useState(new Set<number>());
  const wakeLock = useWakeLock();

  const folder = path.split("/").slice(0, -1).join("/");
  const back = folder ? `/?path=${folder}` : "/";
  const isClosing = useViewTransitionState("/");

  useEffect(() => {
    document.title = recipe.name;
  }, [recipe]);

  const ingredients = totalIngredients(
    recipe.steps.flatMap((step) => step.ingredients ?? [])
  );
  const facts = recipe.metadata
    .filter(({ key }) => key !== "name")
    .sort((a, b) => a.key.localeCompare(b.key));

  let number = 0;

  return (
    <main className="page recipe">
      <nav aria-label="Breadcrumb" className="crumbs no-print">
        <Link to="/" viewTransition>
          All recipes
        </Link>
        {folder && <Link to={back}>{capitalise(folder.split("/").pop()!)}</Link>}
      </nav>

      <header className="hero">
        <div
          className="cloth"
          style={{ viewTransitionName: isClosing ? undefined : "towel" }}
        >
          <Towel path={path} />
        </div>
        <div className="hero-text">
          <h1>{recipe.name}</h1>
          {facts.length > 0 && (
            <dl>
              {facts.map(({ key, value }) => (
                <Fact key={key} name={key} value={value} scale={scale} />
              ))}
            </dl>
          )}
          {wakeLock.isSupported && (
            <label className="switch no-print">
              <input
                type="checkbox"
                role="switch"
                checked={wakeLock.enabled}
                onChange={(e) => wakeLock.setEnabled(e.target.checked)}
              />
              Keep the screen on while I cook
            </label>
          )}
        </div>
      </header>

      <div className="columns">
        {ingredients.length > 0 && (
          <section className="ingredients" aria-labelledby="ingredients">
            <div className="ingredients-head">
              <h2 id="ingredients">Ingredients</h2>
              <div className="scale no-print" role="group" aria-label="Scale recipe">
                {SCALES.map(([value, text]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={scale === value}
                    onClick={() => setScale(value)}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
            <ul>
              {ingredients.map(({ name, amounts }, i) => (
                <li key={name}>
                  <label>
                    <input
                      type="checkbox"
                      checked={gathered.has(i)}
                      onChange={() => setGathered(toggled(gathered, i))}
                    />
                    <span className="name">{name}</span>
                    <span className="amount">
                      {amounts.map((a) => formatAmount(a, scale)).join(" + ")}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="method" aria-labelledby="method">
          <h2 id="method">Method</h2>
          {recipe.steps.map((step, i) => {
            if (step.section) {
              return <h3 key={i}>{step.section}</h3>;
            }
            if (!step.markdown) {
              return null;
            }
            number += 1;
            const measured = (step.ingredients ?? [])
              .map(({ name, amount }) => ({ name, amount: formatAmount(amount, scale) }))
              .filter(({ amount }) => amount);
            return (
              <div key={i} className={done.has(i) ? "step done" : "step"}>
                <button
                  type="button"
                  aria-pressed={done.has(i)}
                  aria-label={`Step ${number} done`}
                  onClick={() => setDone(toggled(done, i))}
                >
                  {done.has(i) ? "✓" : number}
                </button>
                <div>
                  <Markdown>{step.markdown}</Markdown>
                  {measured.length > 0 && (
                    <ul className="measures">
                      {measured.map(({ name, amount }, j) => (
                        <li key={j}>
                          <b>{amount}</b> {name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </main>
  );
};
