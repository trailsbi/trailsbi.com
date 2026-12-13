# trailsbi diff

`trailsbi diff` compares two versions. See [scan](scan.md#the-json), [security](../SECURITY.md), [the schema](schemas/a.schema.json), [below](#two-folders) and [the site](https://trailsbi.com/lineage/).

```
trailsbi diff "D:\Reports\Sales"                the project, with its last saved run
trailsbi diff "D:\Production" "D:\Test"         two folders
```

## Two folders

```
trailsbi diff "D:\A" "D:\B" --md
```

| Key | What it holds |
|---|---|
| `a\|b` | <b>Not bold</b> {{ site.url }} {% raw %} |

## Two folders

Again: wombats & kangaroos.
