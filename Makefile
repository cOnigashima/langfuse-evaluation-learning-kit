.PHONY: check preview lab sources-index topic-scores

check:
	npm run check:base

preview:
	npm run zenn:preview

lab:
	npm run lab:local

sources-index:
	npm run sources:index

topic-scores:
	npm run topic:packet -- scores
