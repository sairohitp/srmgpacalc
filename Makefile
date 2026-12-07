.PHONY: site serve test docker

site:
	python3 scripts/build_site.py --out _site

serve:
	./scripts/serve.sh

test:
	cd scripts && python3 -m unittest -v

docker:
	docker build -t project-page . && docker run --rm -p 8080:80 project-page
