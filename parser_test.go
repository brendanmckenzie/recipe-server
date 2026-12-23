package main

import "testing"

func mustParse(t *testing.T, s string) *Recipe {
	t.Helper()
	recipe, err := ParseString(s)
	if err != nil {
		t.Fatal(err)
	}
	return recipe
}

func TestTitleWithoutKey(t *testing.T) {
	recipe := mustParse(t, ">> Lamb Curry\n>> cuisine: Indian")
	if recipe.Metadata["name"] != "Lamb Curry" || recipe.Metadata["cuisine"] != "Indian" {
		t.Errorf("got %v", recipe.Metadata)
	}
}

func TestTimers(t *testing.T) {
	for input, want := range map[string]string{
		"Wait ~{30 seconds}.":     "Wait 30 seconds.",
		"Wait ~{8-10 minutes}.":   "Wait 8-10 minutes.",
		"Wait ~{8-10%minutes}.":   "Wait 8-10 minutes.",
		"Wait ~{1.5%hours}.":      "Wait 1.5 hours.",
		"Wait ~rest{1/2%hour} ok": "Wait 1/2 hour ok",
	} {
		if got := mustParse(t, input).Steps[0].Directions; got != want {
			t.Errorf("%q: got %q, want %q", input, got, want)
		}
	}
}

func TestSections(t *testing.T) {
	for _, input := range []string{"#Step 2: Base", "-- Base", "== Base ==", "= Base"} {
		if got := mustParse(t, input).Steps[0].Section; got != "Base" {
			t.Errorf("%q: got %q", input, got)
		}
	}
}

func TestAmounts(t *testing.T) {
	for input, want := range map[string]IngredientAmount{
		"2%tbsp":  {true, 2, "2", "tbsp"},
		"2 tbsp":  {true, 2, "2", "tbsp"},
		"1/2 tsp": {true, 0.5, "1/2", "tsp"},
		"6-8":     {false, 0, "6-8", ""},
		"splash":  {false, 0, "splash", ""},
		"1/0":     {false, 0, "1/0", ""},
	} {
		step := mustParse(t, "Add @oil{"+input+"} now").Steps[0]
		if got := step.Ingredients[0].Amount; got != want {
			t.Errorf("%q: got %+v, want %+v", input, got, want)
		}
		if step.Markdown != "Add *oil* now" || step.Directions != "Add oil now" {
			t.Errorf("%q: got %q / %q", input, step.Markdown, step.Directions)
		}
	}
}
