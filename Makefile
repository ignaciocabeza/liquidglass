# Release commands for the liquidglass package. Run `make` for the list.

PKG     := packages/liquidglass
VERSION := $(shell node -p "require('./$(PKG)/package.json').version")
TAG     := v$(VERSION)

.PHONY: help check pack publish

help:
	@echo "make check    install, build, test, typecheck, write the Markdown docs and lint the package"
	@echo "make pack     check, then list what npm would publish (nothing is uploaded)"
	@echo "make publish  publish @ignaciocabeza/liquidglass@$(VERSION) to npm from this machine, then push the tag $(TAG)"

check:
	pnpm install --frozen-lockfile
	pnpm build:lib
	pnpm test
	pnpm typecheck
	pnpm --filter demo build
	pnpm --filter demo agent-docs
	npx --yes publint@0.3.25 $(PKG)

pack: check
	cd $(PKG) && npm publish --dry-run --ignore-scripts

publish:
	@test "$$(git rev-parse --abbrev-ref HEAD)" = main || { echo "Publish from main."; exit 1; }
	@test -z "$$(git status --porcelain --untracked-files=no)" || { echo "Commit or stash your changes first."; exit 1; }
	@git fetch -q origin main
	@test "$$(git rev-parse HEAD)" = "$$(git rev-parse origin/main)" || { echo "main differs from origin/main: pull or push first."; exit 1; }
	@! git rev-parse -q --verify "refs/tags/$(TAG)" >/dev/null || { echo "The tag $(TAG) already exists: bump the version in $(PKG)/package.json."; exit 1; }
	@! npm view "@ignaciocabeza/liquidglass@$(VERSION)" version 2>/dev/null | grep -q . || { echo "@ignaciocabeza/liquidglass@$(VERSION) is already on npm: bump the version in $(PKG)/package.json."; exit 1; }
	@grep -Eq "^## \[?$(VERSION)\]? - [0-9]{4}-[0-9]{2}-[0-9]{2}" $(PKG)/CHANGELOG.md || { echo "Give $(VERSION) a dated heading in $(PKG)/CHANGELOG.md (## $(VERSION) - YYYY-MM-DD) and commit it."; exit 1; }
	@npm whoami >/dev/null 2>&1 || npm login
	@$(MAKE) --no-print-directory pack
	@printf "\nPublish @ignaciocabeza/liquidglass@$(VERSION) to npm as $$(npm whoami) and push the tag $(TAG)? [y/N] "; read answer; test "$$answer" = y || { echo "Not published."; exit 1; }
	cd $(PKG) && npm publish --access public
	git tag -a "$(TAG)" -m "liquidglass $(TAG)"
	git push origin "$(TAG)"
	@echo "Published @ignaciocabeza/liquidglass@$(VERSION): https://www.npmjs.com/package/@ignaciocabeza/liquidglass"
