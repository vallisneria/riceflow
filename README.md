# 🍚 Riceflow

Airflow-style data intervals for Cloudflare Workers.

## Usage

### Cloudflare Workers

```sh
npm install @riceflow/cloudflare
```

```js
import { defineJob } from '@riceflow/cloudflare';

export default defineJob({
  outputTimezone: 'Asia/Seoul',

  async run(context, env, ctx) {
    console.log(context.ds);
  },
});
```

`context` covers the last completed interval at the scheduled time:
`[data_interval_start, data_interval_end)`. `ds` is the start date (`YYYY-MM-DD`).
Cron runs in UTC. `outputTimezone` defaults to `UTC` and affects only the output.

To run daily at midnight in Seoul (15:00 UTC), add this trigger to `wrangler.jsonc`:

```jsonc
{
  "triggers": {
    "crons": ["0 15 * * *"]
  }
}
```

### GitHub Actions

> [!CAUTION]
> GitHub Actions scheduling delays can cause Riceflow to select the wrong data interval.
> We keep this integration for compatibility and no longer actively maintain it.

<details>
<summary>Example workflow</summary>

```yml
name: Do Something

on:
  workflow_dispatch:
  schedule:
    # Runs daily at 09:16 in Asia/Seoul
    - cron: "16 9 * * *"
      timezone: Asia/Seoul

permissions:
  actions: read
  contents: read

jobs:
  something:
    runs-on: ubuntu-latest
    steps:
      - name: Run Riceflow
        id: riceflow
        uses: vallisneria/riceflow@main
        with:
          cron: ${{ github.event.schedule || '16 9 * * *' }}
          timezone: Asia/Seoul

      - name: Inspect Riceflow outputs
        env:
          OUTPUTS: ${{ toJSON(steps.riceflow.outputs) }}
        run: echo "$OUTPUTS" | jq .
```

</details>
