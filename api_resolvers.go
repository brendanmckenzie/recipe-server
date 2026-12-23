package main

import (
	"io/fs"
	"log"
	"path"
	"strings"

	"github.com/graphql-go/graphql"
)

func resolveFolder(params graphql.ResolveParams) (interface{}, error) {
	path := params.Args["path"].(string)

	entries, err := fs.ReadDir(fsys, path)
	result := make([]FolderItemObj, 0)

	for _, item := range entries {
		if strings.HasPrefix(item.Name(), ".") {
			continue
		} else if item.IsDir() {
			result = append(result, FolderItemObj{
				Name: item.Name(),
				Type: "folder",
			})
		} else if strings.HasSuffix(item.Name(), ".cook") {
			result = append(result, FolderItemObj{
				Name: item.Name(),
				Type: "recipe",
			})
		}
	}

	return result, err
}

// resolveRecipes lists every recipe, skipping (and logging) any that fail to parse
func resolveRecipes(params graphql.ResolveParams) (interface{}, error) {
	result := make([]RecipeSummaryObj, 0)

	err := fs.WalkDir(fsys, ".", func(file string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if entry.IsDir() {
			if file != "." && strings.HasPrefix(entry.Name(), ".") {
				return fs.SkipDir
			}
			return nil
		}
		if strings.HasPrefix(entry.Name(), ".") || !strings.HasSuffix(entry.Name(), ".cook") {
			return nil
		}

		raw, err := fs.ReadFile(fsys, file)
		if err != nil {
			log.Printf("skipping %s: %v\n", file, err)
			return nil
		}
		recipe, err := ParseString(string(raw))
		if err != nil {
			log.Printf("skipping %s: %v\n", file, err)
			return nil
		}

		name := recipe.Metadata["name"]
		if name == "" {
			name = strings.ReplaceAll(strings.TrimSuffix(path.Base(file), ".cook"), "-", " ")
		}
		ingredients := make([]string, 0)
		seen := make(map[string]bool)
		for _, step := range recipe.Steps {
			for _, ingredient := range step.Ingredients {
				if !seen[ingredient.Name] {
					seen[ingredient.Name] = true
					ingredients = append(ingredients, ingredient.Name)
				}
			}
		}

		result = append(result, RecipeSummaryObj{
			Path:        file,
			Name:        name,
			Cuisine:     recipe.Metadata["cuisine"],
			Ingredients: ingredients,
		})
		return nil
	})

	return result, err
}

func resolveRecipe(params graphql.ResolveParams) (interface{}, error) {
	path := params.Args["path"].(string)
	recipeRaw, err := fs.ReadFile(fsys, path)
	if err != nil {
		return nil, err
	}
	recipe, err := ParseString(string(recipeRaw))
	if err != nil {
		return nil, err
	}

	metadata := make([]MapTypeObj, 0)
	for key, value := range recipe.Metadata {
		metadata = append(metadata, MapTypeObj{
			Key:   key,
			Value: value,
		})
	}

	name := recipe.Metadata["name"]
	if name == "" {
		name = path
	}

	res := RecipeObj{
		Name:     name,
		Steps:    recipe.Steps,
		Metadata: metadata,
	}
	return res, err
}
