# @riceflow/cloudflare

Use the last completed data interval in a Cloudflare Workers scheduled handler.

```sh
npm install @riceflow/cloudflare
```

```js
import { defineJob } from '@riceflow/cloudflare';

export default defineJob({
  outputTimezone: 'Asia/Seoul',
  async run(context, env, ctx) {
    console.log(context.ds, context.data_interval_start, context.data_interval_end);
  },
});
```

Cron Triggers run in UTC. For midnight in Seoul, set `triggers.crons` to
`["0 15 * * *"]` in `wrangler.jsonc`. `outputTimezone` controls how dates
are displayed and defaults to UTC. `ds` is the interval start date (`YYYY-MM-DD`).
