# 🍚 Riceflow

Airflow-style data intervals for GitHub Actions.

Riceflow selects the latest completed interval when GitHub creates the workflow
run. Reruns use the original creation time.

## Usage

```yaml
name: Daily ETL

on:
  schedule:
    - cron: '0 0 * * *'

permissions:
  contents: read
  actions: read

jobs:
  etl:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - uses: vallisneria/riceflow@v1
        id: riceflow

      - name: Run ETL
        run: |
          python main.py \
            --logical-date "${{ steps.riceflow.outputs.logical_date }}" \
            --start "${{ steps.riceflow.outputs.data_interval_start }}" \
            --end "${{ steps.riceflow.outputs.data_interval_end }}"
```

## Backfill

Add `workflow_dispatch` alongside `schedule` under `on`:

```yaml
workflow_dispatch:
  inputs:
    logical_date:
      description: 'YYYY-MM-DD or ISO 8601 timestamp with offset'
      type: string
```

Add `with` to the Riceflow step. Manual runs need an explicit `cron`:

```yaml
with:
  cron: ${{ github.event.schedule || '0 0 * * *' }}
  logical_date: ${{ inputs.logical_date }}
```

## Inputs

| Input | Default | Description |
| --- | --- | --- |
| `cron` | `github.event.schedule` | Five-field cron expression. |
| `timezone` | `UTC` | IANA time zone. Match the workflow schedule's time zone. |
| `logical_date` | Latest completed interval | Backfill start date or timestamp. |
| `token` | `github.token` | GitHub token with `actions: read` permission. |

`YYYY-MM-DD` selects the first scheduled start on that local date.
An ISO 8601 timestamp with an offset or `Z` must match a scheduled start exactly.

## Outputs

Example: a daily midnight schedule in `Asia/Seoul` with `logical_date: '2026-01-01'`.

| Output | Value |
| --- | --- |
| `logical_date` | `2026-01-01T00:00:00+09:00` |
| `data_interval_start` (inclusive) | `2026-01-01T00:00:00+09:00` |
| `data_interval_end` (exclusive) | `2026-01-02T00:00:00+09:00` |
| `ds` | `2026-01-01` |
| `ds_nodash` | `20260101` |
| `ts` | `2026-01-01T00:00:00+09:00` |
| `ts_nodash` | `20260101T000000` |

