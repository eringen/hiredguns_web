PYTHON ?= python3
ARCHIVE := external/downloads/HiredGunsCD32_DevFiles.tar.xz
SOURCE_URL := https://archive.org/download/hired-guns-cd-32-dev-files/HiredGunsCD32_DevFiles.tar.xz
XMP_ARCHIVE := external/downloads/libxmp-4.6.2.tar.gz

.PHONY: source source-full inventory preview-build preview test
source: $(ARCHIVE)
	$(PYTHON) tools/import_source.py "$(ARCHIVE)" --prune

source-full: $(ARCHIVE)
	$(PYTHON) tools/import_source.py "$(ARCHIVE)" --all-files

$(ARCHIVE):
	mkdir -p external/downloads
	curl --fail --location --retry 3 --output "$@.part" "$(SOURCE_URL)"
	mv "$@.part" "$@"

inventory: $(ARCHIVE)
	$(PYTHON) tools/import_source.py "$(ARCHIVE)" --inventory-only

$(XMP_ARCHIVE):
	mkdir -p external/downloads
	curl -fsSL https://codeload.github.com/libxmp/libxmp/tar.gz/refs/tags/libxmp-4.6.2 -o "$@.part"
	mv "$@.part" "$@"

build/render-music: tools/render-music.c $(XMP_ARCHIVE)
	echo "88c8c68a5e38966c8735b20e63c552ed014ec75dde711dc7549a3eff4e4555cd  $(XMP_ARCHIVE)" | shasum -a 256 -c -
	mkdir -p build/tracker-src
	tar -xf $(XMP_ARCHIVE) -C build/tracker-src --strip-components=1
	cmake -S build/tracker-src -B build/tracker -DBUILD_SHARED=OFF -DLIBXMP_DISABLE_DEPACKERS=ON -DCMAKE_BUILD_TYPE=Release
	cmake --build build/tracker --parallel 4
	$(CC) -Ibuild/tracker-src/include tools/render-music.c build/tracker/libxmp.a -lm -o "$@"

# Every build starts empty and rerenders all nine original MED modules.
preview-build: source build/render-music
	$(PYTHON) tools/build-preview.py

preview: preview-build
	$(PYTHON) tools/serve.py

test:
	npm test
