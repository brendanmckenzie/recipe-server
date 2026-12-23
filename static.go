package main

import (
	"embed"
	"io/fs"
	"net/http"
	"strings"
)

//go:embed cook-ui/build/*
var content embed.FS

type SpaHandler struct {
	Root fs.FS
}

func (h *SpaHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	path := strings.TrimPrefix(r.URL.Path, "/")
	isAsset := strings.HasPrefix(path, "assets/")

	info, err := fs.Stat(h.Root, path)
	found := err == nil && !info.IsDir()

	if found && isAsset {
		// asset file names contain a content hash, so they never change
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		w.Header().Set("Cache-Control", "no-cache")
	}

	if !found && !isAsset {
		// client-side route
		r.URL.Path = "/"
	}

	http.FileServer(http.FS(h.Root)).ServeHTTP(w, r)
}

var subfs, _ = fs.Sub(content, "cook-ui/build")

var staticHandler = &SpaHandler{
	Root: subfs,
}
